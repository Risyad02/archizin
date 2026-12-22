# Batasan produk ArchIzin

- Tanggal — 22 Desember 2026
- Commit acuan — `cef4cd4`
- Pemilik — pemilik produk dan pemelihara teknis
- Sumber bukti — [DoD](../DEFINITION_OF_DONE.md) §3, §5–6 dan bagian Sengaja di luar cakupan, [ROADMAP](../ROADMAP.md), [ADR](DECISIONS.md), [skema awal](../src/database/migrations/0001_init.sql) dan [layanan dokumen](../src/modules/permit-records/documents/service.ts)

## Batas penggunaan MVP

ArchIzin ditujukan untuk satu perangkat Windows dengan operasi inti offline. [PRD](PRD.md) memuat target perangkat dan hasil yang harus diuji. Instalasi dan pemulihan pada Windows bersih masih memerlukan bukti akseptansi. Kemampuan menjalankan aplikasi offline tidak membuktikan bahwa pemasangannya dapat dilakukan offline.

- **Akun dan sesi.** ADR-002 memusatkan pemakaian MVP pada admin pertama. Session tersimpan di memori selama proses berjalan. DoD §3.3 tetap mensyaratkan uji tiga role. ADR-008 P1 mengharuskan alur pembuatan akun uji melalui aplikasi. Lihat #34.
- **Dokumen.** Pembukaan dan pemeriksaan keberadaan berkas mendukung tautan `local`. Skema juga mengenal `network`, `http`, `gdrive` dan `sharepoint`. Keempat jenis tersebut belum didukung untuk pembukaan dan pemeriksaan aktual. Status lama yang dikembalikan untuk tautan nonlokal tidak membuktikan akses berhasil.
- **Arsitektur.** MVP tidak mencakup akses bersama melalui LAN, operasi multi-user, layanan API untuk klien lain, cloud, microservices, Kubernetes, message broker atau database terdistribusi. Kemungkinan pengembangan selanjutnya di CLAUDE §1 belum menjadi komitmen rilis.
- **Penyimpanan.** Folder arsip dipilih saat setup. Pemindahan folder aktif dan pemulihan cadangan ke perangkat lain adalah dua kebutuhan berbeda. P5 (keputusan awal) mensyaratkan pilihan root baru oleh administrator saat uji restore lintas perangkat.

P6 (keputusan awal) menargetkan MSI dengan WebView2 offline. Tinjau konfigurasi Tauri pada 13.1. Lihat [PRD](PRD.md) dan DoD #25 untuk ambang performa P2.

## Keputusan yang berlaku dan waktu peninjauan

| Keputusan | Kapan perlu ditinjau |
|---|---|
| Windows, satu perangkat, offline dan stack ADR-001 | Saat pemilik membuka cakupan platform atau model penyebaran baru. Perubahan stack memerlukan ADR sesuai [CLAUDE](../CLAUDE.md) §2. |
| Session in-memory dan lingkup akun ADR-002 | Bila kebutuhan autentikasi atau pengelolaan akun berubah melalui keputusan baru. Selama ini berlaku, uji login ulang saat restart. |
| Gunakan sql.js untuk integrasi. Jangan mengandalkan transaksi lintas panggilan plugin SQL karena pool tidak menjamin koneksi yang sama (ADR-003). | Tinjau bila mekanisme akses data berubah. Verifikasi perilaku koneksi dan rekam keputusan arsitektur sebelum mengganti pola. |
| Indikator masa berlaku tidak mengubah status tercatat (ADR-004). | Bila pemilik menghendaki transisi status bisnis otomatis, tentukan aturan dan dampak pada histori terlebih dahulu. |

## Pekerjaan yang ditunda

| Kebutuhan | Status dan pemicu keputusan |
|---|---|
| Pindah lokasi penyimpanan | Tidak wajib untuk MVP (P3, DoD #16, P2 dalam skala prioritas). |
| Edit definisi field yang sudah digunakan | Tidak wajib untuk MVP. Tinjau setelah uji lapangan (P4, DoD #18). |
| Arsip rekap manual dan pembandingan dengan hasil sistem | Kandidat setelah Fase 8 di ROADMAP. Menunggu keputusan lokasi, skema dan audit sebelum dijadwalkan. Ekspor tabel rekap sistem sudah tersedia. |
| Pengelolaan akun OPERATOR dan VIEWER | ADR-002 mencatat v1.1. Kebutuhan minimal sebelum akseptansi masih berupa usulan di ROADMAP, sesuai ADR-008. |
| LAN, multi-user dan API | Di luar MVP. Memerlukan keputusan cakupan baru sebelum dijadwalkan. |

Lihat [keputusan pemilik](README.md#keputusan-pemilik). Untuk risiko rilis, rujuk DoD §5 dan §3.9.

## Riwayat dokumen

- 2026-12-21 — PR-C1 mencatat batas MVP, keputusan arsitektur yang berlaku dan pemicu peninjauan.
- 2026-12-22 — Selaraskan batas penggunaan dan peninjauan dengan P1–P6.
