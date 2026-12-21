> Arsip historis. Dokumen ini bukan sumber kebenaran dan dapat sudah usang. Keputusan terkini ada di docs/DECISIONS.md dan kode.
# 05. Implementation Plan — ArchIzin

Status: DRAFT — menunggu persetujuan
Mengikuti roadmap poin 32 di brief, dengan prioritas P0/P1/P2/P3.

## Fase & Prioritas

| Fase | Isi | Prioritas |
|---|---|---|
| 0 | Discovery & architecture (dokumen ini) | P0 |
| 1 | Foundation: scaffold Tauri+React, konfigurasi DB, migration runner, struktur folder proyek, CI lint/test dasar | P0 |
| 2 | Authentication: users/roles/permissions, login, session, password hashing (argon2) | P0 |
| 3 | Permit Types & Custom Fields: CRUD jenis izin + definisi field dinamis | P0 |
| 4 | Permit Records: CRUD data izin (field inti + field dinamis), status otomatis via status_rules | P0 |
| 5 | Filesystem: folder templates, pembuatan folder, document_links + "Lihat Dokumen" (opener), validasi link (local/network/http opsional) | P0 |
| 6 | Search/Filter/Sort: pencarian lintas field inti + custom field, pagination, virtualized table | P0 |
| 7 | Dashboard: kartu ringkasan + grafik ringan | P1 |
| 8 | Recapitulation: rekap bulanan/triwulanan/semester/tahunan + filter | P1 |
| 9 | Import/Export: wizard import Excel/CSV, export Excel/CSV/PDF mengikuti filter | P1 |
| 10 | Audit Log: pencatatan CREATE/UPDATE/DELETE/IMPORT/EXPORT/LOGIN/LOGOUT/BACKUP/RESTORE | P0 (paralel dgn fase 2–9, bukan fase terpisah murni) |
| 11 | Backup/Restore: 3 tipe backup, restore dgn auto-backup & validasi | P0 |
| 12 | Testing: unit + integration per modul, acceptance test MVP | P0 (berjalan sepanjang fase, bukan hanya di akhir) |
| 13 | Packaging: installer Windows (MSI/NSIS via Tauri bundler), dokumentasi instalasi | P1 |

Catatan: Audit log & testing sebenarnya **lintas-fase**, bukan fase tunggal di akhir — dicatat sebagai fase terpisah di tabel hanya mengikuti struktur brief, tapi implementasinya menyatu dengan tiap modul sejak Fase 2.

## Urutan Kerja per Fase (pola berulang)

Setiap fase mengikuti siklus yang sama, sesuai poin 47 & 52 di brief:
1. Pahami modul terkait & dependency
2. Buat/ubah migration jika perlu
3. Implementasi repository → service → UI
4. Tulis test (unit minimal, integration untuk alur kritikal)
5. Jalankan test + lint + typecheck
6. Update dokumentasi relevan (DATABASE.md/ARCHITECTURE.md/ERD.md sesuai perubahan)
7. Update CHANGELOG.md
8. Laporkan ke Anda: apa yang dibuat, file dibuat/diubah, alasan, hasil test, risiko, keputusan arsitektur (jika ada ADR baru), langkah berikutnya

## Definition of Done per Fase

- Semua acceptance criteria terkait fase tsb dari brief poin 49 tercentang
- Test berjalan hijau
- Tidak ada TODO/placeholder yang berpura-pura berfungsi
- Dokumentasi terkait sudah diperbarui, bukan menyusul di akhir

## Yang Ditunda ke P2/P3 (bukan MVP)

- Validasi HTTP/Google Drive/SharePoint otomatis (opsional, butuh konfigurasi eksplisit user — P2)
- Sinkronisasi LAN/multi-user/API (P3, arsitektur sudah disiapkan tapi tidak diimplementasikan sekarang)
- Widget dashboard yang bisa dikustomisasi penuh (P2)

## Struktur Dokumentasi yang Akan Dibuat Paralel

Sesuai poin 30: `/docs/SRS.md`, `ARCHITECTURE.md`, `DATABASE.md`, `ERD.md`, `UI_UX.md`, `SECURITY.md`, `BACKUP_RESTORE.md`, `DEPLOYMENT.md`, `DEVELOPMENT.md`, `TESTING.md`, `USER_GUIDE.md`, `ADMIN_GUIDE.md`, `TROUBLESHOOTING.md`, `ROADMAP.md`, `CHANGELOG.md`, `DECISIONS.md`, `REQUIREMENTS.md`, plus `CLAUDE.md` di root proyek — dibuat saat Fase 1 (Foundation) dimulai, bukan sekarang, karena isinya bergantung pada struktur kode final yang baru terbentuk setelah proposal ini disetujui.

## Menunggu Persetujuan Anda Sebelum Fase 1

Poin yang perlu dikonfirmasi:
1. Setuju dengan Tauri v2 + React + TS + SQLite (atau ingin coba fallback Electron)?
2. Setuju dengan model dynamic field EAV-typed di 03_DATABASE_PROPOSAL.md?
3. Ada jenis izin/custom field tambahan di luar contoh (PBG, Izin Penelitian, PAUD, SD, PKKPR) yang perlu masuk seed data awal?
4. Target OS: Windows saja, atau perlu cross-platform (Linux/macOS) sejak awal?
