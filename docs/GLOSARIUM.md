# Glosarium ArchIzin

- Tanggal — 21 Desember 2026
- Commit acuan — `cef4cd4`
- Pemilik — pemilik produk dan pemelihara dokumentasi
- Sumber bukti — [skema dan seed](../src/database/migrations/0001_init.sql), [aturan tanggal](../src/database/migrations/0004_seed_status_rules.sql), [modul aplikasi](../src/modules/), [ADR](DECISIONS.md) dan [DoD](../DEFINITION_OF_DONE.md)

Istilah di sini menjelaskan pemakaian dalam aplikasi. Untuk arti hukum suatu jenis izin, gunakan ketentuan yang berlaku di instansi terkait.

## Izin dan arsip

| Istilah | Arti dalam ArchIzin |
|---|---|
| Jenis izin | Kategori yang menentukan field dinamis untuk suatu data izin. |
| Data izin | Satu catatan perizinan yang menghubungkan jenis, nomor izin, pemohon, status, tanggal dan data tambahan. |
| Nomor izin | Identitas izin yang dimasukkan sebagai teks. Berbeda dari ID internal catatan. |
| Pemohon/instansi | Nama yang diisi pada form izin. Nama usaha memiliki isian tersendiri. |
| Tanggal dokumen, terbit, mulai berlaku dan berakhir | Empat isian berbeda. Rekap memakai tanggal terbit atau berakhir. Peringatan masa berlaku mengacu pada tanggal berakhir. |
| Status izin | Nilai pilihan yang tersimpan. Seed awal mencakup Draft, Dalam Proses, Aktif, Akan Berakhir, Kedaluwarsa, Dicabut, Tidak Aktif dan Lainnya. |
| Indikator masa berlaku | Peringatan visual dari selisih hari. Ambang awal H-90, H-60, H-30, H-14 dan H-7. Izin Dicabut atau Tidak Aktif dikecualikan. Lihat [aturan indikator](../src/modules/permit-status/expiry.ts). |
| Root arsip | Direktori utama yang dipilih untuk menyimpan folder dan berkas izin. Template folder menentukan susunan subdirektorinya. |
| Tautan dokumen | Catatan lokasi berkas yang terhubung ke izin. Melepas tautan mempertahankan berkas fisik. Status tautan menyatakan hasil pemeriksaan dokumen, terpisah dari status izin. |
| Rekapitulasi | Penghitungan izin yang belum dihapus untuk periode dan kelompok pilihan. [Query rekap](../src/modules/rekap/rekapQuery.ts) mencakup semua status, sehingga jumlahnya dapat berbeda dari panel pemantauan masa berlaku. |
| Batch impor | Sekumpulan baris dari satu proses impor. [Riwayat impor](../src/modules/imports/repository.ts) memakai penanda sumber untuk mengenali izin dalam batch yang dibatalkan. |

## Data dan pengembangan

| Istilah | Arti dalam proyek |
|---|---|
| Field inti | Isian stabil pada tabel izin, misalnya nomor izin dan nama pemohon. |
| Field dinamis atau custom field | Isian yang didefinisikan per jenis izin. Field dapat ditetapkan wajib atau bisa dicari. |
| EAV (Entity–Attribute–Value) | Pola yang menghubungkan catatan izin, definisi field dan nilai bertipe. Contohnya, satu izin dapat memiliki nilai bilangan untuk field yang hanya berlaku pada jenisnya. |
| Soft delete | Penghapusan logis. Izin ditandai dengan waktu penghapusan. Opsi field dinonaktifkan agar label lama tetap dapat digunakan. |
| Migrasi | Perubahan skema atau data awal yang dijalankan berurutan menurut versi database. |
| Role dan aksi | Role menentukan kumpulan aksi yang boleh dilakukan. Lihat [matriks izin](../src/lib/permissions.ts). |
| Audit log dan system log | Audit merekam aktivitas bisnis pengguna. Log sistem membantu diagnosis masalah teknis. |
| ADR | Catatan keputusan arsitektur, konteks dan alasannya. Lihat [daftar keputusan](DECISIONS.md). |
| MVP | Cakupan produk untuk rilis awal, dengan syarat kelulusan di DoD Level 3. |
| Checkpoint dan fase | Checkpoint adalah satu potongan kerja yang dapat diverifikasi. Fase mengelompokkan checkpoint untuk tujuan di [ROADMAP](../ROADMAP.md). |
| Gate | Pemeriksaan yang harus dipenuhi sebelum pekerjaan dapat dinyatakan selesai pada level terkait. |
| Q-UI | Minimal satu peningkatan UI atau pengalaman pengguna yang nyata per fase. |
| Q-TEST | Minimal satu tambahan pengujian di luar fitur fase itu sendiri. |
| Q-DEBT | Minimal satu utang dari register dilunasi per fase. Bukti ketiga kuota mengikuti DoD §2.9. |

## Riwayat dokumen

- 2026-12-21 — PR-C1 mendefinisikan istilah berdasarkan pemakaian di kode dan dokumen induk.
