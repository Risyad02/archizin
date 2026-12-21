# Batasan produk ArchIzin

- Tanggal — 21 Desember 2026
- Commit acuan — `cef4cd4`
- Pemilik — pemilik produk dan pemelihara teknis
- Sumber bukti — [DoD](../DEFINITION_OF_DONE.md) §3, §5–6 dan bagian Sengaja di luar cakupan, [ROADMAP](../ROADMAP.md), [ADR](DECISIONS.md), [skema awal](../src/database/migrations/0001_init.sql) dan [layanan dokumen](../src/modules/permit-records/documents/service.ts)

## Batas penggunaan MVP

ArchIzin ditujukan untuk satu perangkat Windows dengan operasi inti offline. [PRD](PRD.md) memuat target perangkat dan hasil yang harus diuji. Instalasi dan pemulihan pada Windows bersih masih memerlukan bukti akseptansi. Kemampuan menjalankan aplikasi offline tidak membuktikan bahwa pemasangannya dapat dilakukan offline.

- **Akun dan sesi.** ADR-002 memusatkan pemakaian MVP pada admin pertama. Session tersimpan di memori selama proses berjalan. Pengujian kewenangan mengikuti DoD §3.3 meski pengelolaan akun tambahan ditunda.
- **Dokumen.** Pembukaan dan pemeriksaan keberadaan berkas mendukung tautan `local`. Skema juga mengenal `network`, `http`, `gdrive` dan `sharepoint`. Keempat jenis tersebut belum didukung untuk pembukaan dan pemeriksaan aktual. Status lama yang dikembalikan untuk tautan nonlokal tidak membuktikan akses berhasil.
- **Arsitektur.** MVP tidak mencakup akses bersama melalui LAN, operasi multi-user, layanan API untuk klien lain, cloud, microservices, Kubernetes, message broker atau database terdistribusi. Kemungkinan pengembangan selanjutnya di CLAUDE §1 belum menjadi komitmen rilis.
- **Penyimpanan.** Folder arsip dipilih saat setup. Pemindahan folder aktif dan pemulihan cadangan ke perangkat lain adalah dua kebutuhan berbeda. Jangan menganggap persetujuan untuk satu kebutuhan mencakup yang lain.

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
| Pindah lokasi penyimpanan | DoD #16. Tinjau sebelum MVP jika pengguna perlu pindah disk. |
| Edit definisi field yang sudah digunakan | DoD #18. Tinjau bila data produksi memerlukan koreksi definisi. |
| Arsip rekap manual dan pembandingan dengan hasil sistem | Kandidat setelah Fase 8 di ROADMAP. Menunggu keputusan lokasi, skema dan audit sebelum dijadwalkan. Ekspor tabel rekap sistem sudah tersedia. |
| Pengelolaan akun OPERATOR dan VIEWER | ADR-002 mencatat penundaan ke v1.1. Belum diverifikasi: ketersediaan pada rilis tersebut. |
| LAN, multi-user dan API | Di luar MVP. Memerlukan keputusan cakupan baru sebelum dijadwalkan. |

Lihat [pertanyaan terbuka](README.md#pertanyaan-terbuka) untuk butir yang perlu diputuskan. Untuk risiko rilis, rujuk DoD §5 dan §3.9.

## Riwayat dokumen

- 2026-12-21 — PR-C1 mencatat batas MVP, keputusan arsitektur yang berlaku dan pemicu peninjauan.
