use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Component, Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipArchive, ZipWriter};

const SQLITE_HEADER: &[u8; 16] = b"SQLite format 3\0";

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupManifest {
    pub app_version: String,
    pub backup_type: String,
    pub created_at_unix: u64,
    pub storage_root: Option<String>,
    pub db_sha256: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct BackupResult {
    pub file_path: String,
    pub size_bytes: u64,
    pub checksum: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct BackupInspection {
    pub backup_type: String,
    pub created_at_unix: Option<u64>,
    pub storage_root: Option<String>,
    pub has_db: bool,
    pub archive_file_count: usize,
    pub checksum: String,
    pub size_bytes: u64,
}

#[derive(Debug, Clone, Serialize)]
pub struct RestoreResult {
    pub auto_backup_path: Option<String>,
    pub restored_type: String,
    pub restored_archive_files: usize,
}

fn unix_now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn sha256_file(path: &Path) -> Result<(String, u64), String> {
    let mut file = File::open(path).map_err(|e| e.to_string())?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 64 * 1024];
    let mut total: u64 = 0;
    loop {
        let n = file.read(&mut buf).map_err(|e| e.to_string())?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
        total += n as u64;
    }
    Ok((format!("{:x}", hasher.finalize()), total))
}

fn add_file_to_zip<W: Write + std::io::Seek>(
    zip: &mut ZipWriter<W>,
    src_path: &Path,
    zip_entry_name: &str,
    options: SimpleFileOptions,
) -> Result<(), String> {
    zip.start_file(zip_entry_name, options)
        .map_err(|e| e.to_string())?;
    let mut file = File::open(src_path).map_err(|e| e.to_string())?;
    let mut buf = [0u8; 64 * 1024];
    loop {
        let n = file.read(&mut buf).map_err(|e| e.to_string())?;
        if n == 0 {
            break;
        }
        zip.write_all(&buf[..n]).map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn add_dir_to_zip<W: Write + std::io::Seek>(
    zip: &mut ZipWriter<W>,
    base_dir: &Path,
    current_dir: &Path,
    skip_path: &Path,
    options: SimpleFileOptions,
) -> Result<(), String> {
    let entries = fs::read_dir(current_dir).map_err(|e| e.to_string())?;
    for entry in entries {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path == skip_path {
            continue;
        }
        if path.is_dir() {
            add_dir_to_zip(zip, base_dir, &path, skip_path, options)?;
        } else if path.is_file() {
            let rel = path.strip_prefix(base_dir).map_err(|e| e.to_string())?;
            let rel_str = rel
                .components()
                .map(|c| c.as_os_str().to_string_lossy().into_owned())
                .collect::<Vec<_>>()
                .join("/");
            let entry_name = format!("archive/{rel_str}");
            add_file_to_zip(zip, &path, &entry_name, options)?;
        }
    }
    Ok(())
}

pub fn create_backup_archive_core(
    backup_type: &str,
    db_path: &Path,
    storage_root: Option<&Path>,
    output_zip_path: &Path,
    app_version: &str,
) -> Result<BackupResult, String> {
    if !matches!(backup_type, "db_only" | "db_config" | "full") {
        return Err(format!("Tipe backup tidak dikenal: {backup_type}"));
    }
    if !db_path.is_file() {
        return Err("File database tidak ditemukan".to_string());
    }
    if backup_type == "full" && storage_root.is_none() {
        return Err("Lokasi penyimpanan arsip belum diset untuk backup penuh".to_string());
    }

    if let Some(parent) = output_zip_path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }

    let (db_sha256, _) = sha256_file(db_path)?;
    let out_file = File::create(output_zip_path).map_err(|e| e.to_string())?;
    let mut zip = ZipWriter::new(out_file);
    let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);

    add_file_to_zip(&mut zip, db_path, "archizin.db", options)?;

    if matches!(backup_type, "db_config" | "full") {
        let manifest = BackupManifest {
            app_version: app_version.to_string(),
            backup_type: backup_type.to_string(),
            created_at_unix: unix_now(),
            storage_root: storage_root.and_then(|p| p.to_str().map(|s| s.to_string())),
            db_sha256,
        };
        let json = serde_json::to_string_pretty(&manifest).map_err(|e| e.to_string())?;
        zip.start_file("manifest.json", options)
            .map_err(|e| e.to_string())?;
        zip.write_all(json.as_bytes()).map_err(|e| e.to_string())?;
    }

    if backup_type == "full" {
        if let Some(root) = storage_root {
            if root.is_dir() {
                add_dir_to_zip(&mut zip, root, root, output_zip_path, options)?;
            }
        }
    }

    zip.finish().map_err(|e| e.to_string())?;

    let (checksum, size_bytes) = sha256_file(output_zip_path)?;
    let file_path = output_zip_path
        .to_str()
        .ok_or_else(|| "Path backup bukan UTF-8 yang sah".to_string())?
        .to_string();

    Ok(BackupResult {
        file_path,
        size_bytes,
        checksum,
    })
}

fn is_safe_relative_archive_path(rel: &str) -> Option<PathBuf> {
    if rel.is_empty() || rel.contains('\0') {
        return None;
    }
    let mut out = PathBuf::new();
    for comp in Path::new(rel).components() {
        match comp {
            Component::Normal(part) => out.push(part),
            _ => return None,
        }
    }
    Some(out)
}

pub fn inspect_backup_archive_core(backup_path: &Path) -> Result<BackupInspection, String> {
    if !backup_path.is_file() {
        return Err("File backup tidak ditemukan".to_string());
    }
    let (checksum, size_bytes) = sha256_file(backup_path)?;
    let file = File::open(backup_path).map_err(|e| e.to_string())?;
    let mut archive =
        ZipArchive::new(file).map_err(|_| "File bukan arsip backup ZIP yang sah".to_string())?;

    let mut has_db = false;
    let mut manifest: Option<BackupManifest> = None;
    let mut archive_file_count = 0usize;

    for idx in 0..archive.len() {
        let mut entry = archive.by_index(idx).map_err(|e| e.to_string())?;
        let name = entry.name().to_string();
        if name == "archizin.db" {
            let mut header = [0u8; 16];
            entry
                .read_exact(&mut header)
                .map_err(|_| "File database di dalam backup rusak atau kosong".to_string())?;
            if &header != SQLITE_HEADER {
                return Err("archizin.db di dalam backup bukan database SQLite yang sah".to_string());
            }
            has_db = true;
        } else if name == "manifest.json" {
            let mut content = String::new();
            entry
                .read_to_string(&mut content)
                .map_err(|e| e.to_string())?;
            manifest = serde_json::from_str::<BackupManifest>(&content).ok();
        } else if let Some(rel) = name.strip_prefix("archive/") {
            if !entry.is_dir() {
                if is_safe_relative_archive_path(rel).is_none() {
                    return Err("Arsip backup mengandung path tidak aman".to_string());
                }
                archive_file_count += 1;
            }
        }
    }

    if !has_db {
        return Err("Arsip backup tidak berisi file archizin.db".to_string());
    }

    Ok(BackupInspection {
        backup_type: manifest
            .as_ref()
            .map(|m| m.backup_type.clone())
            .unwrap_or_else(|| "db_only".to_string()),
        created_at_unix: manifest.as_ref().map(|m| m.created_at_unix),
        storage_root: manifest.and_then(|m| m.storage_root),
        has_db,
        archive_file_count,
        checksum,
        size_bytes,
    })
}

pub fn restore_backup_archive_core(
    backup_path: &Path,
    target_db_path: &Path,
    auto_backup_dir: &Path,
    storage_root: Option<&Path>,
    app_version: &str,
) -> Result<RestoreResult, String> {
    let inspection = inspect_backup_archive_core(backup_path)?;

    // Auto-backup kondisi saat ini sebelum menimpa database/arsip.
    let mut auto_backup_path: Option<String> = None;
    if target_db_path.is_file() {
        fs::create_dir_all(auto_backup_dir).map_err(|e| e.to_string())?;
        let auto_zip = auto_backup_dir.join(format!("auto-pre-restore-{}.zip", unix_now()));
        let auto_type = if inspection.backup_type == "full" && storage_root.is_some() {
            "full"
        } else {
            "db_config"
        };
        let auto_res =
            create_backup_archive_core(auto_type, target_db_path, storage_root, &auto_zip, app_version)?;
        auto_backup_path = Some(auto_res.file_path);
    }

    let file = File::open(backup_path).map_err(|e| e.to_string())?;
    let mut archive = ZipArchive::new(file).map_err(|e| e.to_string())?;

    if let Some(parent) = target_db_path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }

    // Ekstrak database ke file sementara dulu, lalu pindahkan ke target_db_path.
    let tmp_db = target_db_path.with_extension("db.restore.tmp");
    {
        let mut db_entry = archive
            .by_name("archizin.db")
            .map_err(|e| e.to_string())?;
        let mut out = File::create(&tmp_db).map_err(|e| e.to_string())?;
        std::io::copy(&mut db_entry, &mut out).map_err(|e| e.to_string())?;
        out.sync_all().map_err(|e| e.to_string())?;
    }
    if target_db_path.exists() {
        fs::remove_file(target_db_path).map_err(|e| {
            format!("Gagal menghapus file database lama sebelum restore: {e}")
        })?;
    }
    for suffix in ["-wal", "-shm"] {
        let sidecar = PathBuf::from(format!("{}{}", target_db_path.to_string_lossy(), suffix));
        if sidecar.exists() {
            let _ = fs::remove_file(&sidecar);
        }
    }
    fs::rename(&tmp_db, target_db_path).map_err(|e| {
        format!("Gagal menimpa file database hasil restore: {e}")
    })?;

    // Ekstrak berkas arsip bila tipe full dan storage_root tersedia.
    let mut restored_archive_files = 0usize;
    if inspection.backup_type == "full" && inspection.archive_file_count > 0 {
        let target_root = storage_root
            .map(|p| p.to_path_buf())
            .or_else(|| inspection.storage_root.as_ref().map(PathBuf::from))
            .ok_or_else(|| "Lokasi penyimpanan arsip tujuan tidak tersedia untuk restore penuh".to_string())?;
        fs::create_dir_all(&target_root).map_err(|e| e.to_string())?;

        for idx in 0..archive.len() {
            let mut entry = archive.by_index(idx).map_err(|e| e.to_string())?;
            if entry.is_dir() {
                continue;
            }
            if let Some(rel) = entry.name().strip_prefix("archive/") {
                let safe_rel = is_safe_relative_archive_path(rel)
                    .ok_or_else(|| "Path arsip tidak aman".to_string())?;
                let dest = target_root.join(safe_rel);
                if let Some(parent) = dest.parent() {
                    fs::create_dir_all(parent).map_err(|e| e.to_string())?;
                }
                let mut out = File::create(&dest).map_err(|e| e.to_string())?;
                std::io::copy(&mut entry, &mut out).map_err(|e| e.to_string())?;
                restored_archive_files += 1;
            }
        }
    }

    Ok(RestoreResult {
        auto_backup_path,
        restored_type: inspection.backup_type,
        restored_archive_files,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn backup_inspect_and_restore_roundtrip() {
        let root = std::env::temp_dir().join("archizin_backup_test");
        let _ = fs::remove_dir_all(&root);
        fs::create_dir_all(&root).unwrap();

        let db_path = root.join("archizin.db");
        let mut db_bytes = SQLITE_HEADER.to_vec();
        db_bytes.extend_from_slice(b"dummy-sqlite-payload");
        fs::write(&db_path, &db_bytes).unwrap();

        let archive_dir = root.join("arsip");
        fs::create_dir_all(archive_dir.join("SIUP")).unwrap();
        fs::write(archive_dir.join("SIUP").join("izin.pdf"), b"%PDF-1.4 test").unwrap();

        let backup_zip = root.join("backups").join("full.zip");
        let res = create_backup_archive_core(
            "full",
            &db_path,
            Some(&archive_dir),
            &backup_zip,
            "0.1.0",
        )
        .unwrap();
        assert_eq!(res.checksum.len(), 64);
        assert!(res.size_bytes > 0);

        let inspected = inspect_backup_archive_core(&backup_zip).unwrap();
        assert_eq!(inspected.backup_type, "full");
        assert!(inspected.has_db);
        assert_eq!(inspected.archive_file_count, 1);

        // Simulasikan kehilangan data lalu restore.
        fs::write(&db_path, b"SQLite format 3\0corrupt").unwrap();
        fs::remove_dir_all(&archive_dir).unwrap();

        let restore_res = restore_backup_archive_core(
            &backup_zip,
            &db_path,
            &root.join("auto"),
            Some(&archive_dir),
            "0.1.0",
        )
        .unwrap();
        assert!(restore_res.auto_backup_path.is_some());
        assert_eq!(restore_res.restored_archive_files, 1);
        assert_eq!(fs::read(&db_path).unwrap(), db_bytes);
        assert!(archive_dir.join("SIUP").join("izin.pdf").is_file());

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn rejects_invalid_backup_file() {
        let root = std::env::temp_dir().join("archizin_backup_invalid");
        let _ = fs::remove_dir_all(&root);
        fs::create_dir_all(&root).unwrap();
        let bad = root.join("rusak.zip");
        fs::write(&bad, b"not a zip").unwrap();
        assert!(inspect_backup_archive_core(&bad).is_err());
        let _ = fs::remove_dir_all(&root);
    }
}
