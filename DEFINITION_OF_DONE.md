# DEFINITION OF DONE — ArchIzin

Dokumen ini menjawab satu pertanyaan: **kapan sesuatu boleh disebut selesai?** Berlaku untuk manusia maupun AI coding agent. Kalau satu butir belum terpenuhi, statusnya "belum selesai", bukan "selesai dengan catatan".

Tujuan akhir ArchIzin (dari brief awal): aplikasi desktop **offline-first** untuk mengelola data perizinan, arsip/dokumen fisik yang tertata dan bisa dipertanggungjawabkan, pencarian, monitoring masa berlaku, rekapitulasi, dan pelaporan bagi perangkat daerah. Single device di awal, arsitektur siap berkembang ke LAN/multi-user tanpa rewrite besar. Semua butir di bawah diturunkan dari tujuan itu, bukan dari selera.

Hubungan dengan dokumen lain: `ROADMAP.md` menyatakan **apa** yang dikerjakan per fase, dokumen ini menyatakan **seberapa matang** hasilnya sebelum dicentang. `CLAUDE.md` §9 dan §10 berisi prosedur kerja, dokumen ini berisi kriteria lulusnya.

---

## Tiga level

| Level | Unit | Kapan dicek |
|---|---|---|
| 1. Checkpoint | Satu potongan kerja kecil (satu modul, satu halaman, satu perubahan skema) | Sebelum lanjut ke checkpoint berikutnya |
| 2. Fase | Satu fase di ROADMAP | Sebelum fase dicentang ✅ dan di-push |
| 3. Rilis MVP | Seluruh aplikasi | Sebelum installer diberikan ke pengguna sungguhan |

Aturan dasar: level lebih tinggi mensyaratkan level di bawahnya sudah lulus.

---

## Level 1 — Checkpoint

Satu checkpoint dianggap selesai bila **semua** ini benar:

- [ ] Kode ditulis setelah membuka `types.ts`/`service.ts`/file asli yang dipanggil. Tidak ada nama fungsi atau field hasil tebakan.
- [ ] `npx tsc --noEmit` bersih (dijalankan dari terminal, bukan panel editor).
- [ ] `npx eslint .` bersih.
- [ ] `npx vitest run --passWithNoTests` hijau. Test yang gagal diperbaiki kodenya, tidak dihapus.
- [ ] Logika baru yang murni (validasi, transformasi, aturan bisnis) punya unit test.
- [ ] Perubahan yang menyentuh Rust atau `capabilities/*.json` diuji dengan **restart penuh** `tauri dev`.
- [ ] Diuji manual di aplikasi yang benar-benar berjalan: jalur normal **dan** minimal satu jalur gagal (input salah, file tidak ada, batal di dialog).
- [ ] Tidak ada error yang tertelan tanpa jejak. Kalau sebuah error sengaja tidak menghentikan proses (seperti pembuatan folder yang non-blocking), error itu tetap tercatat di log, bukan diam.
- [ ] Hasil manual test dilaporkan (apa yang dicoba, apa hasilnya), bukan hanya "sudah jalan".

---

## Level 2 — Fase

Selain semua butir Level 1 untuk tiap checkpoint di dalamnya:

### 2.1 Fungsional
- [ ] Seluruh item fase di `ROADMAP.md` tercentang, atau digeser **secara eksplisit** ke fase lain dengan alasan tertulis. Tidak ada item yang diam-diam hilang.
- [ ] Alur utama fase dijalankan ujung ke ujung di aplikasi sungguhan, dari data kosong sampai hasil akhir.
- [ ] Keputusan desain yang sudah disepakati (misalnya: konfirmasi sebelum rename folder, hapus tautan tidak menghapus file fisik) terbukti terpenuhi, bukan hanya tertulis.

### 2.2 Data dan keselamatan dokumen
- [ ] Tidak ada aksi yang bisa menghilangkan dokumen atau data user tanpa konfirmasi eksplisit yang menyebut apa yang akan hilang.
- [ ] Penghapusan data penting memakai soft delete, kecuali diputuskan lain secara tertulis.
- [ ] Setiap aksi tulis pada data bisnis (create/update/delete, tambah/hapus dokumen, rename folder, import, restore) tercatat di audit log dengan nilai lama dan baru.
- [ ] Perubahan skema hanya lewat migration baru yang idempotent, terdaftar di `migrate.ts` (import **dan** entry array), dan diuji pada database yang sudah berisi data, bukan hanya database kosong.

### 2.3 Keamanan
- [ ] Semua query parametrized. Tidak ada string concatenation SQL.
- [ ] Path atau URL yang berasal dari data user divalidasi sebelum diteruskan ke plugin `fs`/`opener`/command Rust.
- [ ] Pengecekan role dilakukan di service, bukan hanya menyembunyikan tombol di UI.
- [ ] Tidak ada secret, password, atau data nyata di kode maupun di log.

### 2.4 Testing
- [ ] Setiap service baru punya unit test untuk aturan validasi dan bisnisnya.
- [ ] Jalur kritikal fase punya test otomatis pada level yang sesuai (lihat §"Piramida test" di bawah). Kalau belum bisa, alasannya dan rencananya dicatat di register utang.
- [ ] Jumlah test tidak turun dibanding fase sebelumnya kecuali ada alasan tertulis.

### 2.5 UI/UX
- [ ] Memakai design system (`src/index.css`): tidak ada `bg-blue-600`, `bg-slate-*`, atau warna default Tailwind lain.
- [ ] Setiap halaman menangani empat keadaan: memuat, kosong, error, dan berhasil.
- [ ] Layout diperiksa di lebar minimum window (480px), sekitar breakpoint (768px), dan layar lebar (≥1280px). Tidak ada scroll horizontal pada halaman, tabel lebar punya kontainer scroll sendiri atau berubah jadi kartu.
- [ ] Setiap input punya `label` yang terhubung (`htmlFor`/`id`). Pesan error memakai `role="alert"`.
- [ ] Semua elemen bisa dijangkau dan dioperasikan dengan keyboard; fokus terlihat.
- [ ] Teks Bahasa Indonesia konsisten (istilah yang sama untuk hal yang sama di semua halaman).
- [ ] Aksi yang merusak (hapus, timpa, pindah) memakai dialog konfirmasi dari plugin dialog, dengan pesan yang menyebut objeknya.

### 2.6 Dokumentasi
- [ ] `ROADMAP.md`, `CHANGELOG.md` (Added/Changed/Fixed), dan `CLAUDE.md` §13 diperbarui.
- [ ] Setiap bug non-trivial dicatat dengan **akar masalah**, bukan hanya gejala.
- [ ] **Dokumentasi sinkron** sesuai perubahan. Periksa tautan relatif dan [indeks](docs/README.md) serta lampirkan bukti kecocokan dengan kode.

| Perubahan | Dokumen yang wajib diperbarui |
|---|---|
| Skema | [Database dan diagram relasi](docs/DATABASE.md) |
| Izin atau role | [Keamanan](docs/SECURITY.md) dan [PRD](docs/PRD.md) |
| Modul atau service | [Modul](docs/MODULES.md) |
| Keputusan baru | [Register ADR](docs/DECISIONS.md) |

### 2.7 Git
- [ ] `git status` bersih dari file yang tidak seharusnya (`.db`, `node_modules`, `src-tauri/target`).
- [ ] Commit mengikuti Conventional Commits, satu commit satu perubahan logis, perubahan gaya dipisah dari perubahan fitur.
- [ ] Sudah di-push ke `origin/master`.

### 2.8 Utang teknis
- [ ] Setiap utang baru yang muncul selama fase masuk ke **register utang** (bagian 5 dokumen ini) dengan: apa, sejak kapan, kapan wajib lunas, prioritas.
- [ ] Fase tidak boleh ditutup dengan utang yang **melanggar aturan tertulis** di `CLAUDE.md` tanpa dicatat sebagai pelanggaran sadar beserta rencana pelunasannya.

### 2.9 Kuota kualitas per fase ("Kualitas Berkelanjutan")
Agar UI/UX dan testing membaik bertahap dan tertelusur, bukan hanya fitur yang bertambah, setiap fase **wajib** memuat minimal:

| Kuota | Isi | Dicatat di |
|---|---|---|
| **Q-UI** | Minimal 1 peningkatan UI/UX yang nyata (mis. state kosong lebih informatif, validasi inline, pintasan keyboard, perbaikan responsif) | `ROADMAP.md`, bagian Kualitas Berkelanjutan |
| **Q-TEST** | Minimal 1 penambahan test di luar fitur fase itu sendiri (modul lama yang belum punya test, integration test, atau test komponen) | `ROADMAP.md`, bagian Kualitas Berkelanjutan |
| **Q-DEBT** | Minimal 1 utang dari register (bagian 5) dilunasi | Register utang |

Fase yang tidak memenuhi kuota tidak boleh dicentang selesai, kecuali ada alasan tertulis yang disetujui.

---

## Piramida test

Unit, integrasi dan komponen telah diuji pada Pra-13.0 (ROADMAP bagian Pra-Fase 13). Akseptansi Windows masih terbuka.

| Level | Isi | Status | Wajib pada |
|---|---|---|---|
| Unit | Logika murni, validasi, helper | Ada (Vitest) | Setiap checkpoint |
| Integrasi | Repository dan service terhadap SQLite sungguhan (`sql.js` in-memory) | **Ada** (`src/test/testDb.ts`, `permit-records`, `dashboard`, `rekap`, `imports`, `exports`, `backup`) | Setiap repository/service kritikal |
| Komponen | Halaman dan form React dengan Testing Library (`jsdom`) | **Ada** (4 file: `LoginPage`, `PermitRecordFormPage`, `PermitRecordsPage`, `ImportPage`) | Untuk form dan alur kritikal |
| Akseptansi | Skrip manual ujung ke ujung berbasis kriteria Level 3 | Dijadwalkan pada Fase 13 | Sebelum rilis MVP |

Adapter test memakai `src/test/sqlClient.ts` dan `src/test/testDb.ts`. Lihat keputusan §6 dan batas pool pada `63353d0`.

---

## Gate tambahan menurut jenis perubahan

| Jenis perubahan | Wajib tambahan |
|---|---|
| Migration DB | Diuji pada DB berisi data; idempotent; dijalankan dua kali tanpa error; dicek langsung isinya di DB Browser |
| Rust / `capabilities` | Restart penuh `tauri dev`; catat di `CLAUDE.md` §3; tidak menambah command yang menerima input tanpa validasi |
| Halaman UI baru | Empat keadaan halaman; cek 3 lebar layar; link di `navItems` bila perlu; class dari design system |
| Operasi filesystem | Diuji dengan path berisi spasi, karakter ilegal Windows, nama sangat panjang, file yang sedang dibuka aplikasi lain, dan drive lain |
| Aksi destruktif | Konfirmasi eksplisit, tercatat di audit log, ada jalan mundur (soft delete atau backup) |
| Import / Export | File dengan baris rusak, kolom hilang, karakter khusus, dan ukuran besar; laporan error per baris |
| Perubahan role/izin | Diuji dengan ketiga role (ADMIN, OPERATOR, VIEWER), termasuk mencoba aksi terlarang lewat service |

---

## Level 3 — Rilis MVP

MVP boleh diberikan ke pengguna sungguhan hanya bila **semua** bagian ini lulus.

### 3.1 Fungsional (dari brief awal)
- [ ] CRUD data izin dengan field inti dan field dinamis per jenis izin, tanpa mengubah kode saat menambah jenis izin baru
- [ ] Dropdown `select`/`multiselect` untuk field dinamis benar-benar bisa dikelola dan dipakai
- [ ] Pencarian dan filter lintas field inti dan custom field; sortir; pagination
- [ ] Monitoring masa berlaku: status otomatis dari `status_rules` (H-90/60/30/14/7), indikator terlihat di daftar dan dashboard
- [ ] Dashboard ringkasan
- [ ] Rekapitulasi bulanan, triwulanan, semester, tahunan, dengan filter
- [ ] Import Excel/CSV (pratinjau, pemetaan kolom, validasi, ringkasan hasil, laporan baris gagal)
- [ ] Export Excel/CSV/PDF mengikuti filter yang aktif
- [ ] Arsip dokumen: folder tertata sesuai template, dokumen bisa dibuka, status link tervalidasi, folder bisa dibuat ulang untuk data yang belum punya
- [ ] Tiga role berfungsi (lihat 3.3)

### 3.2 Offline-first
- [ ] Semua fitur inti di 3.1 diuji **dengan koneksi internet dimatikan**, dari instalasi bersih.
- [ ] Tidak ada resource dari internet (font, CDN, ikon, skrip). Semua ter-bundle.
- [ ] Tidak ada fitur yang gagal diam-diam karena tidak ada koneksi.

### 3.3 Keamanan dan role
- [ ] ADMIN, OPERATOR, VIEWER punya batas yang terdokumentasi (matriks role × aksi) dan **ditegakkan di service**.
- [ ] Setiap aksi terlarang diuji lewat pemanggilan service langsung, bukan hanya lewat UI.
- [ ] Password di-hash (argon2), tidak pernah tampil di log atau audit.
- [ ] Verifikasi login ulang setelah restart sesuai keputusan session in-memory (#13).
- [ ] Semua path dan URL dari data divalidasi sebelum dibuka atau disalin.
- [ ] Command Rust custom ditinjau ulang: masing-masing menerima input minimal yang dibutuhkan dan divalidasi di sisi Rust bila memungkinkan.

### 3.4 Keselamatan data
- [ ] Backup: database saja, database + konfigurasi, dan penuh (termasuk arsip).
- [ ] Restore **diuji pada instalasi kosong** dari file backup, lalu data, dokumen, dan audit log terverifikasi utuh.
- [ ] Restore membuat backup otomatis dari kondisi saat ini sebelum menimpa, dan memvalidasi file backup sebelum mulai.
- [ ] Aplikasi tidak mengubah skema database pengguna tanpa backup otomatis sebelumnya.
- [ ] Upgrade dari versi sebelumnya mempertahankan seluruh data.
- [ ] Audit log terpisah dari system log; keduanya tersedia. Audit mencakup semua modul (auth, jenis izin, custom field, data izin, dokumen, import, restore).
- [ ] System log ada untuk error teknis (termasuk kegagalan yang sengaja non-blocking), tersimpan ke file, dan bisa dibuka dari aplikasi untuk keperluan pemecahan masalah.

### 3.5 Performa dan perangkat spek rendah
- [ ] Diuji di perangkat dengan spesifikasi paling rendah yang menjadi target pengguna, bukan hanya di laptop pengembangan.
- [ ] Verifikasi target Dashboard #25 pada perangkat minimum. Ukur memori idle pada 13.6 dan tetapkan batas setelah pengukuran. Lihat §7 untuk baseline pengembangan.
- [ ] Daftar besar tidak membekukan UI (paginasi atau virtualisasi).
- [ ] Ukuran installer dan penggunaan memori saat idle dicatat.

### 3.6 Akseptansi dan regresi
- [ ] Skrip akseptansi manual tertulis (langkah, data uji, hasil yang diharapkan) untuk setiap poin 3.1, dijalankan penuh oleh orang yang bukan penulis kodenya.
- [ ] Test integrasi dan komponen untuk semua jalur kritikal (CRUD data izin, dokumen, import, backup/restore, login/role) sudah ada dan hijau.
- [ ] Tidak ada bug terbuka berstatus tinggi (lihat 3.9).

### 3.7 Packaging dan instalasi
- [ ] `npm run tauri build` sukses; installer (`.msi` atau `.exe`) dibuat.
- [ ] Diinstal di Windows bersih (tanpa Node, Rust, atau alat pengembangan), dijalankan dari nol: wizard admin, wizard lokasi penyimpanan, pemakaian nyata.
- [ ] Dependensi runtime (WebView2) tertangani atau terdokumentasi.
- [ ] Lokasi data (database, konfigurasi, log) jelas dan terdokumentasi; uninstall tidak menghapus data pengguna tanpa sepengetahuan mereka.
- [ ] Versi aplikasi, changelog rilis, dan tag Git dibuat.

### 3.8 Dokumentasi
Pastikan [panduan pengguna dan pemecahan masalah termasuk pengambilan log](docs/USER_GUIDE.md), [operasi administrator](docs/BACKUP_RESTORE.md), [instalasi](docs/INSTALASI_WINDOWS.md) dan [rilis](docs/RILIS.md) tersedia dan mutakhir. Periksa juga [keamanan](docs/SECURITY.md), [skema dan ERD](docs/DATABASE.md), [arsitektur](docs/ARCHITECTURE.md), [pengujian](docs/TESTING.md), [keputusan](docs/DECISIONS.md) dan [catatan perubahan](CHANGELOG.md).

### 3.9 Yang memblokir rilis
Rilis **tidak boleh** dilakukan bila salah satu ini masih ada:
- Kemungkinan kehilangan atau kerusakan data pengguna (termasuk restore yang belum teruji)
- Pengecekan role yang belum ditegakkan di service
- Aksi tulis penting yang tidak tercatat di audit log
- Path atau input dari data yang belum divalidasi sebelum menyentuh filesystem
- Fitur inti yang butuh internet
- Error yang tertelan tanpa jejak di log
- Utang berprioritas **P0** di register (bagian 5)

---

## 4. Sebelum memulai fase (Definition of Ready singkat)

- [ ] Fase sebelumnya sudah memenuhi Level 2 dan di-push.
- [ ] Item fase dipecah menjadi checkpoint kecil; satu checkpoint per giliran kerja.
- [ ] Kode aktual modul yang akan disentuh sudah dibaca (bukan dari dokumen lama).
- [ ] Keputusan desain yang belum jelas sudah ditanyakan dan dijawab, bukan diasumsikan.
- [ ] Utang di register yang jatuh tempo di fase ini sudah dijadwalkan sebagai checkpoint, bukan ditunda lagi.

---

## Bukti selesai (salin di setiap penutupan checkpoint)

```
Checkpoint: <nama>
Perubahan:  <file/modul yang disentuh>
Otomatis:   tsc [bersih]  eslint [bersih]  vitest [N test lulus]
Manual:     <skenario normal: hasil> | <jalur gagal: hasil>
Data/FS:    <yang dicek langsung di DB Browser / File Explorer>
UI:         responsif [480/768/1280 diuji]  keyboard [ok]  empat keadaan halaman [ok]
Rust/cap:   <restart penuh dilakukan? ya / tidak / tidak relevan>
Utang:      <utang baru (nomor) / utang dilunasi (nomor)>
Catatan:    <bug + akar masalah bila ada>
```

## Sengaja di luar cakupan

Sesuai keputusan awal, yang berikut **bukan** bagian dokumen ini dan tidak dikerjakan tanpa keputusan baru: microservices, Kubernetes, message broker, database terdistribusi, multi-user/LAN/cloud pada MVP, dan sistem operasi selain Windows. Arsitektur hanya perlu tidak menutup jalan ke sana.

---

## 5. Register utang dan celah saat ini

Register Pra-13.0. P0 memblokir rilis, P1 harus lunas sebelum tenggat dan P2 dijadwalkan. Riwayat #4–6 dipulihkan dari `97b98ee:DEFINITION_OF_DONE.md` §5. Kolom tenggat mempertahankan jadwal awal.

| # | Celah | Sejak | Harus lunas | Prioritas |
|---|---|---|---|---|
| ~~1~~ | ~~Pengecekan role belum terlihat di service~~ — **LUNAS Fase 6**, lihat `CLAUDE.md` §3 pola `actor: AuthUser` | Fase 2 | Fase 6 | Lunas |
| ~~2~~ | ~~Audit log belum ada untuk auth/jenis izin/custom field/dokumen/rename folder~~ — **LUNAS Fase 6** | Fase 2 | Fase 6 | Lunas |
| ~~3~~ | ~~Path dokumen belum divalidasi~~ — **LUNAS Fase 6** (`assertPathWithinRoot`, khusus `link_type: "local"`) | Fase 5 | Fase 6 | Lunas |
| 4 | System log tersedia (`8133532`). Verifikasi pencatatan native sesuai §3.4 masih terbuka. | Fase 5 | Sebelum Fase 11 | P0 |
| 5 | **PARSIAL, tenggat terlewati.** Backup dan restore tersedia (`1668309`, `470e4bf`). Gate terbuka sampai perlindungan data saat upgrade terbukti sesuai §3.4. | Fase 1 | Fase 11 | P0 |
| 6 | Riwayat `97b98ee` — ~~Test integrasi ke SQLite sungguhan belum ada; belum diputuskan cara menyuntik adapter DB~~. **Bukti otomatis tersedia**. Adapter sql.js dan test migrasi `src/test/testDb.test.ts` lulus dalam baseline Pra-13.0. Menunggu pemeriksaan pemilik. | Fase 1 | Keputusan di awal Fase 6, test sebelum Fase 9 | P1 |
| ~~7~~ | ~~Tidak ada test komponen React~~ — **LUNAS Tahap 3.1** (4 file `*.test.tsx` untuk `LoginPage`, `PermitRecordFormPage`, `PermitRecordsPage`, `ImportPage`) | Fase 1 | Dimulai Fase 6 | Lunas |
| ~~8~~ | ~~Test untuk folderSync.ts/documents/storage-settings belum ada~~ — **LUNAS Fase 6** (Checkpoint 6.4) | Fase 5 | Fase 6 | Lunas |
| ~~9~~ | ~~custom_field_options tanpa service/UI~~ — **LUNAS Fase 6** (Checkpoint 6.5, plus revisi soft delete) | Fase 3 | Fase 6 | Lunas |
| ~~10~~ | ~~Tombol Buat Folder manual; validasi status document_links~~ — **LUNAS Fase 6** (Checkpoint 6.6) | Fase 5 | Fase 6 | Lunas |
| ~~11~~ | ~~resolveTargetPath return null tanpa log~~ — **LUNAS Fase 6** (bonus Checkpoint 6.6, console.warn ditambah) | Fase 5 | Bersama #4 | Lunas |
| 12 | **Terbuka, tenggat terlewati.** Buktikan konsistensi data izin dan impor pada jalur normal dan gagal (§2.2, §3.6). | Fase 4 | Sebelum Fase 9 | P0 |
| ~~13~~ | ~~Session hanya in-memory; belum diputuskan apakah cukup~~ — **DIPUTUSKAN (2026-12-09)**: tetap in-memory demi keamanan perangkat kantor | Fase 2 | Sebelum rilis MVP (keputusan) | Lunas (Keputusan) |
| ~~14~~ | ~~`react-hook-form` dan `zod` terpasang tetapi tidak dipakai~~ — **LUNAS Tahap 0.3**: dihapus dari dependensi, validasi tetap memakai fungsi murni TS | Fase 4 | Diputuskan: pakai atau hapus dari dependensi | Lunas |
| 15 | `buildFolderPath` memakai pemisah `\` (Windows-only) | Fase 5 | Bila keputusan cross-platform muncul | P2 |
| 16 | Pindah lokasi arsip aktif belum tersedia (ADR-008 P3). | Fase 5 | Tidak wajib untuk MVP | P2 |
| ~~17~~ | ~~Status_rules H-90/60/30/14/7 belum dipakai~~ — **LUNAS Fase 6** (Checkpoint 6.7) | Fase 4 | Fase 6 | Lunas |
| 18 | Edit definisi field yang sudah dipakai data belum tersedia (ADR-008 P4). | Fase 6 | Tidak wajib untuk MVP, tinjau setelah uji lapangan | P2 |
| ~~19~~ | ~~`@tanstack/react-table` ter-install tapi tidak pernah dipakai~~ — **LUNAS Fase 7** (keputusan user: dihapus dari dependensi; dipasang lagi bila suatu saat benar-benar dibutuhkan) | Fase 1 | Fase 7 | Lunas |
| 20 | **Menunggu verifikasi hijau** pada awal Pra-13.0. Vitest lulus pada `f4fbd15`, termasuk `dashboard.repository.integration.test.ts`, `rekap.repository.integration.test.ts` dan `searchPermitRecords.integration.test.ts` (ROADMAP, Pra-Fase 13). Penutupan menunggu verifikasi pemilik. | Fase 7 | Sebelum Fase 9 | P1 |
| ~~21~~ | ~~`PermitRecordsPage` menyimpan filter di state, tidak membaca URL~~ — **LUNAS Fase 8** (8.1 dan 8.5: `listFilters.ts`, filter via URL, angka rekap menaut ke daftar terfilter) | Fase 7 | Fase 8 | Lunas |
| ~~22~~ | ~~`daysUntil` (`lib/dateHelpers.ts`) mem-parse `YYYY-MM-DD` sebagai UTC~~ — **LUNAS Tahap 0.3**: parse komponen tanggal sebagai tanggal lokal & cegah `-0` | Fase 4 (ditemukan Fase 7) | Sebelum keputusan cross-platform atau zona di luar Indonesia | Lunas |
| 23 | `dashboard/activity.ts:3–27` sudah memuat verba import, export, backup dan restore. Label `backup_records` masih belum ada. | Fase 7 | Fase 9/11 | P2 |
| ~~24~~ | ~~Baseline performa belum tercatat~~ — **LUNAS Fase 8** (8.6: diukur dengan 20.020 izin dan 12.857 dokumen; lihat §7). Menemukan dan memperbaiki query Kesehatan Arsip ±18,6 detik (indeks `document_links`, migration 0005/0006) | Fase 6 | Fase 8 | Lunas |
| 25 | Windows 10 64-bit, Intel i3/Celeron, RAM 4 GB, 20.000 izin. Rata-rata 3 pengukuran dari klik menu Dashboard hingga semua panel selesai dirender harus **< 2 detik**. Ideal 1 detik. Pengukuran terbuka. | Fase 8 | 13.6, ukur memori idle lalu tetapkan batas | P1 |

### Usulan tambahan Pra-13.0

**Nomor usulan, cocokkan dengan register lokal pemilik.** Semua masih terbuka.

| # | Kriteria verifikasi | Sejak | Tenggat usulan | Prioritas |
|---|---|---|---|---|
| 26 | Buktikan pemulihan keadaan konsisten setelah restore gagal (§3.4). | Pra-13.0 | Pra-13.5 | P0 |
| 27 | Verifikasi akses dokumen setelah perubahan folder (§3.1). | Pra-13.0 | Pra-13.3 | P0 |
| 28 | Verifikasi batas akses arsip untuk semua operasi berkas (§3.3). | Pra-13.0 | Pra-13.4 | P0 |
| 29 | Buktikan audit pemulihan tersimpan dan dapat ditinjau (§3.4). | Pra-13.0 | Pra-13.5 | P0 |
| 30 | Uji kelengkapan dan integritas cadangan penuh (§3.4). | Pra-13.0 | Pra-13.5 | P1 |
| 31 | Uji penanganan galat dan pemulihan saat aplikasi dibuka (§2.5). | Pra-13.0 | Sebelum rilis | P1 |
| 32 | Verifikasi kewenangan untuk konfigurasi penyimpanan (§2.3). | Pra-13.0 | Sebelum rilis | P1 |
| 33 | Cakupan test komponen dan integrasi dokumen serta restore (Piramida test dan §3.6) | Pra-13.0 | Sebelum akseptansi | P1 |

### Utang tambahan hasil verifikasi akun

| # | Celah | Sejak | Harus lunas | Prioritas |
|---|---|---|---|---|
| 34 | Belum ada alur UI untuk membuat, menonaktifkan, mengubah role, atau mereset password pengguna OPERATOR/VIEWER; ADR-002 dan DoD §3.1/§3.3 belum selaras | PR-C1 | sebelum akseptansi | P1 |

Aturan pemeliharaan register: diperbarui di setiap penutupan fase. Utang yang lewat batas "harus lunas" tanpa dijadwalkan ulang secara tertulis menjadi penghalang penutupan fase berikutnya.

---

## 6. Keputusan dan verifikasi tersisa

Keputusan pemilik termasuk [ADR-008](docs/DECISIONS.md).

| Topik | Keputusan | Verifikasi tersisa |
|---|---|---|
| Platform dan session | Windows saja, session in-memory (#13) | Restart dan login ulang |
| Database | Adapter test sql.js. Dilarang mengandalkan transaksi lintas panggilan plugin SQL karena pool tidak menjamin satu koneksi (`63353d0`) | Reproduksi #12 |
| Dependensi | TanStack Table, React Hook Form dan Zod dihapus (#14, #19) | Jaga konsistensi manifest |
| Kuota | Q-UI, Q-TEST dan Q-DEBT wajib tiap fase (§2.9) | Bukti Fase 9–12 di ROADMAP |
| Dokumentasi | Publikasikan dokumentasi yang disetujui melalui Git ([ADR-006 dan ADR-007](docs/DECISIONS.md)) | Periksa [indeks](docs/README.md) dan tautan relatif |
| P1 — Akun uji | Hanya sah bila dibuat lewat aplikasi | #34 sebelum akseptansi |
| P2 — Performa | Gunakan ambang #25 | Ukur memori idle pada 13.6 lalu tetapkan batas |
| P3 — Pindah lokasi | Tidak wajib untuk MVP | #16 tetap P2 |
| P4 — Edit definisi | Tidak wajib untuk MVP | #18 tetap P2, tinjau setelah uji lapangan |

Acuan lain yang telah tersedia adalah matriks `src/lib/permissions.ts`, log `archizin.log` (`8133532`) dan target perangkat #25. Verifikasi runtime tetap mengikuti §3.

Arahan berikut masih berstatus **keputusan awal** atau memerlukan verifikasi sebelum implementasi.

| Topik | Arahan awal | Verifikasi tersisa |
|---|---|---|
| Urutan | Stabilisasi P0 sebelum packaging untuk distribusi | Konfirmasi jadwal Pra-13 |
| P5 — Restore lintas perangkat | Administrator memilih root arsip baru sebagai kriteria akseptansi | Verifikasi pemetaan dan akses dokumen |
| Full restore | Pindahkan dokumen yang hanya ada di tujuan ke arsip pengaman sebelum penimpaan | Konfirmasi lokasi dan pemulihan |
| P6 — Installer | MSI dengan WebView2 offline | Verifikasi kelayakan konfigurasi Tauri pada 13.1 |
| Dokumen lokal | Pemilik telah menyediakan dokumen awal untuk PR-C0 | Konfirmasi sebelum menerbitkan dokumen lokal tambahan |
| Panduan Windows | Tinjau `origin/codex/windows-start-guide` sebelum dijadikan dasar README | Tinjauan `5f1eb5b` dilakukan pada Pra-13.0. Konfirmasi sebelum adopsi panduan lengkap |

---

## 7. Baseline performa (Fase 8, 2026-10-13)

Data uji: 20.020 izin (20.000 dari `seed_performa.sql` + data asli) dan ±12.857 dokumen. Diukur di aplikasi Tauri sungguhan pada laptop pengembangan (bukan perangkat spesifikasi rendah), waktu dibaca dari tab Network DevTools saat membuka Dashboard setelah login ADMIN.

| Ukuran | Sebelum indeks | Sesudah indeks (migration 0005/0006) |
|---|---|---|
| Query Kesehatan Arsip (`plugin:sql\|select`) | 18.640 ms | ±110 ms |
| `select` terlama saat Dashboard dibuka | 18.640 ms | 211 ms |
| `select` lainnya | 1–141 ms | 3–141 ms |
| `plugin:sql\|load` (buka database) | 19.830 ms (sekali; diduga kunci dari alat SQLite eksternal, penyebab tidak dipastikan) | 4 ms |
| `verify_password` (login, argon2) | 529 ms | 594–718 ms (disengaja lambat, tidak perlu diubah) |

Catatan:
- Query rekap (R1–R6, tahun 2025) dan daftar izin (L1–L6) diukur di SQLite sandbox dengan set indeks yang sama dengan database pengguna: 8–14 ms per query. Itu bukan pengukuran di aplikasi dan tidak termasuk waktu IPC Tauri.
- Penyebab angka 18,6 detik: lihat `CHANGELOG.md` (Fixed, Fase 8) dan `CLAUDE.md` §13 Fase 8.
- Gunakan target #25 untuk pengukuran lanjutan. Baseline di atas berasal dari perangkat pengembangan.
- Skrip data uji ada di luar repo (`seed_performa.sql`, `hapus_performa.sql`, `ukur_performa.sql`, `cek_index.sql`, `diagnosa_indeks.sql`).
