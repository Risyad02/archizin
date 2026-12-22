# Instalasi Windows

Tanggal 22 Desember 2026 · Commit acuan `4939f3d` · Pemilik penguji rilis
Sumber bukti — `origin/codex/windows-start-guide:TUTORIAL-WINDOWS.md` §2, §9, §11, konfigurasi Tauri, `src-tauri/src/lib.rs` dan ADR-008.

## Status distribusi

Belum diverifikasi: installer pada Windows bersih, pemasangan tanpa internet dan penanganan WebView2. P6 adalah keputusan awal untuk MSI dengan WebView2 offline. Pada 13.1 periksa kelayakan konfigurasi karena target bundle masih `all`. Jangan gunakan langkah pengembangan sebagai petunjuk instalasi pengguna.

## Setup dan lokasi yang perlu dicatat

Pada instalasi uji yang sudah tersedia, ikuti [setup admin dan penyimpanan](USER_GUIDE.md). Catat lokasi aktual pada profil Windows penguji.

| Data | Acuan logis |
|---|---|
| Database | `archizin.db`, pencarian Rust di `app_config_dir` dan `app_data_dir` |
| Konfigurasi penyimpanan | Tabel `storage_settings` dalam database |
| Arsip dan backup | `storage_root` dan `backup_root` sesuai konfigurasi. Cadangan otomatis dapat memakai `app_local_data_dir/auto-backups`. |
| Log teknis | `app_log_dir` berisi `archizin.log` |

## Uninstall

Belum diverifikasi: path absolut, prosedur penghapusan dan retensi data. Pada mesin uji, inventarisasi lokasi di atas sebelum dan sesudah uninstall. Rekam pemberitahuan yang muncul dan buktikan data dapat dipulihkan sebelum menerbitkan instruksi.

## Riwayat dokumen

- 22 Desember 2026 — Susun kerangka pemeriksaan instalasi dan retensi.
