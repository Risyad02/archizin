> Arsip historis. Dokumen ini bukan sumber kebenaran dan dapat sudah usang. Keputusan terkini ada di docs/DECISIONS.md dan kode.
# 03. Database Proposal — ArchIzin

Status: DRAFT — menunggu persetujuan
Engine: SQLite (WAL mode), diakses via `tauri-plugin-sql` + Kysely

## A. Strategi Dynamic Field

Ditolak: 50+ kolom nullable per jenis izin (tidak maintainable, index buruk).
Ditolak: JSON blob murni tanpa struktur (sulit di-index & di-sort untuk pencarian cepat).

**Dipilih: Entity-Attribute-Value (EAV) typed, dengan kolom inti tetap relasional.**

- Field yang **stabil di semua jenis izin** (nomor izin, tanggal, status, dst) → kolom asli di `permit_records`, terindeks normal.
- Field yang **berbeda per jenis izin** (NPSN, KBLI, koordinat, dst) → `custom_field_definitions` (skema field) + `custom_field_values` (nilai per record), dipisah per tipe data supaya tetap bisa di-index dan di-sort dengan benar (bukan semua disimpan sebagai TEXT).

## B. ERD (ringkas, tekstual)

```
roles ──< role_permissions >── permissions
  │
  └──< users >── audit_logs (created_by/user_id)
                     │
permit_types ──< custom_field_definitions ──< custom_field_options
     │                    │
     │                    └──< custom_field_values >── permit_records
     └──< permit_records ──< document_links
                     │
                     ├──< status computed (via status_rules, bukan tabel wajib)
                     │
folder_templates ── (dipakai saat create permit_record, tidak FK langsung)
imports ──< import_errors
exports
recapitulations (materialized/query view, bukan selalu tabel fisik)
app_settings (key-value)
storage_settings
backup_records
sessions
```

## C. Tabel Inti (kolom penting saja)

### `users`
id, username (unique), password_hash, role_id, full_name, is_active, created_at, updated_at

### `roles`
id, name (ADMIN/OPERATOR/VIEWER), description

### `permissions` + `role_permissions`
permission granular (mis. `permit.create`, `user.manage`, `backup.restore`) di-map ke role. Membuat role baru di masa depan tidak butuh ubah kode.

### `permit_types`
id, code (unik, mis. `PBG`), name, description, is_active, created_at

### `custom_field_definitions`
id, permit_type_id (FK), field_key, label, field_type (enum: text/textarea/integer/decimal/date/datetime/boolean/select/multiselect/url/email/phone/file_link/reference), is_required, sort_order, config (JSON kecil utk opsi seperti min/max/regex)

### `custom_field_options`
id, custom_field_definition_id (FK), value, label, sort_order — untuk field bertipe select/multi-select

### `permit_records` (entity inti)
id, permit_type_id (FK, indexed), nomor_izin (indexed), nama_pemohon (indexed), nama_usaha, tanggal_dokumen, tanggal_terbit (indexed), tanggal_mulai_berlaku, tanggal_berakhir (indexed), status_id (FK, indexed), tahun (indexed, generated dari tanggal_terbit), bulan (indexed), keterangan, sumber_data, lokasi_folder, created_at, updated_at, created_by (FK users), updated_by (FK users), deleted_at (nullable → soft delete)

### `custom_field_values`
id, permit_record_id (FK, indexed), custom_field_definition_id (FK, indexed), value_text, value_integer, value_decimal, value_date, value_boolean — **satu baris per field, kolom value sesuai tipe diisi salah satu, sisanya NULL.** Ini menjaga index tetap efektif dibanding satu kolom TEXT serbaguna.

Index gabungan: `(permit_record_id, custom_field_definition_id)` unique, plus index terpisah per kolom value yang sering dicari.

### `document_links`
id, permit_record_id (FK), url, link_type (local/network/http/gdrive/sharepoint), last_checked_at, status (valid/not_found/unreachable/unchecked/needs_auth)

### `permit_status` (referensi, bukan enum hard-code)
id, code (aktif/akan_berakhir/kedaluwarsa/dicabut/tidak_aktif/dalam_proses/draft/lainnya), label, color, sort_order

### `status_rules`
id, based_on (mis. `tanggal_berakhir`), threshold_days (90/60/30/14/7), resulting_status_id (FK) — dipakai untuk menghitung status otomatis, configurable dari UI Admin (poin 6).

### `folder_templates`
id, name, pattern (mis. `{jenis_izin}/{tahun}/{bulan}/`), is_default, is_active

### `audit_logs`
id, user_id, action (CREATE/UPDATE/DELETE/IMPORT/EXPORT/LOGIN/LOGOUT/RESTORE/BACKUP), entity, record_id, old_value (JSON), new_value (JSON), timestamp (indexed). Tabel ini **append-only**: tidak ada UPDATE/DELETE endpoint untuk role selain melalui proses arsip resmi.

### `imports` + `import_errors`
imports: id, filename, total_rows, success_count, fail_count, imported_by, imported_at
import_errors: id, import_id (FK), row_number, column_name, error_message, raw_value

### `exports`
id, export_type (excel/csv/pdf), filter_snapshot (JSON), exported_by, exported_at, file_path

### `app_settings`
key (PK), value, description, updated_at

### `storage_settings`
id, storage_root, backup_root, active_folder_template_id

### `backup_records`
id, backup_type (db_only/db_config/full), file_path, size_bytes, created_at, created_by, checksum

### `sessions` (opsional, jika session disimpan di DB bukan hanya di memory)
id, user_id, token_hash, created_at, expires_at, last_active_at

## D. Kenapa Bukan Tabel Rekap Fisik Permanen

`recapitulations` diusulkan sebagai **query terkomputasi (view/aggregation on-demand)**, bukan tabel yang harus terus disinkronkan — menghindari data yang bisa "out of sync" dengan `permit_records`. Jika performa jadi masalah di dataset besar, baru dipertimbangkan materialized cache dengan invalidation eksplisit (bukan dari awal).

## E. Indexing Prioritas

Index dibuat pada kolom yang disebut eksplisit di poin 11 (pencarian/filter/sorting brief): `nomor_izin`, `nama_pemohon`, `permit_type_id`, `status_id`, `tahun`, `bulan`, `tanggal_terbit`, `tanggal_berakhir`, serta composite index pada `custom_field_values(custom_field_definition_id, value_text/value_date/…)` untuk field yang ditandai `is_searchable` di definisinya.

## F. Migration Strategy

File SQL bernomor urut (`0001_init.sql`, `0002_add_status_rules.sql`, …), dijalankan oleh runner migration Rust (`sqlx::migrate!` atau setara) saat startup. Setiap migration: reversibel jika memungkinkan, didokumentasikan di CHANGELOG, tidak pernah mengedit migration lama yang sudah dirilis.
