## Tujuan dan cakupan

- Checkpoint dan tingkat review (A/B)
- Masalah yang diselesaikan dan dampak bagi pengguna
- File atau modul yang berubah dan batas pekerjaan

## Bukti verifikasi

Isi hasil aktual. Tandai pemeriksaan yang belum dijalankan atau tidak relevan beserta alasannya.

| Pemeriksaan | Hasil dan bukti |
|---|---|
| Type-check, lint, git diff --check | |
| Vitest (file, lulus, gagal, dilewati) | |
| Manual jalur normal | |
| Manual jalur gagal | |
| Gate tambahan DoD (data, filesystem, UI, role, Rust) | |

## Risiko dan dokumentasi

- Risiko tersisa dan cara membatalkan perubahan
- Dokumen yang diselaraskan dan nomor utang yang berubah
- Bukti Q-UI, Q-TEST dan Q-DEBT jika menutup fase

## Sebelum review

- [ ] Branch tujuan dan seluruh file sesuai cakupan.
- [ ] Bukti publik bebas data pribadi, kredensial dan rincian eksploitasi.
- [ ] Hasil pemeriksaan sesuai revisi terbaru.

<!-- Tingkat B berhenti di review pemilik. Jangan menandai gate yang belum dijalankan sebagai lulus. -->
