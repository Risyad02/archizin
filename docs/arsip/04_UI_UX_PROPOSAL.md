> Arsip historis. Dokumen ini bukan sumber kebenaran dan dapat sudah usang. Keputusan terkini ada di docs/DECISIONS.md dan kode.
# 04. UI/UX Proposal — ArchIzin

Status: DRAFT — menunggu persetujuan

## A. Prinsip Desain

Modern tapi tenang: whitespace cukup, 1 warna aksen, tipografi jelas, tidak ramai (sesuai poin 23). Layout harus tetap nyaman pada resolusi rendah (1366×768 jadi baseline minimum, bukan 1920×1080).

- Font: sans-serif sistem (Inter/​system-ui) — tidak menambah beban loading font eksternal.
- Warna: 1 warna primer (biru instansi-netral), warna status semantik jelas (hijau=aktif, kuning=akan berakhir, merah=kedaluwarsa/dicabut, abu=draft/tidak aktif).
- Komponen: shadcn/ui-style (headless + Tailwind), konsisten di seluruh modul.
- Densitas: mode tabel padat (compact) sebagai default karena data operasional, bukan marketing page.

## B. Navigasi Utama (Sidebar)

Dashboard · Data Perizinan · Jenis Perizinan · Rekap · Import · Export/Laporan · Pengguna · Audit Log · Backup & Restore · Pengaturan

Sidebar collapsible untuk layar kecil. Role menentukan item mana yang muncul (VIEWER tidak melihat Pengguna/Backup/Pengaturan lanjutan).

## C. Halaman Kunci

### Login
Username, password, checkbox "ingat sesi" (dengan batas session timeout tetap berlaku), pesan error jelas (bukan generic).

### Dashboard
Kartu ringkasan (Total izin, Aktif, Akan berakhir, Kedaluwarsa, Dalam proses) + 2 grafik ringan (bar per jenis izin, bar per status) + tabel "akan berakhir dalam N hari" sebagai actionable list. Tidak lebih dari itu — hindari dashboard ramai.

### Data Perizinan (list)
Tabel dengan kolom sesuai poin 24: No, Nomor Izin, Jenis Izin, Pemohon/Instansi, Tgl Terbit, Tgl Berakhir, Status (badge warna), Tahun, Bulan, Dokumen (ikon 📄 "Lihat Dokumen" — klik langsung buka via handler OS), Aksi (Edit/Detail/Hapus sesuai role).
- Search bar di atas (debounced).
- Panel filter collapsible (jenis izin, status, tahun, bulan, rentang tanggal, punya dokumen, link valid).
- Pagination + virtualized rendering untuk dataset besar.

### Tambah/Edit Data
Form dua bagian: **Field Inti** (selalu sama) lalu **Field Tambahan** (dirender dinamis dari `custom_field_definitions` milik jenis izin yang dipilih). Jenis izin dipilih dulu → field tambahan baru muncul. Validasi inline per tipe field.

### Detail Data
Tampilan read-only rapi, tombol "Lihat Dokumen", riwayat perubahan singkat (ambil dari audit log record tsb), tombol Edit/Hapus jika berwenang.

### Jenis Perizinan & Custom Field (Admin)
Daftar jenis izin (CRUD) → masuk ke jenis izin tertentu → kelola daftar custom field (tambah/ubah/nonaktifkan, atur tipe, wajib/tidak, urutan). Perubahan di sini tidak mengubah source code (sesuai poin 4).

### Rekapitulasi
Pilih periode (Bulanan/Triwulanan/Semester/Tahunan/Custom) + filter jenis izin/status → tabel rekap + tombol export.

### Import
Wizard 4 langkah: Pilih File → Preview & Mapping Kolom → Validasi (tampilkan error per baris) → Konfirmasi & Ringkasan Hasil (Total/Berhasil/Gagal, klik untuk lihat detail baris gagal).

### Export / Laporan
Pilih format (Excel/CSV/PDF), otomatis mengikuti filter yang sedang aktif dari halaman Data Perizinan, tombol "Export Sekarang".

### Pengguna (Admin)
Tabel user + role, form tambah/edit user, reset password, nonaktifkan user (bukan hapus permanen agar audit tetap valid).

### Audit Log
Tabel read-only, filter by user/action/entity/tanggal. Tidak ada tombol hapus untuk role non-superadmin.

### Backup & Restore
Tombol "Backup Sekarang" (pilih tipe: DB only / DB+config / Full), daftar riwayat backup, tombol Restore dengan konfirmasi berlapis (+ auto-backup sebelum restore dijalankan, sesuai poin 19).

### Pengaturan
Storage root, backup root, template folder aktif, session timeout, ambang hari peringatan (H-90/60/30/14/7), bahasa.

## D. Pola Interaksi Lintas Halaman

- Delete selalu via dialog konfirmasi eksplisit menyebut nama/nomor izin yang akan dihapus.
- Notifikasi sukses/gagal konsisten via toast, pesan human-readable (bukan kode error mentah).
- Loading state pada semua aksi async (skeleton untuk tabel, spinner untuk aksi tombol).
- Status masa berlaku selalu ditampilkan sebagai badge warna + label, bukan hanya tanggal mentah.
