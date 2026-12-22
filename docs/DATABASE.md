# Skema Database — ArchIzin

Tanggal 22 Desember 2026 · Commit acuan `b248a2c` · Pemilik pengembang
Sumber bukti — `src/database/migrations/*.sql`, `src/database/migrate.ts`, `src/test/testDb.test.ts`.

Database SQLite dikelola via `src/database/migrate.ts` berbasis `PRAGMA user_version` (saat ini **versi 6**).

## 1. Daftar Migrasi
- `0001_init.sql`: 21 tabel baseline, indeks pencarian, serta seed `roles` (`ADMIN`, `OPERATOR`, `VIEWER`) dan `permit_status`.
- `0002_seed_folder_template.sql`: Seed template folder default `{kode_jenis_izin}/{tahun}/{nomor_izin}_{nama_pemohon}`.
- `0003_custom_field_options_soft_delete.sql`: Menambahkan kolom `is_active` pada `custom_field_options`.
- `0004_seed_status_rules.sql`: Seed aturan ambang batas masa berlaku H-90, 60, 30, 14, 7.
- `0005_document_links_index.sql`: Indeks `idx_document_links_permit_record` pada `document_links(permit_record_id)` untuk mempercepat query Kesehatan Arsip.

- `0006_ensure_document_links_index.sql` memastikan indeks yang sama tersedia bila versi 5 sudah tercatat tanpa indeks. `IF NOT EXISTS` menjaga pengulangan aman.

## 2. Konvensi Skema
- Ikat nilai masukan sebagai parameter (`$1, $2, ...`).
- Penghapusan data inti (`permit_records`, `custom_field_options`) memakai soft delete (`deleted_at` / `is_active`).
- Tidak menggunakan `ON DELETE CASCADE`; penghapusan anak dilakukan eksplisit di repository.

- `users.is_active` membatasi login. Tabel `sessions`, `permissions` dan `role_permissions` tidak menentukan sesi dan izin runtime. Lihat [keamanan](SECURITY.md).
- EAV memisahkan definisi per jenis izin, pilihan per definisi dan nilai per pasangan izin–definisi. `custom_field_values` memakai UPSERT untuk pasangan tersebut.
- Indeks 0001 mendukung filter nomor, jenis, status, tahun, bulan, tanggal terbit dan berakhir, pencarian nilai per izin atau definisi serta audit menurut waktu atau entitas dan record.

## 3. Relasi dari REFERENCES

Garis berlabel kolom anak. Ujung induk opsional bila kolom boleh NULL. Tabel tanpa FK tetap ditampilkan.

```mermaid
erDiagram
  app_settings
  roles ||--o{ role_permissions : role_id
  permissions ||--o{ role_permissions : permission_id
  roles ||--o{ users : role_id
  permit_types ||--o{ custom_field_definitions : permit_type_id
  custom_field_definitions ||--o{ custom_field_options : custom_field_definition_id
  permit_status ||--o{ status_rules : resulting_status_id
  permit_types ||--o{ permit_records : permit_type_id
  permit_status |o--o{ permit_records : status_id
  users |o--o{ permit_records : created_by
  users |o--o{ permit_records : updated_by
  permit_records ||--o{ custom_field_values : permit_record_id
  custom_field_definitions ||--o{ custom_field_values : custom_field_definition_id
  permit_records ||--o{ document_links : permit_record_id
  users |o--o{ audit_logs : user_id
  users |o--o{ imports : imported_by
  imports ||--o{ import_errors : import_id
  users |o--o{ exports : exported_by
  folder_templates |o--o{ storage_settings : active_folder_template_id
  users |o--o{ backup_records : created_by
  users ||--o{ sessions : user_id
```

## 4. Menambah migrasi

Buat SQL baru bernomor berikutnya dengan efek idempoten. Pertahankan migrasi lama. Daftarkan import `?raw` dan entri versi, deskripsi, SQL di `migrate.ts`. Runner mengurutkan versi yang lebih baru, membuang komentar, memisahkan pernyataan pada titik koma dan memperbarui `PRAGMA user_version` tiap migrasi. Uji DB kosong serta upgrade salinan uji berisi data. Periksa versi **dan** efek nyata pada seed, tabel serta indeks lewat test migrasi dan integrasi.

## Riwayat dokumen

- 22 Desember 2026 — Koreksi jumlah tabel, pisahkan tujuan 0005 dan 0006 serta turunkan diagram dari SQL.
