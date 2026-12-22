# ArchIzin

Aplikasi desktop offline untuk perangkat daerah yang mengelola izin, field dinamis, arsip dokumen, pemantauan masa berlaku, rekap dan pertukaran data. Target MVP adalah Windows. Lihat [ROADMAP](ROADMAP.md) dan [Definition of Done](DEFINITION_OF_DONE.md) §3 dan §6 untuk status dan batas rilis.

Stack utama memakai Tauri 2, React 19, TypeScript, Tailwind CSS 4 dan SQLite melalui plugin SQL Tauri (`package.json`, `src-tauri/Cargo.toml`).

## Persiapan pengembangan

Gunakan Node.js dan npm untuk frontend serta Rust dan Cargo untuk desktop. Versi baseline tercatat di ROADMAP bagian Pra-Fase 13. Jalankan dari direktori yang berisi `package.json` dan `package-lock.json`.

```sh
npm ci --no-audit
npm run typecheck
npm run lint
npm test
```

Script `test` memakai `vitest run --passWithNoTests`. Periksa jumlah test yang dijalankan. Untuk test Rust, jalankan `cargo test` dari `src-tauri/` (DoD §3.6 dan ROADMAP Fase 12).

## Menjalankan desktop

**Gunakan profil dan arsip uji terpisah.** Database dan arsip disimpan terpisah. Periksa gate keselamatan data pada DoD §3.4 sebelum upgrade. Jangan masukkan data produksi, dokumen atau kredensial ke Git.

```sh
npm run tauri -- dev
```

Pada instalasi baru, buat admin pertama, pilih lokasi penyimpanan, lalu login (`src/App.tsx:26–70`). Session berada di memori. Login ulang setelah aplikasi ditutup (DoD #13).

`npm run dev` hanya menjalankan Vite. `npm run build` membangun frontend. `npm run tauri -- build` meminta build desktop sesuai konfigurasi (`package.json:6–12`, `src-tauri/tauri.conf.json`). Kelulusan test frontend belum membuktikan kesiapan installer Windows offline.

## Acuan

- Pengguna dapat mulai dari [panduan harian](docs/USER_GUIDE.md), [impor dan ekspor](docs/IMPORT_EXPORT.md) serta [backup dan restore](docs/BACKUP_RESTORE.md).
- Periksa [status instalasi Windows](docs/INSTALASI_WINDOWS.md) dan [kriteria rilis](docs/RILIS.md) sebelum distribusi.
- Kontributor dapat mengikuti [alur kontribusi](CONTRIBUTING.md), [setup pengembangan](docs/DEVELOPMENT.md), [arsitektur](docs/ARCHITECTURE.md) dan [pengujian](docs/TESTING.md).

- [ROADMAP](ROADMAP.md) untuk fase aktif, baseline dan kuota.
- [CLAUDE](CLAUDE.md) untuk aturan perubahan dan pengalaman teknis.
- [CHANGELOG](CHANGELOG.md) untuk riwayat fitur dan perbaikan.
- [Definition of Done](DEFINITION_OF_DONE.md) untuk gate, utang dan keputusan.
- [Indeks dokumentasi](docs/README.md) untuk panduan pengguna, acuan teknis dan keputusan proyek yang dilacak Git.
