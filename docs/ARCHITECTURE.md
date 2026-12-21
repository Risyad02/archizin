# Arsitektur Sistem — ArchIzin

## 1. Layering Aplikasi
```text
UI (React 19 + TanStack Query + HashRouter)
  -> Application Service (src/modules/*/service.ts) [assertCan + logAudit]
    -> Repository (src/modules/*/repository.ts) [SQL Parametrized $1..$N]
      -> getDb() (src/database/db.ts) -> @tauri-apps/plugin-sql -> SQLite
```

## 2. Backend Rust (`src-tauri/src/`)
- `lib.rs`: Registrasi plugin (`sql`, `fs`, `dialog`, `opener`) dan command custom:
  - `hash_password` / `verify_password` (`argon2 = "0.5.3"`)
  - `grant_storage_scope` / `grant_file_scope` / `open_in_default_app` (dilindungi `validate_local_path`)
  - `append_system_log` / `get_system_log_dir` / `open_system_log_dir` (`archizin.log`, rotasi 2 MB)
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
