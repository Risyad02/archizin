# Keamanan Aplikasi — ArchIzin

Tanggal 22 Desember 2026 · Commit acuan `079f508` · Pemilik pengembang
Sumber bukti — `src/lib/permissions.ts`, `src/lib/filesystem.ts`, `src/lib/logger.ts`, `src-tauri/` dan DoD §3.3.

## Matriks izin

| Aksi pada PERMISSION_MATRIX | ADMIN | OPERATOR | VIEWER |
|---|---|---|---|
| `record:read`, `record:export`, `document:open` | Ya | Ya | Ya |
| `record:create`, `record:update`, `record:delete` | Ya | Ya | Tidak |
| `document:add`, `document:remove`, `document:validate` | Ya | Ya | Tidak |
| `permit_type:manage`, `custom_field:manage` | Ya | Ya | Tidak |
| `import:run`, `audit:view` | Ya | Ya | Tidak |
| `user:manage`, `backup:manage` | Ya | Tidak | Tidak |

`can` menyaring menu dan akses [rute](UI_UX.md). Service wajib memeriksa mutasi berizin dengan `assertCan` sebelum efek samping. Lihat [cakupan per modul](MODULES.md). Matriks menyatakan kewenangan, tanpa menjamin tersedianya UI. Khusus pengelolaan akun, lihat [ADR-008](DECISIONS.md). Uji penolakan langsung di service.

## Kontrol aplikasi

- **CSP.** `tauri.conf.json` membatasi `script-src` ke `'self'`. `connect-src` mengizinkan asal sendiri dan IPC Tauri. Capability jendela utama mengatur akses plugin.
- **Autentikasi.** Rust menggunakan Argon2 dengan salt acak dari `OsRng` dan verifikasi hash saat login. Sesi di memori berakhir ketika aplikasi ditutup.
- **Filesystem dan IPC.** Bedakan pemeriksaan root `assertPathWithinRoot`, pemberian scope dan validasi bentuk path di Rust melalui `validate_local_path`. Uji batas root dan jalur relatif arsip pada data sintetis. Periksa setiap command secara terpisah.
- **SQL dan ekspor.** Ikat parameter masukan. `sanitizeSpreadsheetCell` menangani risiko formula pada teks CSV dan Excel. Tetap periksa keluaran sebelum membagikan hasil.

## Privasi, log dan pelaporan

`audit_logs` menelusuri tindakan pengguna. `archizin.log` membantu diagnosis teknis. `sanitizeLogMessage` menyamarkan pola sensitif. Jangan mencatat password, token atau hash. Periksa hasil penyamaran sebelum berbagi. Perlakukan nama pemohon, identitas, path, lampiran, ekspor dan backup sebagai data pribadi. Gunakan data sintetis untuk reproduksi.

Laporkan dugaan masalah langsung kepada pemilik lewat jalur privat dengan versi, dampak dan bukti tersamarkan. Hindari data asli atau petunjuk eksploitasi di forum publik. Lihat [DoD §5](../DEFINITION_OF_DONE.md) untuk verifikasi tersisa.

## Riwayat dokumen

- 22 Desember 2026 — Perjelas CSP, pertahankan kontrol Rust dan ekspor serta ganti klaim universal dengan matriks dan kriteria pengujian.
