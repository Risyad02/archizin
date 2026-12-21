# ArchIzin

[FAKTA] Aplikasi desktop offline untuk perangkat daerah yang mengelola izin, field dinamis, arsip dokumen, pemantauan masa berlaku, rekap dan pertukaran data. Target MVP adalah Windows. Lihat [ROADMAP](ROADMAP.md) dan [Definition of Done](DEFINITION_OF_DONE.md) §3 dan §6 untuk status dan batas rilis.

[FAKTA] Stack utama memakai Tauri 2, React 19, TypeScript, Tailwind CSS 4 dan SQLite melalui plugin SQL Tauri (`package.json`, `src-tauri/Cargo.toml`).

## Persiapan pengembangan

[FAKTA] Gunakan Node.js dan npm untuk frontend serta Rust dan Cargo untuk desktop. Versi baseline tercatat di ROADMAP bagian Pra-Fase 13. Jalankan dari direktori yang berisi `package.json` dan `package-lock.json`.

```sh
npm ci --no-audit
npm run typecheck
npm run lint
npm test
```

[FAKTA] Script `test` memakai `vitest run --passWithNoTests`. Periksa jumlah test yang dijalankan. Untuk test Rust, jalankan `cargo test` dari `src-tauri/` (DoD §3.6 dan ROADMAP Fase 12).

## Menjalankan desktop

[FAKTA] **Gunakan profil dan arsip uji terpisah.** Database dan arsip disimpan terpisah. Periksa gate keselamatan data pada DoD §3.4 sebelum upgrade. Jangan masukkan data produksi, dokumen atau kredensial ke Git.

```sh
npm run tauri -- dev
```

[FAKTA] Pada instalasi baru, buat admin pertama, pilih lokasi penyimpanan, lalu login (`src/App.tsx:26–70`). Session berada di memori. Login ulang setelah aplikasi ditutup (DoD #13).

[FAKTA] `npm run dev` hanya menjalankan Vite. `npm run build` membangun frontend. `npm run tauri -- build` meminta build desktop sesuai konfigurasi (`package.json:6–12`, `src-tauri/tauri.conf.json`). Kelulusan test frontend belum membuktikan kesiapan installer Windows offline.

## Acuan

- [ROADMAP](ROADMAP.md) untuk fase aktif, baseline dan kuota.
- [CLAUDE](CLAUDE.md) untuk aturan perubahan dan pengalaman teknis.
- [CHANGELOG](CHANGELOG.md) untuk riwayat fitur dan perbaikan.
- [Definition of Done](DEFINITION_OF_DONE.md) untuk gate, utang dan keputusan.
- [FAKTA] Dokumen tambahan di `docs/` dikelola lokal sesuai `.gitignore:28`.
