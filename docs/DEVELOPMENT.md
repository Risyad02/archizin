# Lingkungan pengembangan

Tanggal 22 Desember 2026 · Commit acuan `4939f3d` · Pemilik pengembang
Sumber bukti — `package.json`, `.github/workflows/ci.yml`, `src-tauri/tauri.conf.json` dan panduan cabang Windows bagian persiapan.

## Persiapan

Gunakan Node.js 22 seperti CI dan npm. Dari root jalankan `node -v`, `npm -v`, lalu `npm ci` sesuai lockfile dan [gate pengujian](TESTING.md). Persiapan dependensi dapat memerlukan jaringan.

- **Windows native** — untuk desktop pengembangan siapkan Rust MSVC, C++ Build Tools dan WebView2. Periksa `rustc -V` dan `cargo -V`. Hanya pada profil uji tanpa data pengguna, `npm run tauri -- dev` menjalankan Vite dan desktop. Startup dapat memigrasi database.
- **WSL** — gunakan checkout dan dependensi Linux untuk gate npm dari root. Jalankan pemeriksaan desktop target di Windows terpisah. Belum diverifikasi: aplikasi desktop di WSL.

## Orientasi dan diagnosis

`src/App.tsx` mengatur boot dan navigasi, `src/modules` memuat fitur, `src/lib` utilitas, `src/database` migrasi, `src/test` adapter dan `src-tauri` integrasi native. Ikuti [arsitektur](ARCHITECTURE.md).

Jika hanya browser yang terbuka, periksa perintah. `npm run dev` hanya menjalankan Vite. Bila kompilasi native gagal, simpan galat pertama dan versi alat. `npm run build` memeriksa TS serta membangun frontend saja. Lihat [rilis](RILIS.md) untuk bukti terpisah.

## Riwayat dokumen

- 22 Desember 2026 — Pisahkan gate Linux dari pengujian Windows.
