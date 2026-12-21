# Indeks dokumentasi ArchIzin

- Tanggal — 21 Desember 2026
- Commit acuan — `5b2bcd1`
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

## Riwayat dokumen

- 2026-12-21 — PR-C0 menambahkan indeks, peta acuan dan arsip historis.
