# Strategi pengujian

Tanggal 22 Desember 2026 · Commit acuan `079f508` · Pemilik pengembang
Sumber bukti — `package.json`, `src/test/`, `src/modules/` dan `src-tauri/src/`.

## Piramida dan perintah

Dari root setelah `npm ci`, jalankan `npm run typecheck`, `npm run lint`, `npm test` serta `git diff --check`. Pastikan Vitest benar-benar menemukan test. Untuk diagnosis gunakan `npm test -- <path>` dengan path berikut.

| Lapisan | Contoh path | Yang dibuktikan |
|---|---|---|
| Unit murni | `src/lib/filesystem.test.ts` | Kasus batas fungsi path tanpa arsip pengguna |
| Service dengan mock | `src/modules/auth/service.test.ts` | Interaksi dependensi dan hasil service |
| Integrasi | `src/modules/imports/service.integration.test.ts` | Kontrak SQL dan perubahan data uji |
| Komponen | `src/modules/auth/pages/LoginPage.test.tsx` | Interaksi DOM dengan Testing Library dalam jsdom |

`createTestDb` memasang foreign key dan migrasi asli pada SQLite dalam memori via sql.js. Ganti `getDb` dengan adapter baru per kasus dan pulihkan mock. Satu koneksi tidak merepresentasikan pool plugin Tauri. Uji filesystem, dialog native dan restart secara terpisah.

Dengan toolchain Rust dan dependensi native tersedia, jalankan `cargo test` dari `src-tauri` untuk test di `lib.rs` dan `backup.rs`. Catat kendala lingkungan terpisah. Lanjutkan dengan [akseptansi](ACCEPTANCE_TEST.md) di perangkat uji.

## Konvensi dan template bukti

Letakkan `*.test.ts` atau `*.test.tsx` dekat unit. Gunakan data sintetis deterministik, uji normal, gagal dan penolakan izin. Periksa efek data dan audit, termasuk ketiadaan perubahan setelah penolakan.

> Checkpoint / commit / lingkungan — …
>
> Perintah / exit code / jumlah file / lulus / gagal / dilewati — …
>
> Manual normal dan gagal / aktual dibanding harapan — …
>
> Keterbatasan / utang / status — …

## Riwayat dokumen

- 22 Desember 2026 — Petakan jenis test, batas adapter dan format bukti.
