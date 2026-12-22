# Akseptansi Windows

Tanggal 22 Desember 2026 · Commit acuan `079f508` · Pemilik penguji
Sumber bukti — [DoD §3](../DEFINITION_OF_DONE.md), [ADR-008](DECISIONS.md) dan [matriks izin](SECURITY.md).

**Belum diverifikasi: seluruh skenario berikut.** Eksekusi Fase 13 oleh penguji selain penulis kode. Catat versi, mesin, tanggal, status jaringan dan peran. Gunakan Windows bersih tanpa alat pengembangan, internet mati, data fiktif dan salinan yang dapat dibuang. Siapkan dua jenis izin dengan opsi tunggal dan jamak, tanggal di sekitar batas masa berlaku, dokumen lokal, CSV dan Excel dengan baris valid serta tidak valid.

## Skenario

| DoD dan peran | Langkah | Hasil yang diharapkan |
|---|---|---|
| §3.7 ADMIN | Uji instalasi bersih, setup admin dan lokasi. Login salah lalu benar, tutup dan buka kembali. | Aplikasi berjalan offline, menolak sandi salah dan meminta login ulang. P6 keputusan awal, verifikasi MSI dan WebView2 offline pada 13.1. |
| §3.3 ADMIN | Buat akun OPERATOR dan VIEWER melalui aplikasi. | Akun terpisah dapat login. Terblokir oleh #34. Jangan mengganti bukti ini dengan seed SQL. |
| §3.1 ADMIN dan OPERATOR masing-masing | Buat jenis, kelola opsi, tambah dan edit izin, cek detail, hapus data uji terakhir. | Nilai dinamis tersimpan sesuai jenis, data terhapus hilang dari daftar, aktivitas tercatat. |
| §3.1 Staf | Tambah dokumen, validasi, buka, lepas tautan dan buat ulang folder yang belum ada. | Folder sesuai template, status sesuai berkas dan isi dapat dibuka. |
| §3.1 Staf | Pratinjau kedua format, petakan, validasi, periksa ringkasan dan log aktivitas. | Kesalahan dapat ditelusuri ke baris dan jumlah tersimpan cocok. |
| §3.1–3.2 Semua peran | Cari field inti dan dinamis, filter, urutkan, pindah halaman, buka dokumen dan ekspor Excel, CSV, PDF. | Hasil sesuai data dan filter aktif tanpa permintaan internet. |
| §3.1 Semua peran | Bandingkan daftar, Dashboard dan rekap bulanan, triwulan, semester dan tahun dengan hitungan manual. | Total sesuai filter dan indikator sesuai aturan H-90/60/30/14/7. |
| §3.3 VIEWER dan OPERATOR | Uji setiap larangan matriks melalui UI dan service. Periksa log serta validasi path dan command. | VIEWER hanya membaca, membuka dan mengekspor. OPERATOR tidak mengelola akun atau backup. Tidak ada perubahan terlarang atau sandi dalam log. |
| §3.4 ADMIN | Cadangkan tiap jenis, pulihkan ke instalasi kosong, uji penolakan arsip tidak valid dan upgrade dari versi sebelumnya. | Cadangan otomatis sebelum perubahan, isi sesuai jenis, audit dan log teknis terpisah, data lama aman. P5 keputusan awal, ADMIN memilih root baru lintas perangkat dan dokumen tetap terbuka. |
| §3.5 Semua peran | Jalankan protokol #25, navigasi daftar besar, ukur idle dan ukuran installer. | Bandingkan dengan #25, UI responsif. Catat memori untuk 13.6. |
| §3.6–3.9 Penguji | Tinjau regresi otomatis, panduan, versi, tag, changelog, lokasi data dan dampak uninstall. | Bukti lengkap dan tidak ada pemblokir §3.9. |

Staf berarti ADMIN dan OPERATOR. Ulangi per peran dan catat terblokir bila prasyarat tidak tersedia.

| Skenario | Peran | Hasil aktual | Lulus / gagal / terblokir | Bukti tersamarkan |
|---|---|---|---|---|
| … | … | Belum diuji | — | — |

## Riwayat dokumen

- 22 Desember 2026 — Susun skenario offline dan pisahkan hambatan akun dari hasil uji.
