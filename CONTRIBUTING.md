# Berkontribusi ke ArchIzin

## Sebelum mengubah proyek

1. Baca [README](README.md) untuk persiapan lingkungan dan [ROADMAP](ROADMAP.md) untuk checkpoint aktif.
2. Periksa `git status --short --branch`. Pertahankan perubahan lokal milik kontributor lain. Mulai branch kerja dari `master` terbaru setelah direktori kerja bersih.
3. Tentukan satu perubahan yang dapat diuji. Periksa [riwayat perbaikan](CHANGELOG.md), [konvensi dan Known Issues](CLAUDE.md) serta [Definition of Done](DEFINITION_OF_DONE.md) §4.
4. Baca implementasi dan test terkait. Untuk perubahan skema, periksa migrasi aktual dan siapkan salinan data uji yang terpisah.

## Menjalankan pemeriksaan

Dari root proyek, siapkan dependensi dengan `npm ci --no-audit`. Gunakan lockfile yang dilacak Git. Jalankan pemeriksaan berikut sebelum meminta review.

```sh
npm run typecheck
npm run lint
npm test
git diff --check
```

Catat jumlah file dan test yang lulus, gagal, atau dilewati. Script test menerima kondisi tanpa test. Jika tidak ada test yang ditemukan, selidiki penyebabnya sebelum menyatakan pemeriksaan berhasil.

[CI](.github/workflows/ci.yml) menjalankan pemeriksaan JS/TS pada pull request ke `master` dan push ke `master`. CI menjalankan `npx --no-install vitest run` agar suite kosong terdeteksi. Untuk perubahan native, jalankan `cargo test` dari `src-tauri/` dan ikuti aturan restart serta build di CLAUDE §10. Pengujian desktop dan akseptansi Windows perlu bukti terpisah.

Uji alur normal dan minimal satu alur gagal dengan data sintetis. Ikuti bagian **Gate tambahan menurut jenis perubahan** di DoD. Jika suatu pemeriksaan belum dijalankan, tulis alasannya dan dampaknya terhadap kesiapan checkpoint.

## Menyiapkan pull request

- Gunakan Conventional Commits sesuai CLAUDE §12. Pisahkan perubahan yang tidak berkaitan.
- Stage file secara eksplisit. Periksa `git diff --cached --stat`, `git diff --cached` dan `git diff --cached --check` sebelum commit.
- Repo ini publik. Jangan unggah kredensial, data pribadi, database, arsip pengguna, log mentah, atau langkah eksploitasi. Laporkan masalah sensitif secara privat kepada pemilik.
- Isi [template PR](.github/pull_request_template.md). Jelaskan dampak, bukti verifikasi, risiko tersisa, dan cara membatalkan perubahan. Perbarui dokumen terkait sesuai DoD §2.6.
- Saat menutup fase, tunjukkan bukti Q-UI, Q-TEST dan Q-DEBT sesuai DoD §2.9. Cantumkan nomor utang yang berubah dan bukti sebelum menutupnya.

## Review dan merge

Ikuti tingkat yang ditetapkan pemilik untuk PR tersebut. Pada **Tingkat A**, agent hanya boleh merge bila mandat eksplisit mencakup merge dan semua syaratnya terpenuhi. Pada **Tingkat B**, agent membuka PR lalu berhenti untuk review dan merge oleh pemilik. Jika tingkat belum ditetapkan, jangan mengasumsikan izin merge.

Periksa branch tujuan, daftar file, diff, hasil pemeriksaan dan SHA terbaru. Setelah perubahan tambahan, ulangi pemeriksaan. Jangan force push. Saat melakukan merge yang diizinkan, cocokkan SHA dengan revisi yang telah diperiksa.
