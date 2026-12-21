# Skema Database — ArchIzin

Database SQLite dikelola via `src/database/migrate.ts` berbasis `PRAGMA user_version` (saat ini **versi 6**).

## 1. Daftar Migrasi
- `0001_init.sql`: 19 tabel baseline, indeks pencarian, serta seed `roles` (`ADMIN`, `OPERATOR`, `VIEWER`) dan `permit_status`.
- `0002_seed_folder_template.sql`: Seed template folder default `{kode_jenis_izin}/{tahun}/{nomor_izin}_{nama_pemohon}`.
- `0003_custom_field_options_soft_delete.sql`: Menambahkan kolom `is_active` pada `custom_field_options`.
- `0004_seed_status_rules.sql`: Seed aturan ambang batas masa berlaku H-90, 60, 30, 14, 7.
- `0005_document_links_index.sql` & `0006_ensure_document_links_index.sql`: Indeks `idx_document_links_permit_record` pada `document_links(permit_record_id)` untuk mempercepat query Kesehatan Arsip.

## 2. Konvensi Skema
- Semua query wajib parametrized (`$1, $2, ...`).
- Penghapusan data inti (`permit_records`, `custom_field_options`) memakai soft delete (`deleted_at` / `is_active`).
- Tidak menggunakan `ON DELETE CASCADE`; penghapusan anak dilakukan eksplisit di repository.
