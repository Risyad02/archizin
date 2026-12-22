# Alur satu checkpoint

Tanggal 22 Desember 2026 · Commit acuan `f55b31e` · Pemilik pengelola kontribusi
Sumber bukti — [AGENTS](../../AGENTS.md), [DoD](../../DEFINITION_OF_DONE.md), [kontribusi](../../CONTRIBUTING.md) dan [rencana](../agent/RENCANA_DOKUMENTASI.md).

1. Tetapkan mandat, tingkat review dan batas berhenti lewat [rencana checkpoint](../templates/CHECKPOINT.md). Baca berkas aktual dan kontrak yang dipanggil. Mulai dari master terbaru yang bersih, lindungi perubahan lokal.
2. Telusuri riwayat dan keputusan. Untuk bug, dokumentasikan reproduksi dengan data sintetis, hasil aktual dan harapan. Bila diizinkan, buktikan regresi dengan test yang gagal sebelum perbaikan.
3. Implementasikan perubahan terkecil yang disetujui. Pertahankan migrasi lama, batas service dan audit. Sinkronkan dokumen pemilik informasi. Catat temuan di luar cakupan secara terpisah.
4. Jalankan [gate](../../CONTRIBUTING.md) dan gate khusus DoD. Uji jalur normal dan gagal. Catat keterbatasan melalui [bukti selesai](../templates/BUKTI_SELESAI.md). Pada penutupan fase, tunjukkan bukti Q-UI, Q-TEST dan Q-DEBT.
5. Hanya bila diizinkan, stage per file, periksa diff dan commit. Tinjau daftar file, tautan, risiko publik, CI dan SHA sesudah push. Ulangi pemeriksaan untuk revisi baru.
6. Tingkat B berhenti pada PR. Tingkat A memerlukan mandat merge eksplisit dan semua syarat lulus. Cocokkan SHA terbaru, konfirmasi hasil merge dan master bersih. Berhenti sesuai mandat.

## Riwayat dokumen

- 22 Desember 2026 — Versi awal untuk PR-C5.
