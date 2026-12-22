# Daftar periksa rilis

Tanggal 22 Desember 2026 · Commit acuan `4939f3d` · Pemilik pengelola rilis
Sumber bukti — `package.json`, `src-tauri/{Cargo.toml,tauri.conf.json}`, [DoD §3](../DEFINITION_OF_DONE.md) dan ROADMAP Fase 13.

Versi yang tercantum di ketiga berkas adalah `0.1.0`. Angka ini tidak membuktikan rilis telah diterbitkan.

1. Selesaikan stabilisasi. Tinjau seluruh pemblokir DoD §3.9, khususnya keselamatan data, otorisasi service, audit, validasi masukan, operasi offline, pencatatan error dan utang P0. Hentikan distribusi selama masih ada pemblokir.
2. Cocokkan versi aplikasi, commit, tag Git dan [catatan perubahan](../CHANGELOG.md). Simpan bukti gate lokal, CI dan pengujian native.
3. Di lingkungan build Windows uji, verifikasi `npm run tauri -- build`. Catat nama, format dan ukuran artefak, versi runtime dan hasil instalasi tanpa alat pengembangan.
4. Jalankan [akseptansi](ACCEPTANCE_TEST.md), termasuk upgrade, pemulihan dan uninstall. Periksa panduan pengguna serta catatan keterbatasan.
5. Sebelum distribusi, cocokkan installer yang diuji dengan versi, tag, catatan rilis, [panduan instalasi](INSTALASI_WINDOWS.md) dan [pemulihan](BACKUP_RESTORE.md).

Belum diverifikasi: hasil build installer Windows, tag rilis dan paket distribusi offline.

## Riwayat dokumen

- 22 Desember 2026 — Turunkan daftar periksa dari gate rilis.
