# Architecture Decision Records (ADR) — ArchIzin

## ADR-001: Tauri v2 + React + TypeScript + SQLite (Offline-First)
- **Status:** Diterima (Fase 0)
- **Keputusan:** Aplikasi desktop offline-first memakai Tauri v2 (`tauri-plugin-sql` SQLite, `fs`, `dialog`, `opener`), React 19, TypeScript, Tailwind CSS v4, dan font lokal `@fontsource`.
- **Alasan:** Ringan untuk perangkat daerah berspesifikasi minimum (RAM 4 GB, Intel i3/Celeron, Windows 10 64-bit), tanpa ketergantungan internet/CDN.

## ADR-002: Single-User MVP & Session In-Memory
- **Status:** Diterima (2026-12-09)
- **Keputusan:** Rilis MVP difokuskan untuk single-user (1 akun Admin pada perangkat). Manajemen User (`OPERATOR`/`VIEWER`) ditunda ke v1.1, tetapi penegakan `assertCan(actor.role, ...)` di service tetap dipertahankan. Session login disimpan in-memory (`authStore.ts`, login ulang tiap aplikasi dibuka) demi keamanan perangkat kantor bersama.

## ADR-003: Adapter `sql.js` untuk Integration Test & Pola Non-Transaksi Pool
- **Status:** Diterima (Fase 9.1)
- **Konteks:** `tauri-plugin-sql` memakai connection pool `sqlx`, sehingga `BEGIN`/`COMMIT` lintas panggilan `db.execute` tidak andal di aplikasi nyata.
- **Keputusan:**
  1. Integration test berjalan di Vitest memakai `sql.js` in-memory (`src/test/sqlClient.ts`, `testDb.ts`) yang menolak pernyataan kontrol transaksi (`BEGIN`/`COMMIT`/`ROLLBACK`).
  2. Operasi multi-baris memakai pernyataan tunggal atomik (`INSERT ... ON CONFLICT DO UPDATE` di `replaceCustomFieldValues`) atau penanda batch (`sumber_data = 'import:<id>'` untuk pembatalan `undoImport`).

## ADR-004: Indikator Masa Berlaku Visual (Tanpa Menulis `status_id`)
- **Status:** Diterima (Fase 6)
- **Keputusan:** `computeExpiryBadge` membaca `status_rules` (H-90/60/30/14/7) sebagai badge visual di UI tanpa mengubah kolom `status_id` di database, mengecualikan status `dicabut` dan `tidak_aktif`.

## ADR-005: Penutupan Pool SQLite (`closeDb`) Sebelum Restore di Windows
- **Status:** Diterima (Tahap 2.2, commit `470e4bf`)
- **Konteks:** Di Windows, `sqlx::SqlitePool` mengunci file `archizin.db` sehingga `fs::rename`/`fs::remove_file` gagal dengan `os error 5 (Access is denied)`.
- **Keputusan:** Sebelum `restore_backup_archive`, frontend menjalankan `PRAGMA wal_checkpoint(TRUNCATE)` lalu `db.close()` (`sql:allow-close`), dan Rust menghapus sidecar `-wal`/`-shm` sebelum mengganti file database.

## ADR-006 — Dokumentasi `docs/` dilacak Git

- **Status** Diterima
- **Tanggal** 2026-12-21
- **Konteks** Sebelumnya `docs/` diabaikan Git. Agent dan kontributor baru tidak dapat membaca dokumen yang tidak ada dalam clone.
- **Keputusan** Balik kebijakan sebelumnya dan lacak dokumentasi yang disetujui di Git. Gunakan [indeks dokumentasi](README.md) sebagai titik masuk.
- **Dampak** Perubahan dapat ditinjau bersama kode. Periksa kelayakan publikasi sebelum staging. Metadata Windows dan salinan lama panduan agent tetap diabaikan.

## ADR-007 — Proposal awal dipindahkan ke arsip

- **Status** Diterima
- **Tanggal** 2026-12-21
- **Konteks** Rancangan awal dapat berbeda dari implementasi dan keputusan terbaru.
- **Keputusan** Simpan enam dokumen awal bernomor 01–06 di `docs/arsip/` dengan banner historis. Pertahankan teks asli di bawah banner.
- **Dampak** Gunakan kode dan ADR untuk keputusan terkini. Arsip membantu menelusuri alasan rancangan awal.

## ADR-008 — Akseptansi akun, performa dan batas MVP

- Tanggal — 22 Desember 2026
- Pemilik — pemilik produk
- Bukti — [alur awal](../src/App.tsx), [layanan akun](../src/modules/auth/service.ts), [matriks izin](../src/lib/permissions.ts) dan [DoD](../DEFINITION_OF_DONE.md) §3, §5–6

### Diterima — P1 sampai P4

- **P1.** ADR-002 menjelaskan fokus awal satu admin. DoD §3.1 dan §3.3 tetap menuntut bukti untuk tiga role. Akun uji OPERATOR dan VIEWER hanya cukup jika dibuat melalui aplikasi. Setup saat ini hanya membuat admin pertama. Data uji otomatis tidak memenuhi syarat ini. Catat ketidakselarasan sebagai #34 sebelum akseptansi. Usulan pengelolaan minimal di ROADMAP masih menunggu persetujuan.
- **P2.** Terapkan ambang Dashboard dan metode pengukuran DoD #25. Ukur memori idle pada 13.6 sebelum menetapkan batas.
- **P3.** Pindah lokasi arsip aktif di luar kewajiban MVP. #16 tetap berprioritas P2.
- **P4.** Edit definisi field yang sudah digunakan di luar kewajiban MVP. #18 tetap berprioritas P2 dan ditinjau setelah uji lapangan.

### Keputusan awal — P5 dan P6

- **P5.** Pemilihan root arsip baru oleh administrator menjadi kriteria akseptansi restore lintas perangkat.
- **P6.** Target distribusi adalah MSI dengan WebView2 offline. Periksa kelayakan konfigurasi Tauri pada 13.1.

## Riwayat dokumen

- 2026-12-22 — Tambahkan ADR-008 tanpa mengubah ADR-001 sampai ADR-007.
