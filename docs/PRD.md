# Kebutuhan produk ArchIzin

- Tanggal — 22 Desember 2026
- Commit acuan — `cef4cd4`
- Pemilik — pemilik produk
- Sumber bukti — [modul aplikasi](../src/modules/), [rute](../src/App.tsx), [izin](../src/lib/permissions.ts), [tujuan proyek](../CLAUDE.md) §1, [ROADMAP](../ROADMAP.md) dan [Definition of Done](../DEFINITION_OF_DONE.md) §3

## Masalah dan tujuan

Perangkat daerah perlu menemukan izin beserta dokumennya, memantau tanggal berakhir, dan menjelaskan angka laporan hingga ke data penyusunnya. Jenis izin memiliki kebutuhan isian yang berbeda. Pekerjaan ini harus dapat dilakukan pada satu perangkat tanpa internet.

ArchIzin menghubungkan data izin, arsip lokal, pemantauan dan pelaporan. Petugas dapat menambah jenis izin beserta isian khusus tanpa mengubah kode. Saat meninjau rekap, petugas dapat membuka daftar izin di balik sebuah angka.

**Di luar tujuan MVP** adalah layanan daring, kolaborasi lintas perangkat dan dukungan sistem operasi lain. Lihat [batasan produk](BATASAN.md) untuk keputusan dan pekerjaan yang ditunda.

## Pengguna dan kewenangan

[Matriks izin](../src/lib/permissions.ts) menetapkan 15 aksi untuk tiga role. Hak berikut bersifat kumulatif dari atas ke bawah.

| Role | Hak dalam matriks |
|---|---|
| VIEWER | Membaca dan mengekspor data izin serta membuka dokumen. |
| OPERATOR | Semua hak VIEWER, ditambah membuat, mengubah dan menghapus izin, menambah, melepas dan memeriksa tautan dokumen, mengelola jenis dan field, menjalankan impor serta melihat audit. |
| ADMIN | Semua hak OPERATOR, ditambah kewenangan pengelolaan akun, pencadangan dan pemulihan. |

[ADR-002](DECISIONS.md) menetapkan satu akun admin pada perangkat untuk MVP. Setup awal menyediakan pembuatan admin pertama. Hak pengelolaan akun di matriks tidak membuktikan ketersediaan antarmuka untuk membuat akun tambahan. Skenario OPERATOR dan VIEWER di bawah merupakan kriteria pengujian role sesuai DoD §3.3. Menurut ADR-008 P1, akun uji terpisah hanya cukup jika dapat dibuat melalui aplikasi. Alur itu belum tersedia. Akseptansi role menunggu penyelesaian DoD #34.

## Cakupan fungsional

Status di bawah menyatakan apa yang tampak pada kode acuan. Akseptansi Fase 12 masih terbuka menurut ROADMAP. Kolom pertama menautkan ke masing-masing dari 12 modul.

| Modul | Kebutuhan MVP | Status implementasi |
|---|---|---|
| [auth](../src/modules/auth/) | Memulai pemakaian dan mengakhiri sesi | Setup admin pertama, login dan logout tersedia. Pengelolaan akun tambahan belum tersedia (#34). |
| [storage-settings](../src/modules/storage-settings/) | Memilih penyimpanan lokal | Wizard awal dan template folder tersedia. Pemindahan lokasi dibahas di batasan. |
| [permit-types](../src/modules/permit-types/) | Menentukan jenis izin | Daftar, penambahan dan halaman detail tersedia. |
| [custom-fields](../src/modules/custom-fields/) | Menentukan isian per jenis | Penambahan field, opsi pilihan tunggal/jamak dan penonaktifan opsi tersedia. Edit definisi lama di luar kewajiban MVP (#18). |
| [permit-records](../src/modules/permit-records/) | Mengelola dan mencari izin beserta arsip | Form, detail, soft delete, filter, urutan dan paginasi tersedia. Submodul dokumen menyediakan penambahan, pembukaan, pemeriksaan dan pelepasan tautan lokal. |
| [permit-status](../src/modules/permit-status/) | Membedakan status tercatat dari peringatan tanggal | Pilihan status dan indikator visual tersedia sesuai ADR-004. |
| [dashboard](../src/modules/dashboard/) | Menentukan izin dan arsip yang perlu ditinjau | Ringkasan, tren, masa berlaku, kesehatan arsip dan aktivitas sesuai izin tersedia. |
| [rekap](../src/modules/rekap/) | Menelusuri laporan per periode | Rekap bulanan, triwulanan, semester dan tahunan tersedia menurut tanggal terbit atau berakhir, dengan tautan ke daftar. |
| [imports](../src/modules/imports/) | Memeriksa data sebelum memasukkannya | Wizard Excel/CSV, pemetaan, validasi, ringkasan, laporan baris gagal, riwayat dan pembatalan batch tersedia. |
| [exports](../src/modules/exports/) | Menyimpan hasil kerja untuk pelaporan | Ekspor daftar terfilter dan tabel rekap ke Excel, CSV dan PDF tersedia. |
| [audit-log](../src/modules/audit-log/) | Meninjau aktivitas dan mencari log teknis | Halaman Log Aktivitas dan akses folder log sistem tersedia. Cakupan audit mengikuti DoD §3.4. |
| [backup](../src/modules/backup/) | Mencadangkan serta memulihkan data | Pilihan database, database dengan konfigurasi dan cadangan penuh tersedia. Belum diverifikasi: pemulihan lengkap pada instalasi Windows kosong. |

## Cerita pengguna dan kriteria penerimaan

Gunakan data uji terpisah. Setiap baris menyatakan hasil yang harus dibuktikan, termasuk ketika prasyarat tidak terpenuhi.

| Sebagai pengguna, saya ingin … | Kriteria penerimaan | DoD |
|---|---|---|
| ADMIN menyiapkan perangkat untuk kerja offline | Pada instalasi bersih tanpa internet, buat admin, pilih arsip, masuk dan buka dashboard. Setelah aplikasi ditutup dan dibuka lagi, pengguna harus login ulang. | §3.2, §3.3, §3.7 |
| OPERATOR memasukkan izin dengan field wajib | Definisi mengikuti jenis izin. Form menolak field wajib kosong atau tanggal berakhir sebelum tanggal terbit. Setelah disimpan, isian dapat dibaca dan diedit. Penghapusan mengeluarkan izin dari daftar aktif. | §3.1, §3.4 |
| OPERATOR mengelola dokumen tanpa kehilangan berkas | Buat folder bila belum tersedia, tambahkan dan buka dokumen lokal. Pemeriksaan menandai berkas yang hilang. Melepas tautan mempertahankan file fisik. | §3.1, §3.4 |
| VIEWER mencari izin dan memeriksa masa berlaku | Pencarian menemukan nomor izin dan field bertanda bisa dicari. Urutan, filter dan perpindahan halaman mempertahankan pilihan. Indikator mengikuti aturan aktif tanpa menimpa status tercatat. | §3.1, §3.5 |
| VIEWER menjelaskan angka laporan | Pilih tahun, periode dan dasar tanggal. Jumlah pada sel yang dibuka sama dengan total daftar terfilter. Ekspor daftar memuat data sesuai filter. | §3.1 |
| OPERATOR memeriksa hasil impor | Petakan kolom dan periksa pratinjau berisi baris valid dan tidak valid. Ringkasan sesuai data tersimpan, baris gagal dapat ditelusuri, dan pembatalan hanya memengaruhi batch yang dipilih. | §3.1, §3.4 |
| ADMIN memeriksa akses dan riwayat | Uji aksi terlarang langsung lewat service untuk setiap role. Aksi ditolak tanpa perubahan bisnis. Audit aksi yang diizinkan dapat ditinjau terpisah dari log teknis. | §3.3, §3.4 |
| ADMIN memulihkan data dan melanjutkan kerja | Uji ketiga jenis cadangan. Verifikasi data, dokumen dan audit setelah pemulihan penuh pada instalasi kosong. Cadangan tidak valid ditolak sebelum penimpaan. Upgrade mempertahankan data. Untuk restore lintas perangkat, administrator memilih root baru dan dapat membuka dokumen di sana (P5, keputusan awal). | §3.4, §3.6 |

## Persyaratan nonfungsional dan bukti rilis

| Aspek | Target dan cara menilai |
|---|---|
| Offline | Jalankan seluruh alur inti tanpa jaringan dari instalasi bersih. Font, ikon dan skrip tersedia lokal. |
| Perangkat dan performa | DoD §5 #25 menetapkan Windows 10 64-bit, Intel i3/Celeron dan RAM 4 GB. Pada 20.000 izin, rata-rata tiga pengukuran dari klik menu Dashboard hingga semua panel selesai dirender harus **< 2 detik**. Target ideal 1 detik. Ukur memori idle pada 13.6 sebelum menetapkan batas. Catat ukuran installer. Belum diverifikasi: hasil pada perangkat minimum. Pengukuran laptop pengembangan di DoD §7 tidak membuktikan target ini. |
| Keamanan | Terapkan hak akses di service, validasi akses berkas, simpan hash Argon2 dan jauhkan kredensial dari log. Uji sesuai DoD §3.3. |
| Keselamatan data | Buktikan integritas setelah upgrade dan pemulihan, ketersediaan cadangan sebelum perubahan skema, serta jejak aksi penting sesuai DoD §3.4. |
| Instalasi | P6 (keputusan awal) menargetkan MSI dengan WebView2 offline. Periksa kelayakan konfigurasi Tauri pada 13.1. Uji pada Windows bersih tanpa alat pengembangan. Catat penanganan WebView2, lokasi data dan hasil uninstall. Belum diverifikasi: installer offline dan perilaku uninstall. |
| Akseptansi | Penguji selain penulis kode menjalankan skenario tertulis. Periksa hasil integrasi dan komponen untuk jalur kritikal serta semua penghalang rilis pada DoD §3.6–3.9. |

## Asumsi, risiko dan pertanyaan

Asumsi kerja mengikuti [batasan MVP](BATASAN.md). Data dan arsip berada pada perangkat yang digunakan. Status implementasi tidak menjamin kesiapan distribusi. Risiko yang masih memerlukan bukti mencakup keselamatan data, pembatasan akses dan keterlacakan aktivitas. Gunakan [Register Utang](../DEFINITION_OF_DONE.md) §5 untuk status dan prioritas.

Lihat [keputusan pemilik](README.md#keputusan-pemilik) untuk keputusan akseptansi role, ambang performa, kebutuhan operasional dan instalasi. Tidak ada target adopsi pengguna atau waktu penghematan kerja yang ditetapkan di sini.

## Riwayat dokumen

- 2026-12-21 — PR-C1 menyusun cakupan produk, status implementasi dan kriteria penerimaan berdasarkan kode dan DoD.
- 2026-12-22 — Kriteria akseptansi dan batas MVP mengikuti ADR-008.
