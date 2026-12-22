# Panduan Pengguna & Pemecahan Masalah — ArchIzin

Tanggal 22 Desember 2026 · Commit acuan `4939f3d` · Pemilik pengelola panduan pengguna
Sumber bukti — `src/layouts/AppLayout.tsx`, halaman modul dan [izin](SECURITY.md).

## Pilih alur sesuai peran

- **Semua peran termasuk VIEWER** — masuk, periksa Dashboard, cari nomor izin di Data Perizinan, persempit filter lalu buka detail dan dokumen. Untuk ringkasan, pilih tahun, periode dan pengelompokan di Rekapitulasi. Periksa hasil sebelum ekspor.
- **OPERATOR dan ADMIN** — kelola jenis dan opsi terlebih dahulu, isi field wajib, simpan lalu cocokkan detail. Periksa Log Aktivitas setelah perubahan. Ikuti [panduan impor dan ekspor](IMPORT_EXPORT.md).
- **ADMIN** — tangani setup awal dan [backup serta restore](BACKUP_RESTORE.md). Pembuatan akun tambahan masih menunggu #34. Sesi berakhir saat aplikasi ditutup.

## 1. Penggunaan Singkat
1. **Setup Awal:** Saat pertama kali dibuka, buat akun **Admin Pertama**, lalu pilih **Lokasi Penyimpanan Arsip** (`storage_root`).
2. **Master Jenis Izin:** Buka menu **Jenis Perizinan** untuk menambah jenis izin dan custom field sesuai kebutuhan instansi.
3. **Kelola Data Izin & Dokumen:** Buka **Data Perizinan** untuk menambah/mengubah data izin. Folder fisik dibuat otomatis sesuai template, dan dokumen dapat diunggah ke folder tersebut dari halaman Detail.
4. **Impor & Ekspor:**
   - Gunakan menu **Impor Data** untuk mengunggah file `.xlsx`/`.csv` daftar izin, memeriksa pratinjau/galat, dan membatalkan batch jika terjadi kesalahan.
   - Gunakan tombol ekspor Excel, CSV atau PDF di halaman **Data Perizinan** (mengikuti filter aktif) atau **Rekapitulasi**.
5. **Backup & Restore:** Buka menu **Backup & Restore** secara berkala untuk membuat cadangan `.zip`.

## 2. Troubleshooting
- **Folder/File Dokumen Tidak Bisa Dibuka:** Pastikan lokasi penyimpanan arsip tidak dipindahkan di luar aplikasi, lalu periksa status dokumen di halaman Detail Izin.
- **Melihat Log Sistem (`archizin.log`):** Buka menu **Log Aktivitas** dan klik **Buka Folder Log Sistem** untuk menemukan `archizin.log`. Bagikan hanya cuplikan tersamarkan secara privat.
- **Setelah Restore:** Tutup total dan buka kembali aplikasi agar data baru termuat penuh.

- **Menu tidak muncul** — cocokkan peran dengan matriks izin. Di layar sempit buka Menu.
- **Daftar kosong** — periksa filter dan pencarian sebelum menginput ulang.
- **Impor bermasalah** — bandingkan ringkasan dengan daftar sebelum mencoba lagi. Perbaiki baris yang ditolak agar data yang sudah masuk tidak diimpor ulang.

## Riwayat dokumen

- 22 Desember 2026 — Lengkapi alur per peran dan panduan diagnosis tanpa membagikan log mentah.
