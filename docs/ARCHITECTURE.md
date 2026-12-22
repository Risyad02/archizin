# Arsitektur Sistem — ArchIzin

Tanggal 22 Desember 2026 · Commit acuan `b248a2c` · Pemilik pengembang
Sumber bukti — `src/App.tsx`, `src/database/db.ts`, `src/modules/` dan `src-tauri/src/lib.rs`.

## 1. Layering Aplikasi
```text
UI (React 19 + TanStack Query + HashRouter)
  -> Application Service (src/modules/*/service.ts) [assertCan + logAudit]
    -> Repository (src/modules/*/repository.ts) [SQL Parametrized $1..$N]
      -> getDb() (src/database/db.ts) -> @tauri-apps/plugin-sql -> SQLite
```

## 2. Backend Rust (`src-tauri/src/`)
- `lib.rs`: Registrasi plugin (`sql`, `fs`, `dialog`, `opener`) dan 11 command custom:
  - `hash_password` / `verify_password` (`argon2 = "0.5.3"`)
  - `grant_storage_scope` / `grant_file_scope` / `open_in_default_app` (dilindungi `validate_local_path`)
  - `append_system_log` / `get_system_log_dir` / `open_system_log_dir` (`archizin.log`, rotasi 2 MiB)
  - `create_backup_archive` / `inspect_backup_archive` / `restore_backup_archive` (`backup.rs`, `zip` + `sha2`)

## 3. Daftar Modul (`src/modules/`)
- `auth`: Setup Admin pertama, Login, Logout.
- `storage-settings`: Pengaturan lokasi arsip (`storage_root`, `backup_root`) & template folder.
- `permit-types` & `custom-fields`: Master jenis izin dan EAV custom field definitions/options.
- `permit-status`: Master status & perhitungan badge masa berlaku (`expiry.ts`).
- `permit-records`: CRUD data izin, pencarian/filter/sort/pagination URL-synced, `folderSync`, dan submodul `documents`.
- `dashboard` & `rekap`: Statistik ringkasan, grafik SVG/CSS lokal, kesehatan arsip, dan tabel silang rekapitulasi.
- `imports` & `exports`: Impor batch `.xlsx`/`.csv` (dengan `undoImport`) dan ekspor `.xlsx`/`.csv`/`.pdf` offline.
- `audit-log` & `backup`: Log aktivitas pengguna & backup/restore arsip ZIP tervalidasi.

## 4. Aliran utama

- **Startup.** `useBootStatus` memanggil `needsInitialSetup`. Saat akses DB pertama, `getDb` menyimpan satu promise pembukaan `sqlite:archizin.db` dan menjalankan [migrasi](DATABASE.md). `SetupAdminPage` dan `SetupStoragePage` mendahului router sesuai hasil pemeriksaan. Root terkonfigurasi mendapat `grantStorageScope` setiap aplikasi dibuka. Sesi ada di memori.
- **Tambah izin.** Submit `PermitRecordFormPage` → `createPermitRecord` memeriksa izin serta field inti dan dinamis → repository `createPermitRecordCore` dan `replaceCustomFieldValues` → siapkan folder dan simpan path bila tersedia → `logAudit`. UI tidak merakit SQL.
- **Rekap.** `RekapPage` mengirim tahun, jenis periode, basis dan pengelompokan ke `getRekap`. Setelah validasi tahun, `listRekapRows` membaca SQLite. `toRekapSourceRows` dan `buildRekapTable` memisahkan transformasi serta perhitungan dari render dan I/O agar dapat diuji terpisah.
- **Restore.** `BackupPage` → pemeriksaan arsip melalui `inspectBackupFile` → konfirmasi ADMIN → `restoreFromBackup` → `closeDatabaseForRestore` sebelum `restore_backup_archive` agar pool tidak menahan berkas. Verifikasi operasional mengikuti [panduan backup](BACKUP_RESTORE.md).

Pengecekan di service tetap diperlukan saat UI menyaring menu. Panggilan SQL melalui pool tidak menjamin koneksi yang sama. Jangan membungkus beberapa panggilan plugin dengan transaksi manual. Lihat [batasan](BATASAN.md), [inventaris service](MODULES.md) dan [rute](UI_UX.md).

## Riwayat dokumen

- 22 Desember 2026 — Pertahankan lapisan dan daftar modul, cocokkan command dengan invoke_handler dan telusuri empat aliran.
