# Panduan Pengguna & Pemecahan Masalah — ArchIzin

## 1. Penggunaan Singkat
1. **Setup Awal:** Saat pertama kali dibuka, buat akun **Admin Pertama**, lalu pilih **Lokasi Penyimpanan Arsip** (`storage_root`).
2. **Master Jenis Izin:** Buka menu **Jenis Perizinan** untuk menambah jenis izin dan custom field sesuai kebutuhan instansi.
3. **Kelola Data Izin & Dokumen:** Buka **Data Perizinan** untuk menambah/mengubah data izin. Folder fisik dibuat otomatis sesuai template, dan dokumen dapat diunggah ke folder tersebut dari halaman Detail.
4. **Impor & Ekspor:**
   - Gunakan menu **Impor Data** untuk mengunggah file `.xlsx`/`.csv` daftar izin, memeriksa pratinjau/galat, dan membatalkan batch jika terjadi kesalahan.
   - Gunakan tombol **Export Excel / CSV / PDF** di halaman **Data Perizinan** (mengikuti filter aktif) atau **Rekapitulasi**.
5. **Backup & Restore:** Buka menu **Backup & Restore** secara berkala untuk membuat cadangan `.zip`.

## 2. Troubleshooting
- **Folder/File Dokumen Tidak Bisa Dibuka:** Pastikan lokasi penyimpanan arsip tidak dipindahkan di luar aplikasi, lalu klik **Cek Status Dokumen** di halaman Detail Izin.
- **Melihat Log Sistem (`archizin.log`):** Buka menu **Log Aktivitas** dan klik **Buka Folder Log Sistem** untuk mengirim berkas `archizin.log` ke tim teknis jika terjadi kendala.
- **Setelah Restore:** Tutup total dan buka kembali aplikasi agar data baru termuat penuh.
