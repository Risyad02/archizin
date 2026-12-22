# Indeks dokumentasi ArchIzin

- Tanggal — 22 Desember 2026
- Commit acuan — `87e0347`
- Pemilik — pemelihara dokumentasi proyek
- Sumber bukti — [keputusan proyek](DECISIONS.md), [roadmap](../ROADMAP.md), [Definition of Done](../DEFINITION_OF_DONE.md) dan [kode aplikasi](../src/)

## Urutan baca

**Pengguna dan administrator.** Mulai dari [panduan pengguna](USER_GUIDE.md). Sebelum menangani cadangan, baca [panduan backup dan restore](BACKUP_RESTORE.md) dan periksa status verifikasi di [DoD](../DEFINITION_OF_DONE.md) §3.4.

**Kontributor.** Baca [README proyek](../README.md), [panduan kontribusi](../CONTRIBUTING.md), lalu acuan teknis sesuai perubahan.

**Agent.** Baca [AGENTS](../AGENTS.md), [CLAUDE](../CLAUDE.md), [ROADMAP](../ROADMAP.md), [CHANGELOG](../CHANGELOG.md) dan [DoD](../DEFINITION_OF_DONE.md). Periksa keputusan, kode dan test aktual sebelum menyusun perubahan. Untuk PR dokumentasi, ikuti [rencana kerja](agent/RENCANA_DOKUMENTASI.md).

## Peta sumber kebenaran

Tulis setiap informasi di dokumen pemiliknya. Dokumen lain menautkan ke sana. Jika ada selisih, gunakan kode untuk menentukan perilaku aktual. Belum diverifikasi: akseptansi Windows sesuai DoD §3.

| Informasi | Dokumen pemilik | Pembaca utama |
|---|---|---|
| Kebutuhan dan kriteria penerimaan MVP | [PRD](PRD.md) | Pemilik, penguji, kontributor |
| Lingkup dan fitur yang ditunda | [Batasan](BATASAN.md) | Pemilik, kontributor |
| Arti istilah produk dan teknis | [Glosarium](GLOSARIUM.md) | Semua pembaca |
| Lapisan dan alur aplikasi | [Arsitektur](ARCHITECTURE.md) | Pengembang |
| Skema dan migrasi | [Database](DATABASE.md) | Pengembang, penguji |
| Keputusan dan alasan perubahan | [ADR](DECISIONS.md) | Pemilik, kontributor |
| Kendali akses dan perlindungan data | [Keamanan](SECURITY.md) | Pengembang, administrator |
| Jenis cadangan dan pemulihan | [Backup dan restore](BACKUP_RESTORE.md) | Administrator |
| Alur harian dan pemecahan masalah | [Panduan pengguna](USER_GUIDE.md) | Pengguna |
| Service, tabel, aksi dan test per modul | [Modul](MODULES.md) | Pengembang |
| Halaman, rute dan tata letak | [Antarmuka](UI_UX.md) | Pengembang, penguji |
| Nama gambar dan lebar viewport | [Tangkapan layar](assets/screenshots/README.md) | Penguji |
| Lingkungan pengembangan | [Pengembangan](DEVELOPMENT.md) | Kontributor |
| Strategi dan perintah test | [Pengujian](TESTING.md) | Pengembang |
| Skenario Windows per peran | [Akseptansi](ACCEPTANCE_TEST.md) | Penguji |
| Instalasi, lokasi data dan uninstall | [Instalasi Windows](INSTALASI_WINDOWS.md) | Administrator |
| Format dan aturan pertukaran data | [Impor dan ekspor](IMPORT_EXPORT.md) | Pengguna |
| Versi, artefak dan daftar periksa distribusi | [Rilis](RILIS.md) | Pengelola rilis |
| Audit awal baca-saja | [Prompt onboarding](agent/ONBOARDING_PROMPT.md) | Agent |
| Langkah kerja per checkpoint | [Alur checkpoint](agent/CHECKPOINT_WORKFLOW.md) | Agent |
| Format siap salin | [ADR](templates/ADR.md), [checkpoint](templates/CHECKPOINT.md), [bukti selesai](templates/BUKTI_SELESAI.md) | Kontributor |
| Urutan PR dokumentasi | [Rencana dokumentasi](agent/RENCANA_DOKUMENTASI.md) | Agent, peninjau |
| Fase dan checkpoint | [Roadmap](../ROADMAP.md) | Tim proyek |
| Kriteria selesai dan register utang | [DoD](../DEFINITION_OF_DONE.md) | Penguji, peninjau |
| Riwayat perubahan | [Changelog](../CHANGELOG.md) | Kontributor |
| Indeks dan pertanyaan terbuka | Halaman ini | Semua pembaca |

## Arsip historis

Untuk kontributor yang menelusuri rancangan awal. Gunakan [ADR-007](DECISIONS.md) untuk memahami status arsip.

- [Evaluasi teknologi](arsip/01_TECHNOLOGY_EVALUATION.md)
- [Proposal arsitektur](arsip/02_ARCHITECTURE_PROPOSAL.md)
- [Proposal database](arsip/03_DATABASE_PROPOSAL.md)
- [Proposal antarmuka](arsip/04_UI_UX_PROPOSAL.md)
- [Rencana implementasi awal](arsip/05_IMPLEMENTATION_PLAN.md)
- [Panduan awal Tauri](arsip/06_GETTING_STARTED_TAURI.md)

## Keputusan pemilik

Lihat [ADR-008](DECISIONS.md) untuk alasan dan [DoD](../DEFINITION_OF_DONE.md) §6 untuk tindak lanjut. Nomor P di sini adalah nomor keputusan, terpisah dari prioritas utang.

| ID | Status | Dampak |
|---|---|---|
| P1 | Diterima | Akun uji OPERATOR dan VIEWER hanya sah untuk akseptansi jika dibuat melalui alur di aplikasi. Lihat #34. |
| P2 | Diterima | Gunakan ambang dan metode uji Dashboard di DoD #25. Ukur memori saat idle pada 13.6 sebelum menetapkan batas. |
| P3 | Diterima | Pindah lokasi arsip aktif tidak wajib untuk MVP (#16). |
| P4 | Diterima | Edit definisi field lama tidak wajib untuk MVP. Tinjau setelah uji lapangan (#18). |
| P5 | Keputusan awal | Untuk restore lintas perangkat, administrator memilih root arsip baru sebagai kriteria akseptansi. |
| P6 | Keputusan awal | Installer MSI dengan WebView2 offline. Periksa kelayakan konfigurasi Tauri pada 13.1. |

## Pertanyaan terbuka

Belum ada pertanyaan tambahan. P5 dan P6 tetap keputusan awal.

## Riwayat dokumen

- 2026-12-21 — PR-C0 menambahkan indeks, peta acuan dan arsip historis.
- 2026-12-21 — PR-C1 menambahkan acuan produk dan daftar pertanyaan untuk pemilik.
- 2026-12-22 — P1–P6 dipindahkan ke keputusan pemilik sesuai ADR-008.
- 2026-12-22 — PR-C6 memetakan acuan teknis, operasi, pengujian dan alat bantu agent.
