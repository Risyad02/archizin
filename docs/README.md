# Indeks dokumentasi ArchIzin

- Tanggal — 21 Desember 2026
- Commit acuan — `cef4cd4`
- Pemilik — pemelihara dokumentasi proyek
- Sumber bukti — [keputusan proyek](DECISIONS.md), [roadmap](../ROADMAP.md), [Definition of Done](../DEFINITION_OF_DONE.md) dan [kode aplikasi](../src/)

## Urutan baca

**Pengguna dan administrator.** Mulai dari [panduan pengguna](USER_GUIDE.md). Sebelum menangani cadangan, baca [panduan backup dan restore](BACKUP_RESTORE.md) dan periksa status verifikasi di [DoD](../DEFINITION_OF_DONE.md) §3.4.

**Kontributor.** Baca [README proyek](../README.md), [panduan kontribusi](../CONTRIBUTING.md), lalu acuan teknis sesuai perubahan.

**Agent.** Baca [AGENTS](../AGENTS.md), [CLAUDE](../CLAUDE.md), [ROADMAP](../ROADMAP.md), [CHANGELOG](../CHANGELOG.md) dan [DoD](../DEFINITION_OF_DONE.md). Periksa keputusan, kode dan test aktual sebelum menyusun perubahan. Untuk PR dokumentasi, ikuti [rencana kerja](agent/RENCANA_DOKUMENTASI.md).

## Peta sumber kebenaran

Tulis setiap informasi di dokumen pemiliknya. Dokumen lain menautkan ke sana. Jika ada selisih, gunakan kode untuk menentukan perilaku aktual. Dokumen teknis dan operasional awal masih menunggu rekonsiliasi. Belum diverifikasi: akseptansi Windows sesuai DoD §3.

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

## Pertanyaan terbuka

Rujukan untuk [PRD](PRD.md) dan [batasan](BATASAN.md). Jawaban yang disepakati dicatat di dokumen pemiliknya.

- **P1 — Akseptansi role.** Perlu konfirmasi pemilik: untuk memenuhi DoD §3.1 dan §3.3 dengan setup satu admin sesuai ADR-002, apakah pengujian OPERATOR dan VIEWER memakai akun uji terpisah sudah cukup atau diperlukan alur operasional lain?
- **P2 — Performa.** Perlu konfirmasi pemilik: berapa ambang lulus tunggal untuk waktu buka dashboard dalam rentang target #25, dari dan sampai peristiwa apa waktu dihitung, serta berapa batas memori idle untuk DoD §3.5?
- **P3 — Penyimpanan.** Perlu konfirmasi pemilik: apakah pengguna perlu memindahkan lokasi arsip aktif ke disk lain sebelum MVP (#16)?
- **P4 — Field dinamis.** Perlu konfirmasi pemilik: apakah koreksi definisi field yang sudah dipakai data produksi wajib tersedia sebelum MVP (#18)?
- **P5 — Pemulihan.** Perlu konfirmasi pemilik: apakah arahan awal DoD §6 untuk pemetaan root oleh admin dan pengamanan dokumen yang hanya ada di tujuan menjadi kriteria restore lintas perangkat?
- **P6 — Distribusi.** Perlu konfirmasi pemilik: apakah format MSI dan pemasangan WebView2 secara offline pada DoD §6 menjadi syarat final akseptansi installer?

## Riwayat dokumen

- 2026-12-21 — PR-C0 menambahkan indeks, peta acuan dan arsip historis.
- 2026-12-21 — PR-C1 menambahkan acuan produk dan daftar pertanyaan untuk pemilik.
