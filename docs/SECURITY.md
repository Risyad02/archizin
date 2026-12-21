# Keamanan Aplikasi — ArchIzin

1. **Content Security Policy (CSP):** Diaktifkan di `src-tauri/tauri.conf.json` untuk membatasi eksekusi skrip hanya dari `'self'` dan IPC Tauri.
2. **Autentikasi:** Password di-hash dengan **Argon2id** (`argon2` v0.5.3) di sisi Rust; password dan hash tidak pernah dicatat ke `audit_logs` maupun `archizin.log` (`sanitizeLogMessage` menyensor pola password/token/secret).
3. **Otorisasi (RBAC):** Seluruh fungsi service mutasi memanggil `assertCan(actor.role, <Action>)` di baris pertama (`src/lib/permissions.ts`).
4. **Keamanan Filesystem & Rust IPC:**
   - Akses baca/buka dokumen lokal divalidasi oleh `assertPathWithinRoot(path, storageRoot)` di TypeScript.
   - Command Rust (`grant_storage_scope`, `grant_file_scope`, `open_in_default_app`, `create_backup_archive`, `inspect_backup_archive`, `restore_backup_archive`) memvalidasi path via `validate_local_path` (menolak path kosong, null byte, dan `..`).
   - Ekstraksi arsip backup memvalidasi path relatif (proteksi zip-slip).
5. **Keamanan SQL & Ekspor:** Query SQL 100% parametrized; sel teks ekspor `.csv`/`.xlsx` disanitasi oleh `sanitizeSpreadsheetCell` untuk mencegah formula injection.
