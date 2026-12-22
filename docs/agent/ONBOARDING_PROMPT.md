# Prompt onboarding dan audit baca-saja

Tanggal 22 Desember 2026 · Commit acuan `f55b31e` · Pemilik pengelola kontribusi
Sumber bukti — [AGENTS](../../AGENTS.md), [DoD](../../DEFINITION_OF_DONE.md), [kontribusi](../../CONTRIBUTING.md) dan [rencana](../agent/RENCANA_DOKUMENTASI.md).

Salin prompt berikut dan isi ruang lingkup sebelum memulai.

> Audit ArchIzin dalam Bahasa Indonesia. Fokus pada … dan berhenti setelah laporan. Jangan mengubah file, menjalankan aplikasi, menyentuh database, memasang dependensi atau menerbitkan hasil.
>
> Catat branch, HEAD dan perubahan lokal dengan `git status -sb`, `git rev-parse HEAD` dan `git diff --stat`. Baca panduan agent, kontribusi, CLAUDE terutama Known Issues, ROADMAP, CHANGELOG, DoD dan indeks docs. Telusuri keputusan terkait sebelum menyimpulkan adanya kesalahan.
>
> Baca alur UI → service → repository → SQLite serta batas Rust bila terkait. Cocokkan izin, validasi, audit dan test dengan dokumen. Untuk setiap klaim tulis sumber file atau perintah. Pisahkan pengamatan, kesimpulan dan hal yang belum diverifikasi. Jangan bocorkan rahasia, data pribadi atau rincian eksploitasi.
>
> Laporkan status Git, tujuan, tabel klaim dan bukti, kontradiksi, dampak, usulan test normal dan gagal, serta keputusan yang masih diperlukan. Bedakan membaca test dari menjalankannya. Berhenti sebelum implementasi.

## Riwayat dokumen

- 22 Desember 2026 — Versi awal untuk PR-C5.
