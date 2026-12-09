mod backup;

use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Component, Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier};
use argon2::password_hash::{SaltString, rand_core::OsRng};
use tauri::Manager;
use tauri_plugin_fs::FsExt;
use tauri_plugin_opener::OpenerExt;

const MAX_LOG_BYTES: u64 = 2 * 1024 * 1024;

fn validate_local_path(raw: &str) -> Result<PathBuf, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("Path tidak boleh kosong".to_string());
    }
    if trimmed.contains('\0') {
        return Err("Path mengandung karakter tidak sah".to_string());
    }
    let path = Path::new(trimmed);
    if path.components().any(|c| matches!(c, Component::ParentDir)) {
        return Err("Path tidak boleh mengandung '..'".to_string());
    }
    Ok(path.to_path_buf())
}

#[tauri::command]
fn hash_password(password: String) -> Result<String, String> {
    let salt = SaltString::generate(&mut OsRng);
    Argon2::default()
        .hash_password(password.as_bytes(), &salt)
        .map(|h| h.to_string())
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn verify_password(password: String, hash: String) -> Result<bool, String> {
    let parsed_hash = PasswordHash::new(&hash).map_err(|e| e.to_string())?;
    Ok(Argon2::default()
        .verify_password(password.as_bytes(), &parsed_hash)
        .is_ok())
}

// BARU: memperluas fs scope secara dinamis untuk folder yang dipilih bebas oleh user.
// storage_root ArchIzin bisa di mana saja di disk (C:\, D:\, dst), jadi tidak bisa
// didaftarkan statis di capabilities/default.json — baru diketahui saat runtime.
// Scope dinamis ini TIDAK persisten antar restart aplikasi, jadi harus dipanggil
// ulang tiap kali app dibuka (lihat App.tsx) dan tiap kali storage_root baru diset
// (lihat SetupStoragePage.tsx).
#[tauri::command]
fn grant_storage_scope(app_handle: tauri::AppHandle, folder_path: String) -> Result<(), String> {
    let path = validate_local_path(&folder_path)?;
    app_handle
        .fs_scope()
        .allow_directory(&path, true)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn grant_file_scope(app_handle: tauri::AppHandle, file_path: String) -> Result<(), String> {
    let path = validate_local_path(&file_path)?;
    app_handle
        .fs_scope()
        .allow_file(&path)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn open_in_default_app(app_handle: tauri::AppHandle, path: String) -> Result<(), String> {
    let validated = validate_local_path(&path)?;
    let path_str = validated.to_str().ok_or_else(|| "Path bukan UTF-8 yang sah".to_string())?;
    app_handle
        .opener()
        .open_path(path_str, None::<&str>)
        .map_err(|e| e.to_string())
}

fn sanitize_log_field(raw: &str) -> String {
    raw.replace(['\r', '\n', '\0'], " ").trim().to_string()
}

fn write_log_line(log_dir: &Path, level: &str, source: &str, message: &str) -> Result<(), String> {
    fs::create_dir_all(log_dir).map_err(|e| e.to_string())?;
    let log_file = log_dir.join("archizin.log");

    if let Ok(meta) = fs::metadata(&log_file) {
        if meta.len() >= MAX_LOG_BYTES {
            let rotated = log_dir.join("archizin.log.1");
            let _ = fs::remove_file(&rotated);
            let _ = fs::rename(&log_file, &rotated);
        }
    }

    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let clean_level = match level.trim().to_uppercase().as_str() {
        "ERROR" => "ERROR",
        "WARN" => "WARN",
        _ => "INFO",
    };
    let clean_source = sanitize_log_field(source);
    let clean_message = sanitize_log_field(message);

    let mut file = OpenOptions::new()
        .create(true)
        .append(true)
        .open(&log_file)
        .map_err(|e| e.to_string())?;
    writeln!(file, "[{ts}] [{clean_level}] [{clean_source}] {clean_message}")
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn append_system_log(
    app_handle: tauri::AppHandle,
    level: String,
    source: String,
    message: String,
) -> Result<(), String> {
    let log_dir = app_handle.path().app_log_dir().map_err(|e| e.to_string())?;
    write_log_line(&log_dir, &level, &source, &message)
}

#[tauri::command]
fn get_system_log_dir(app_handle: tauri::AppHandle) -> Result<String, String> {
    let log_dir = app_handle.path().app_log_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&log_dir).map_err(|e| e.to_string())?;
    log_dir
        .to_str()
        .map(|s| s.to_string())
        .ok_or_else(|| "Path folder log bukan UTF-8 yang sah".to_string())
}

#[tauri::command]
fn open_system_log_dir(app_handle: tauri::AppHandle) -> Result<(), String> {
    let log_dir = get_system_log_dir(app_handle.clone())?;
    app_handle
        .opener()
        .open_path(&log_dir, None::<&str>)
        .map_err(|e| e.to_string())
}

fn resolve_db_path(app_handle: &tauri::AppHandle) -> Result<PathBuf, String> {
    if let Ok(cfg_dir) = app_handle.path().app_config_dir() {
        let candidate = cfg_dir.join("archizin.db");
        if candidate.is_file() {
            return Ok(candidate);
        }
    }
    if let Ok(data_dir) = app_handle.path().app_data_dir() {
        let candidate = data_dir.join("archizin.db");
        if candidate.is_file() {
            return Ok(candidate);
        }
    }
    app_handle
        .path()
        .app_config_dir()
        .map(|d| d.join("archizin.db"))
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn create_backup_archive(
    app_handle: tauri::AppHandle,
    backup_type: String,
    storage_root: Option<String>,
    output_path: String,
) -> Result<backup::BackupResult, String> {
    let out_path = validate_local_path(&output_path)?;
    let root_path = match storage_root {
        Some(ref s) if !s.trim().is_empty() => Some(validate_local_path(s)?),
        _ => None,
    };
    let db_path = resolve_db_path(&app_handle)?;
    let version = app_handle.package_info().version.to_string();
    backup::create_backup_archive_core(
        &backup_type,
        &db_path,
        root_path.as_deref(),
        &out_path,
        &version,
    )
}

#[tauri::command]
fn inspect_backup_archive(backup_path: String) -> Result<backup::BackupInspection, String> {
    let validated = validate_local_path(&backup_path)?;
    backup::inspect_backup_archive_core(&validated)
}

#[tauri::command]
fn restore_backup_archive(
    app_handle: tauri::AppHandle,
    backup_path: String,
    storage_root: Option<String>,
    auto_backup_dir: Option<String>,
) -> Result<backup::RestoreResult, String> {
    let validated_backup = validate_local_path(&backup_path)?;
    let root_path = match storage_root {
        Some(ref s) if !s.trim().is_empty() => Some(validate_local_path(s)?),
        _ => None,
    };
    let auto_dir = match auto_backup_dir {
        Some(ref s) if !s.trim().is_empty() => validate_local_path(s)?,
        _ => app_handle
            .path()
            .app_local_data_dir()
            .map_err(|e| e.to_string())?
            .join("auto-backups"),
    };
    let db_path = resolve_db_path(&app_handle)?;
    let version = app_handle.package_info().version.to_string();
    backup::restore_backup_archive_core(
        &validated_backup,
        &db_path,
        &auto_dir,
        root_path.as_deref(),
        &version,
    )
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            hash_password,
            verify_password,
            grant_storage_scope,
            grant_file_scope,
            open_in_default_app,
            append_system_log,
            get_system_log_dir,
            open_system_log_dir,
            create_backup_archive,
            inspect_backup_archive,
            restore_backup_archive
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::{validate_local_path, write_log_line};
    use std::fs;

    #[test]
    fn rejects_empty_or_whitespace_path() {
        assert!(validate_local_path("").is_err());
        assert!(validate_local_path("   ").is_err());
    }

    #[test]
    fn rejects_parent_traversal_and_null_byte() {
        assert!(validate_local_path(r"C:\arsip\..\rahasia").is_err());
        assert!(validate_local_path("C:\\arsip\0file").is_err());
    }

    #[test]
    fn accepts_normal_windows_path() {
        assert!(validate_local_path(r"D:\ArchIzin\SIUP\2026\izin.pdf").is_ok());
    }

    #[test]
    fn writes_sanitized_system_log_line() {
        let dir = std::env::temp_dir().join("archizin_log_test");
        let _ = fs::remove_dir_all(&dir);
        write_log_line(&dir, "error", "folderSync", "baris 1\nbaris 2").unwrap();
        let content = fs::read_to_string(dir.join("archizin.log")).unwrap();
        assert!(content.contains("[ERROR] [folderSync] baris 1 baris 2"));
        let _ = fs::remove_dir_all(&dir);
    }
}