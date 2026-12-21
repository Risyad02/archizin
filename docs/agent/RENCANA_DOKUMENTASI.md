# Rencana dokumentasi ArchIzin

Rencana kerja untuk agent. Dikerjakan satu PR per kelompok, berurutan. Dokumen Markdown di `docs/` termasuk Tingkat A (lihat CONTRIBUTING.md),
merge hanya bila gate lokal dan CI hijau. Perubahan di luar Markdown, termasuk template issue GitHub, adalah Tingkat B.

## Aturan isi dokumen
- Setiap dokumen di `docs/` diawali: tanggal, commit acuan, pemilik (peran), sumber bukti, dan bagian "Riwayat dokumen" di akhir.
- Tanpa label audit (FAKTA, INFERENSI, TIDAK DIKETAHUI). Hal yang belum terverifikasi: "Belum diverifikasi: ...". Keputusan menunggu pemilik: "Perlu konfirmasi pemilik: ...".
- Sumber yang sah, berurutan: kode, lalu CLAUDE.md/ROADMAP.md/DEFINITION_OF_DONE.md/CHANGELOG.md, lalu riwayat Git. Jangan mengarang metrik, persona, kebijakan, atau langkah instalasi.
- Satu informasi, satu dokumen pemilik; dokumen lain menautkan. Semua tautan relatif harus valid.
- Dokumen yang sudah ada dan dimiliki pemilik (ARCHITECTURE, DATABASE, SECURITY, DECISIONS, BACKUP_RESTORE, USER_GUIDE) direkonsiliasi dengan kode: pertahankan yang benar,
  perbaiki yang salah, catat di "Riwayat dokumen". Jangan menulis ulang dari nol.
- Repo PUBLIK: jangan menulis penunjuk file:baris atau uraian yang memudahkan eksploitasi kelemahan yang masih terbuka. Rujuk ke DEFINITION_OF_DONE.md §5 secara umum.
- Semua "Perlu konfirmasi pemilik" dikumpulkan di docs/README.md, bagian "Pertanyaan terbuka".

## PR-C1 docs/produk
- docs/PRD.md: masalah dan latar belakang; tujuan dan non-tujuan; pengguna dan peran (ADMIN/OPERATOR/VIEWER dari src/lib/permissions.ts); cakupan fitur MVP per modul beserta
  status implementasi (turunkan dari DoD §3.1-3.7 dan src/modules/); kebutuhan fungsional dan non-fungsional yang dapat dibuktikan (offline, Windows 10 64-bit, RAM 4 GB,
  target performa #25); user story utama dengan kriteria penerimaan yang merujuk DoD §3; asumsi; risiko ringkas; pertanyaan terbuka. Metrik keberhasilan tanpa dasar = "Perlu konfirmasi pemilik".
- docs/BATASAN.md: batasan platform (Windows), single device, offline, tanpa microservices/K8s/broker/DB terdistribusi, session in-memory, tanpa transaksi lintas panggilan plugin SQL,
  jenis tautan dokumen yang belum didukung, fitur ditunda (#16, #18, arsip rekap manual, LAN/multi-user/API), keputusan terkunci beserta kapan boleh ditinjau ulang.
- docs/GLOSARIUM.md: istilah perizinan dan istilah teknis proyek (EAV, soft delete, checkpoint, Q-UI/Q-TEST/Q-DEBT, dll.). Istilah perizinan yang tidak terbukti dari kode = "Perlu konfirmasi pemilik".

## PR-C2 docs/teknis-arsitektur
- docs/ARCHITECTURE.md (rekonsiliasi): layering UI, service, repository, DB; aliran startup, tambah izin, rekap, restore; daftar command Rust; alasan pola.
- docs/MODULES.md (baru): satu bagian per modul di src/modules/: tujuan, fungsi service publik, tabel yang disentuh, izin yang dipakai, file test, utang terkait.
- docs/DATABASE.md (rekonsiliasi): tabel, relasi (diagram Mermaid), migrasi 0001-0006 dan cara menambah migrasi, soft delete, EAV, indeks.
- docs/UI_UX.md (baru, dari src/index.css dan CLAUDE.md): design system, class komponen, empat keadaan halaman, responsif, pola dialog.

## PR-C3 docs/keamanan-dan-testing
- docs/SECURITY.md (rekonsiliasi): matriks role dan aksi, penegakan di service, validasi path, hashing, audit log vs system log, penanganan data pribadi pemohon, cara melapor.
- docs/TESTING.md (baru): piramida test, adapter sql.js dan batasnya, cara menjalankan unit/integrasi/komponen/Rust, konvensi, template bukti selesai.
- docs/ACCEPTANCE_TEST.md (baru): kerangka skenario akseptansi Windows bersih (langkah, hasil, lulus/gagal, semua role) dari DoD §3.1-3.9. Eksekusi nanti di Fase 13.

## PR-C4 docs/operasi-dan-pengguna
- docs/DEVELOPMENT.md (baru): prasyarat (Node, Rust, WebView2), setup Windows dan WSL, perintah, struktur folder, troubleshooting.
- docs/BACKUP_RESTORE.md (perluas): jenis backup, backup, restore, upgrade, pemulihan. Yang belum terbukti = "Belum diverifikasi".
- docs/USER_GUIDE.md (perluas): alur harian per role (izin, dokumen, pencarian, rekap, import/export) dan pemecahan masalah.
- docs/INSTALASI_WINDOWS.md (baru): kerangka instalasi, setup awal, lokasi data/log/arsip, uninstall. Dasar: TUTORIAL-WINDOWS.md di branch origin/codex/windows-start-guide, hanya bagian yang masih akurat. Final setelah installer ada.
- docs/IMPORT_EXPORT.md (baru): kolom file impor, aturan validasi, contoh template, perilaku batal impor, format ekspor.
- docs/RILIS.md (baru): versi, tag, isi rilis, gate DoD §3.9, daftar periksa installer.

## PR-C5 docs/alat-bantu-agent
- docs/agent/ONBOARDING_PROMPT.md: prompt audit dan onboarding agent baru (baca-saja, bukti wajib, laporan terstruktur).
- docs/agent/CHECKPOINT_WORKFLOW.md: pola satu checkpoint kecil (baca kode, reproduksi, implementasi, gate, bukti selesai, berhenti).
- docs/templates/: template ADR, bukti selesai, checkpoint.
- Template issue GitHub (.github/ISSUE_TEMPLATE/: bug, fitur, utang teknis) dibuat sebagai PR terpisah Tingkat B.

## PR-C6 docs/rujukan
- Perbarui README.md (bagian Acuan), CLAUDE.md §1 (dokumen wajib baca), AGENTS.md, dan docs/README.md. Tambahkan gate "dokumentasi sinkron" ke DoD: perubahan skema memperbarui DATABASE.md;
  perubahan izin atau role memperbarui SECURITY.md dan PRD.md; perubahan modul atau service memperbarui MODULES.md; keputusan baru memperbarui DECISIONS.md.
