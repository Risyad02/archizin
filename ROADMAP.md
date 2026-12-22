# ROADMAP — ArchIzin

Sumber: `05_IMPLEMENTATION_PLAN.md`. Dokumen ini yang dijaga up-to-date (centang checklist) seiring progres; `05_IMPLEMENTATION_PLAN.md` tetap sebagai arsip proposal awal.

Fase 0–11 tercatat selesai untuk cakupan MVP. Akseptansi Fase 12 tetap terbuka. Pra-13.0 diterima pemilik. Lihat DoD §5–6 untuk risiko dan keputusan sebelum Fase 13.

Kriteria "selesai" untuk setiap checkpoint, fase, dan rilis MVP ada di `DEFINITION_OF_DONE.md`. Sebuah item hanya boleh dicentang bila kriteria di sana terpenuhi.

## PHASE 0 — Discovery & Architecture ✅ Selesai
- [x] Technology evaluation
- [x] Architecture proposal
- [x] Database proposal
- [x] UI/UX proposal
- [x] Implementation plan
- [x] Persetujuan stack (Tauri v2 + React + TS + SQLite) dari user

## PHASE 1 — Foundation ✅ Selesai
- [x] Scaffold project Tauri + React + TypeScript
- [x] Setup Tailwind CSS (v4, via plugin Vite — bukan `init -p`, sudah tidak ada di v4)
- [x] Pasang plugin: sql, dialog, fs, opener (Rust + JS package dua-duanya, lihat catatan di CHANGELOG)
- [x] Struktur folder modul (`src/modules/`, `src/database/`, dst.)
- [x] Migration runner custom (TypeScript, berbasis `PRAGMA user_version`)
- [x] Migration awal (`0001_init.sql`): skema baseline 21 tabel (roles, users, permit_types, custom_field_*, permit_records, document_links, permit_status, status_rules, folder_templates, audit_logs, imports, import_errors, exports, app_settings, storage_settings, backup_records, sessions), idempotent (`IF NOT EXISTS`)
- [x] Seed data awal: roles (ADMIN/OPERATOR/VIEWER), permit_status
- [x] Setup lint (ESLint flat config) + typecheck (tsc) + test runner (Vitest, `--passWithNoTests`)
- [x] Verifikasi: app jalan, database file ter-generate, migration ter-apply, tanpa error
- [x] Git repo + commit awal (`docs/` sengaja di-gitignore, lihat CLAUDE.md §13)

> Catatan historis Fase 1. Dokumentasi yang disetujui kini [dilacak Git](docs/DECISIONS.md) sesuai ADR-006.

## PHASE 2 — Authentication P0 ✅ Selesai
- [x] Tabel & seed user admin pertama (argon2 hash, dibuat lewat alur "Setup Admin Pertama" di UI — bukan seed hardcode)
- [x] Login/logout dengan session in-memory di Zustand (DoD #13).
- [x] Role & permission check berbasis role langsung (ADMIN/OPERATOR/VIEWER) — tabel `permissions` granular ditunda, lihat ADR terkait

## PHASE 3 — Permit Types & Custom Fields P0 ✅ Selesai
- [x] CRUD jenis izin
- [x] CRUD custom field definition (+ options utk select/multiselect)
- [x] Routing & layout sidebar dibangun (HashRouter, ProtectedRoute/AdminRoute, AppLayout) — fondasi untuk semua halaman berikutnya
- [x] Data-fetching pakai TanStack Query (`useQuery`/`invalidateQueries`), bukan `useEffect`+`useState` manual
- [x] Design system (`src/index.css`, palet kertas/tinta/teal + IBM Plex) ditetapkan
- Pengelolaan opsi dropdown dilengkapi pada 6.5 (DoD #9).

## PHASE 4 — Permit Records P0 ✅ Selesai
- [x] CRUD data izin (field inti + dinamis via `custom_field_values`)
- [x] Modul baru `permit-status` (tidak direncanakan eksplisit di proposal awal, ternyata dibutuhkan untuk dropdown status di form — dibangun dengan pola layering yang sama: types/repository/service)
- [x] 3 halaman: `PermitRecordsPage` (list+filter+hapus), `PermitRecordFormPage` (create+edit), `PermitRecordDetailPage`
- [x] Audit log terpasang untuk create/update/delete permit record (helper generik `src/lib/audit.ts`)
- [x] Lint/typecheck/unit test bersih (18 test, 4 file) + uji manual end-to-end lolos
- [x] Indikator otomatis berdasarkan `status_rules` H-90/60/30/14/7 selesai pada 6.7 (`permit-status/expiry.ts`). Cakupan ini adalah tampilan indikator.
- Opsi field dinamis dilengkapi pada 6.5. Verifikasi konsistensi penyimpanan masih terbuka (DoD #12).

## PHASE 5 — Filesystem P0 ✅ Selesai
- [x] Wizard "Setup Lokasi Penyimpanan" (sekali saat first-run, bukan bebas diganti lewat Pengaturan) + modul `storage-settings`; migration `0002` seed folder template default `{kode_jenis_izin}/{tahun}/{nomor_izin}_{nama_pemohon}`; boot flow `needs-admin` → `needs-storage` → `ready` (via `useQuery`)
- [x] `src/lib/filesystem.ts`: `sanitizeForFolderName`, `resolveFolderPattern`, `copyFileWithDedup` (auto-rename `nama (2).ext`, tidak pernah overwrite), `checkFolderSync`, `renameFolder` + 17 unit test
- [x] Folder fisik dibuat otomatis saat data izin dibuat (non-blocking: gagal buat folder tidak menggagalkan simpan data) dan `lokasi_folder` terisi; saat nomor izin/nama pemohon/tanggal terbit diedit, muncul dialog konfirmasi sebelum folder di-rename (`folderSync.ts`)
- [x] `document_links`: daftar, tambah dokumen (pilih file → auto-copy ke folder izin), buka file, buka folder, hapus tautan (file fisik TIDAK ikut terhapus — keputusan sadar)
- [x] 3 command Rust custom (`grant_storage_scope`, `grant_file_scope`, `open_in_default_app`) karena scope plugin `fs`/`opener` bersifat statis — lihat `CLAUDE.md` §3 dan §13
- [x] Penyeragaman UI + responsif untuk semua halaman (design system diperluas: `btn-secondary`, `btn-danger`, `btn-sm`, `field-label`, `section-title`, `item-row`; sidebar jadi bar atas di layar sempit; tabel jadi kartu di layar sempit); font IBM Plex di-bundle lokal via `@fontsource` (aplikasi offline)
- [x] Lint/typecheck/unit test bersih (35 test, 5 file) + uji manual end-to-end lolos
- [x] 6.6 Validasi status tautan dokumen (lihat Fase 6).
- [x] 6.6 Pembuatan folder manual untuk data tanpa lokasi (`permit-records/service.ts:239–254`).
- [ ] Fitur "Pindah Lokasi Penyimpanan" (pindah folder fisik + update semua path di DB) — **di luar scope Fase 5** sesuai keputusan desain
- Riwayat utang filesystem dan audit ada di DoD §5 #2–5, #8–11 dan #15.

## PHASE 6 — Search/Filter/Sort P0 ✅ Selesai
- [x] Pelunasan utang P0: `src/lib/permissions.ts` (matriks role, `assertCan`, `PermissionRoute`) dipasang di semua service mutasi (`permit-types`, `custom-fields`, `permit-records`, `documents`) lewat parameter `actor: AuthUser` (ganti `currentUserId` mentah); audit log (`logAudit`) retrofit ke `auth` (login/logout/setup admin), jenis izin, custom field, dokumen, dan rename folder, plus halaman baru **Log Aktivitas** (`audit-log/`, dijaga `audit:view`); `assertPathWithinRoot` (murni, ketat terhadap `storage_root` khusus `link_type: "local"`) dipasang di `openDocumentFile`/`openRecordFolder` baru — sekaligus memindahkan pemanggilan `open_in_default_app` dari UI ke service (perbaikan layering)
- [x] Tombol "Buat Folder Sekarang" untuk data izin dengan `lokasi_folder` NULL (`createFolderNow` — melempar pesan error spesifik, beda dari `ensurePermitFolder` yang tetap non-blocking untuk jalur otomatis)
- [x] Validasi status `document_links`: tombol "Cek Status Dokumen" (`pathExists`, `validateDocumentStatus`/`validateAllDocumentsForRecord`), status "File tidak ditemukan" tampil merah
- [x] Indikator masa berlaku dari `status_rules`: migration `0004` seed H-90/60/30/14/7; `permit-status/expiry.ts` (`computeExpiryBadge`, murni) — **keputusan sadar: murni indikator visual, TIDAK menulis `status_id`**, supaya kesalahan ambang batas tidak pernah merusak data tersimpan
- [x] Pencarian/filter/sort/pagination field inti: `searchQuery.ts` (`buildPermitRecordWhere`/`buildOrderBy`, murni) — pencarian 5 kolom (nomor izin, nama pemohon, nama usaha, jenis izin, keterangan) dengan debounce 300ms, filter (jenis izin/status/tahun/rentang tanggal berakhir) di balik tombol, sort dengan arah default berbeda per kolom, page size 10–100 (default 25) bisa dipilih user, navigasi halaman bernomor dengan ellipsis
- [x] Perluasan pencarian ke custom field `is_searchable` (checkbox "Bisa dicari" saat menambah field baru — **belum ada fitur edit field untuk field lama**, keputusan scope sadar); sekalian diperbaiki 2 bug tampilan field dinamis yang ditemukan di sela-sela: label field opsional menampilkan "0" (`is_required` bertipe `number` bukan `boolean`), dan nilai `select`/`multiselect` tampil JSON/value mentah di halaman detail bukan label
- [x] Evaluasi virtualisasi tabel (6.11): **disimpulkan tidak diperlukan** — paginasi sudah membatasi render maksimal `pageSize` baris via SQL `LIMIT`/`OFFSET`, bukan filter sisi client. `@tanstack/react-table` tetap ter-install tapi belum dipakai, keputusan hapus/pertahankan menunggu user
- [x] Lint/typecheck/unit test bersih (138 test, 13 file, naik dari 35 di akhir Fase 5) + uji manual end-to-end lolos tiap checkpoint
- Lihat DoD §5 #18–19 untuk edit definisi dan penghapusan TanStack Table.

## PHASE 7 — Dashboard P1 ✅ Selesai
- [x] 7.1 Fungsi murni statistik (`dashboard/stats.ts`: `bucketExpiry`, `buildMonthlySeries`) + test
- [x] 7.2 Query agregasi + `getDashboardSummary` (types/repository/service); SQL diverifikasi dengan data uji
- [x] 7.3 `DashboardPage` menggantikan placeholder: empat angka utama (Total, Aktif, Segera Berakhir, Kedaluwarsa), blok "Perlu Dilengkapi", empat keadaan halaman (memuat/kosong/error/berhasil)
- [x] 7.3b Pengecualian status Dicabut/Tidak Aktif dari hitungan dan indikator masa berlaku — **keputusan user**; satu daftar kode status (`STATUS_CODES_EXCLUDED_FROM_EXPIRY` di `permit-status/expiry.ts`) dipakai dashboard dan daftar izin, jadi keduanya tidak bisa berbeda pendapat. Draft tetap dipantau
- [x] 7.4 Daftar "Segera Berakhir" dan "Kedaluwarsa" (maks 8 baris, klik ke detail); rentang tanggal dihitung di JS (tanggal lokal), bukan `date('now')` SQLite yang memakai UTC
- [x] 7.5 Grafik buatan sendiri tanpa library (aplikasi offline, bundle kecil, tampilan mengikuti design system): tren 12 bulan (SVG, geometri murni di `chartGeometry.ts`) dan sebaran per status/jenis izin (batang CSS)
- [x] 7.6 Panel **Kesehatan Arsip** (dokumen file tidak ditemukan, izin tanpa folder, izin tanpa dokumen, dokumen belum dicek) + **Aktivitas Terbaru** (`getRecentActivity`, dijaga `audit:view` di service; UI hanya menyembunyikan panel)
- [x] 7.7a Q-TEST: `lib/dateHelpers.ts` (modul lama tanpa test) kini bertest (`dateHelpers.test.ts`)
- [x] 7.7 Penutupan: ROADMAP/CHANGELOG/CLAUDE.md/DEFINITION_OF_DONE.md diperbarui, `@tanstack/react-table` dihapus dari dependensi (keputusan user), data uji dashboard dibersihkan
- [x] 7.8 `PermitRecordsPage` membaca filter awal dari URL supaya kartu/daftar dashboard bisa mengarah ke daftar terfilter — digeser ke Fase 8 (rekap butuh mekanisme yang sama) dan **selesai di Fase 8 (8.1 dan 8.5)**; utang #21 lunas
- Riwayat utang dashboard dan performa ada di DoD §5 #20–24.

## PHASE 8 — Recapitulation P1 ✅ Selesai
- [x] 8.1 Daftar izin membaca filter dari URL (`listFilters.ts`: `parseListFilters`, `buildListUrl`, `countActiveFilters`; pola key-remount di `PermitRecordsPage`); parameter tidak sah diabaikan — utang #21 lunas
- [x] 8.2 Fungsi murni rekap: `periods.ts` (bulanan/triwulanan/semester/tahunan, dasar tanggal terbit/berakhir) dan `crossTab.ts` (tabel silang periode × kelompok) + test
- [x] 8.3 Query, repository, dan service rekap (`rekapQuery.ts`, `listRekapRows`, `getRekap`); SQL dibuat sebagai fungsi murni supaya bisa dites
- [x] 8.4 Halaman **Rekapitulasi** (menu, rute `/rekap`): pemilih tahun, tab periode, dasar tanggal, pengelompokan (jenis izin / status / total), empat keadaan halaman
- [x] 8.5 Angka rekap menjadi tautan ke daftar izin yang sudah terfilter; filter daftar bertambah: rentang tanggal terbit, "Tanpa status", "Kelengkapan Tanggal" (tanpa tanggal terbit/berakhir). Angka sel rekap = jumlah di daftar (diverifikasi pada 506 sel)
- [x] 8.6 Baseline performa dengan 20.020 izin dan 12.857 dokumen (utang #24 lunas): ditemukan query Kesehatan Arsip ±18,6 detik karena `document_links.permit_record_id` tanpa indeks; migration `0005` dan `0006` (lihat CHANGELOG), hasil ±110 ms. Tabel baseline ada di `DEFINITION_OF_DONE.md` §7
- [x] 8.6b Q-TEST: modul lama `audit-log` (service roles dan repository) dan runner migration (`database/migrate.ts`) kini bertest
- [x] 8.7 Penutupan: ROADMAP/CHANGELOG/CLAUDE.md/DEFINITION_OF_DONE.md diperbarui
- Lihat DoD #20 untuk integrasi rekap dan #25 untuk pengukuran pada perangkat minimum.

### Kandidat setelah Fase 8 (belum dijadwalkan, belum disetujui sebagai fase)
Permintaan user (2026-10-12): menu Rekap juga menampung file rekap manual (Excel/PDF/lainnya). Ide yang dicatat:
- **Arsip Rekap Manual**: unggah dan simpan file rekap buatan manual, dengan judul, periode, dan catatan; dibuka dari menu Rekap
- **Ekspor rekap ke Excel/PDF** (beririsan dengan Fase 9)
- **Pembanding rekap manual dan rekap sistem** untuk periode yang sama
Perlu keputusan: letak penyimpanan (folder arsip yang sama atau terpisah), skema tabel baru lewat migration, dan pencatatan audit.

## PHASE 9 — Import/Export P1 ✅ Selesai
- [x] 9.1 Infrastruktur integration test `sql.js` (`src/test/sqlClient.ts`, `testDb.ts`) + integration test `permit-records`, `dashboard`, `rekap`
- [x] 9.3a–9.3b Backend batch `imports` (`repository.ts`, `service.ts`, `import_errors`, `undoImport` + 31 integration test)
- [x] Parser & validator Excel/CSV (`exceljs` / `papaparse`) + UI Wizard Import + riwayat batch (`ImportPage.tsx`, `ImportHistoryPanel.tsx`)
- [x] Export Excel/CSV/PDF (`src/modules/exports/`, generate file `.pdf` offline ke disk, catat di `exports`, proteksi formula injection) mengikuti filter aktif

## PHASE 10 — Audit Log P0 (paralel sejak Fase 2) ✅ Tercapai untuk cakupan MVP
- [x] Pencatatan aksi penting: `permit_records` (Fase 4); `auth`, `permit-types`, `custom-fields`, `documents`, rename folder (Fase 6); `imports` & `exports` (Fase 9); `backup_records` (Fase 11)
- [x] Halaman **Log Aktivitas** untuk melihatnya (dijaga `audit:view`), dilengkapi tombol **Buka Folder Log Sistem** (`archizin.log`)

## PHASE 11 — Backup/Restore P0 ✅ Selesai
- [x] 3 tipe backup (`db_only`, `db_config`, `full`), checksum SHA-256, `manifest.json`, dan pencatatan di `backup_records`
- [x] Restore dengan validasi ZIP + header SQLite, auto-backup sebelum menimpa, dan penutupan pool SQLite (`closeDb()`) agar aman di Windows (`os error 5` fix)

## PHASE 12 — Testing P0 (berjalan sepanjang fase) 🔄 Siap Uji Akseptansi
- [ ] Acceptance test MVP lengkap (Fase 13 di Windows bersih offline)
- [x] Test unit, integrasi SQLite (`sql.js`) dan komponen React tersedia serta lulus pada baseline Pra-13.0.
- [ ] Verifikasi ulang `cargo test` di lingkungan dengan toolchain Rust.

## Pra-Fase 13 — Baseline dan stabilisasi

**Pra-13.0 diterima pemilik.** Baseline kode `f4fbd15` pada Node v22.22.1 dan npm 9.2.0. `npm ci --no-audit --fetch-retries=0` memasang 400 paket setelah kegagalan DNS awal. Git tetap bersih setelah instalasi. `npx tsc --noEmit`, `npx eslint .` dan `npx vitest run` semuanya keluar dengan kode 0. Vitest 5.0.1 meluluskan 53/53 file dan 429/429 test, tanpa skip.

Hasil enam test Rust belum diverifikasi (empat atribut `#[test]` di `src-tauri/src/lib.rs`, dua di `backup.rs`). `rustc` dan `cargo` tidak ditemukan. Aplikasi, build dan akseptansi Windows tidak dijalankan.

Urutan berikut menunggu persetujuan pemilik untuk pekerjaan lanjutan (DoD §6).

- [x] Pra-13.0 Baseline dan rekonsiliasi dokumentasi diterima pemilik (PR-A).
- [ ] Pra-13.1 Verifikasi perlindungan data saat upgrade (#5).
- [ ] Pra-13.2 Konsistensi izin dan import pada jalur normal dan gagal (#12).
- [ ] Pra-13.3 Rename folder menjaga tautan dokumen (#27).
- [ ] Pra-13.4 Verifikasi batas akses arsip (#28).
- [ ] Pra-13.5 Validasi backup, pemulihan setelah gagal dan audit restore (#26, #29, #30).

- [ ] **USULAN, menunggu persetujuan pemilik** — manajemen pengguna minimal (hanya ADMIN, dengan test dan audit log) sebelum akseptansi tiga role. Lihat DoD #34 dan ADR-008.

## PHASE 13 — Packaging P1

Rincian usulan berikut menunggu persetujuan pemilik. Gate mengikuti DoD §3.
- [ ] 13.1 Konfirmasi identitas aplikasi, format dan runtime installer.
- [ ] 13.2 Build installer Windows dan catat ukuran artefak.
- [ ] 13.3 Instalasi offline di Windows bersih termasuk WebView2.
- [ ] 13.4 Uji upgrade, restore dan uninstall dengan verifikasi data serta arsip.
- [ ] 13.5 Jalankan akseptansi MVP Fase 12 untuk semua role.
- [ ] 13.6 Ukur performa dan memori pada perangkat minimum (#25).
- [ ] 13.7 Lengkapi panduan instalasi, dokumen distribusi dan bukti penutupan.

## Kualitas Berkelanjutan (diadopsi)
Setiap fase wajib memuat kuota Q-UI, Q-TEST, dan Q-DEBT (definisi di `DEFINITION_OF_DONE.md` §2.9). Pelacakan:

| Fase | Q-UI | Q-TEST | Q-DEBT |
|---|---|---|---|
| 5 | Penyeragaman UI + responsif semua halaman (dikerjakan sebelum kuota ini ada) | — | — |
| 6 | Perbaikan tampilan field dinamis (label "0" hilang, select/multiselect tampil label asli, bukan JSON mentah) | Test mock-based pertama di codebase (`folderSync`/`documents`/`storage-settings`, Checkpoint 6.4) + `searchQuery.ts`/`pagination.ts` murni dengan test penuh | U-05, U-06, U-09, U-15, dan U-01 lanjutan (searchable) lunas; #1/#2/#3 (role, audit, path) lunas |
| 7 | Dashboard dengan grafik buatan sendiri (tanpa library, mengikuti design system), empat keadaan halaman, label sebaran dua baris tidak lagi terpotong | `lib/dateHelpers.ts` (`daysUntil`, `deriveTahunBulan`) — modul lama tanpa test — kini bertest (Checkpoint 7.7a); test ini sekaligus menemukan ketergantungan zona waktu (#22) | #19 lunas (`@tanstack/react-table` dihapus); utang baru #20–#24 tercatat |
| 8 | Halaman Rekapitulasi (tahun, tab periode, dasar tanggal, pengelompokan; angka menjadi tautan ke daftar terfilter); filter daftar izin bisa dibagikan lewat URL, plus opsi "Tanpa status" dan "Kelengkapan Tanggal" | `audit-log` (service roles 5 test, repository 4 test) dan runner migration `database/migrate.ts` (7 test) — keduanya modul lama tanpa test; test migrate menjaga agar migration kosong tidak menaikkan versi diam-diam | #21 dan #24 lunas; utang baru #25 tercatat |
| 9 | Terbuka | Terbuka | Terbuka |
| 10 | Terbuka | Terbuka | Terbuka |
| 11 | Terbuka | Terbuka | Terbuka |
| 12 | Terbuka | Terbuka | Terbuka |

Untuk Fase 9–12, “Terbuka” berarti bukti pemenuhan kuota per fase belum direkonsiliasi. Keberadaan fitur dan test saja belum membuktikan ketiga kuota DoD §2.9.

---
Update terakhir: dicatat di `CHANGELOG.md` setiap ada perubahan status fase.
