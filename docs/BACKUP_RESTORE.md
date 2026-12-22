# Panduan Backup & Restore — ArchIzin

Tanggal 22 Desember 2026 · Commit acuan `4939f3d` · Pemilik administrator
Sumber bukti — `src/modules/backup/`, `src-tauri/src/backup.rs`, `src-tauri/src/lib.rs` dan ADR-008.

## 1. Jenis Backup
- **Database Saja (`db_only`):** Menyalin `archizin.db` ke dalam arsip `.zip`.
- **Database + Konfigurasi (`db_config`):** Menyertakan `archizin.db` dan `manifest.json` (metadata versi, `storage_root`, `db_sha256`).
- **Backup Penuh (`full`):** Menyertakan `archizin.db`, `manifest.json`, dan berkas arsip fisik yang disertakan di dalam `storage_root`.

## 2. Validasi & Keselamatan Restore
- Sebelum restore, `inspect_backup_archive` memeriksa struktur arsip, keberadaan `archizin.db` dengan header `SQLite format 3`, serta menghitung checksum SHA-256.
- Bila database aktif ada, alur pemulihan menyiapkan **auto-backup** (`auto-pre-restore-<timestamp>.zip`) di folder backup (atau `app_local_data_dir/auto-backups`).
- Pool koneksi SQLite ditutup (`closeDb()`) sebelum file ditimpa agar tidak terkunci oleh Windows (`os error 5`).
- Setelah restore berhasil, **tutup dan buka ulang aplikasi** agar seluruh cache dan koneksi database memuat data terbaru.

## 3. Latihan pencadangan dan pemulihan untuk ADMIN

Gunakan instalasi uji terisolasi. Di **Backup & Restore**, pilih jenis, tentukan tujuan terpisah dari arsip aktif, lalu buat cadangan. Catat jenis, waktu, ukuran dan checksum. Simpan salinan independen database dan dokumen. Cadangan database saja tidak membawa lampiran.

Pilih **Pilih File Backup (.zip)** di instalasi uji. Cocokkan tipe, ukuran, jumlah berkas dan cuplikan checksum dengan sumber. Batalkan bila berbeda. Setelah konfirmasi dan restart, bandingkan jumlah izin, beberapa nilai dinamis, dokumen yang bisa dibuka serta audit dengan daftar sebelum backup. Inspeksi ZIP dan auto-backup saja tidak membuktikan pemulihan lengkap.

## 4. Upgrade dan kegagalan

Sebelum latihan upgrade, pertahankan versi asal dan salinan data terpisah. Verifikasi cadangan otomatis sebelum migrasi sesuai [DoD §3.4](../DEFINITION_OF_DONE.md), lalu bandingkan hasil seperti latihan restore. Bila gagal, hentikan penulisan, pertahankan arsip dan salinan awal, catat waktu serta pesan tersamarkan untuk penanggung jawab teknis. Hindari percobaan berulang pada data asli.

Belum diverifikasi: upgrade dan pemulihan penuh di Windows, termasuk pemetaan root baru pilihan ADMIN lintas perangkat (P5, keputusan awal). Gunakan [skenario akseptansi](ACCEPTANCE_TEST.md) sebelum penggunaan nyata.

## Riwayat dokumen

- 22 Desember 2026 — Pertahankan jenis ZIP dan restart, batasi klaim integritas dan tambahkan latihan upgrade serta pemulihan.
