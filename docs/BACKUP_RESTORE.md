# Panduan Backup & Restore — ArchIzin

## 1. Jenis Backup
- **Database Saja (`db_only`):** Menyalin `archizin.db` ke dalam arsip `.zip`.
- **Database + Konfigurasi (`db_config`):** Menyertakan `archizin.db` dan `manifest.json` (metadata versi, `storage_root`, `db_sha256`).
- **Backup Penuh (`full`):** Menyertakan `archizin.db`, `manifest.json`, dan seluruh berkas arsip fisik di dalam `storage_root`.

## 2. Validasi & Keselamatan Restore
- Sebelum restore, `inspect_backup_archive` memverifikasi integritas file ZIP, keberadaan `archizin.db` dengan header `SQLite format 3`, serta menghitung checksum SHA-256.
- Sebelum menimpa data aktif, sistem otomatis membuat **auto-backup** (`auto-pre-restore-<timestamp>.zip`) di folder backup (atau `app_local_data_dir/auto-backups`).
- Pool koneksi SQLite ditutup (`closeDb()`) sebelum file ditimpa agar tidak terkunci oleh Windows (`os error 5`).
- Setelah restore berhasil, **tutup dan buka ulang aplikasi** agar seluruh cache dan koneksi database memuat data terbaru.
