> Arsip historis. Dokumen ini bukan sumber kebenaran dan dapat sudah usang. Keputusan terkini ada di docs/DECISIONS.md dan kode.
# 02. Architecture Proposal — ArchIzin

Status: DRAFT — menunggu persetujuan
Bergantung pada: 01_TECHNOLOGY_EVALUATION.md

## A. Gaya Arsitektur

**Modular monolith, single process, layered.** Bukan microservices, bukan client-server wajib di v1. Semua modul berjalan dalam satu aplikasi Tauri, tapi dipisah tegas per lapisan agar bisa "dipotong" jadi client-server di masa depan tanpa rewrite total.

```
┌─────────────────────────────────────────────┐
│  UI Layer (React)                            │
│  - Pages, components, forms                  │
│  - Tidak pernah query SQL langsung            │
├─────────────────────────────────────────────┤
│  Application Layer (TypeScript, di frontend)  │
│  - Services per modul (permit, auth, import…) │
│  - Validasi bisnis, orkestrasi                │
│  - Memanggil Data Access Layer                │
├─────────────────────────────────────────────┤
│  Data Access Layer (Kysely query builder)     │
│  - Repository per entity                      │
│  - Satu-satunya lapisan yang tahu skema tabel  │
├─────────────────────────────────────────────┤
│  Command Layer (Rust, tipis)                  │
│  - tauri-plugin-sql (SQLite)                  │
│  - tauri-plugin-fs / dialog / opener           │
│  - Validasi path & permission OS               │
├─────────────────────────────────────────────┤
│  Storage                                      │
│  - SQLite file (data)                         │
│  - Filesystem lokal (arsip, backup, log)       │
└─────────────────────────────────────────────┘
```

Alasan meletakkan Application & Data Access Layer di TypeScript (bukan Rust): menekan kompleksitas Rust untuk solo dev (lihat 01), sementara Rust tetap jadi "penjaga gerbang" untuk semua operasi sensitif (file, path, SQL execution) sehingga tetap aman.

## B. Modul Aplikasi

Mengikuti domain di brief:

- `auth` — login, session, role/permission
- `permit-types` — definisi jenis izin
- `custom-fields` — definisi & value custom field
- `permits` — data izin (core entity)
- `documents` — document_url, validasi link
- `folders` — template folder & pembuatan folder fisik
- `search` — pencarian/filter/sorting lintas modul
- `dashboard` — agregasi ringkasan
- `recap` — rekapitulasi periode
- `import` — import Excel/CSV
- `export` — export Excel/CSV/PDF
- `audit` — audit log
- `backup` — backup/restore
- `settings` — konfigurasi aplikasi & storage

Setiap modul: `service.ts` (application logic) + `repository.ts` (data access) + `types.ts`. UI mengimpor service, tidak pernah repository langsung.

## C. Prinsip Konfigurasi (mendukung poin 22 — adaptif terhadap perubahan)

Disimpan di **database**, bukan hard-code, dan dapat diubah lewat UI Admin:
- Jenis izin & custom field definitions
- Status izin & aturan H-90/60/30/14/7
- Template folder & pola nama file
- Template laporan (kolom yang muncul di export)

Disimpan di **app_settings** (key-value di DB) untuk hal yang jarang berubah tapi tetap tidak boleh hard-code: `STORAGE_ROOT`, `BACKUP_ROOT`, `SESSION_TIMEOUT`, `DEFAULT_LANGUAGE`.

## D. Alur Data Contoh (Create Permit Record)

1. UI: form dinamis dirender dari `permit_type` + `custom_field_definitions`.
2. UI kirim payload ke `permits.service.create()`.
3. Service validasi field inti (Zod) + validasi custom field sesuai tipe masing-masing.
4. Service memanggil `permits.repository` (transaksi DB): insert `permit_records` + insert baris `custom_field_values`.
5. Jika `document_url` berupa path lokal & user memilih "buat folder", service memanggil `folders.service` → Rust command `fs.createDir` sesuai template aktif.
6. Service mencatat entri di `audit_logs` dalam transaksi yang sama.
7. UI menerima hasil, invalidate cache TanStack Query terkait.

## E. Keamanan Lintas Layer

- Semua akses file/URL melalui satu titik: `documents.service` → Rust `opener` plugin. Tidak ada `eval`/shell command dari path user.
- Path disanitasi & divalidasi terhadap traversal (`..`, karakter ilegal) sebelum dikirim ke Rust.
- Permission per-role dicek di Application Layer (bukan hanya disembunyikan di UI).
- Query parametrized selalu (Kysely by default), tidak ada string SQL concat.

## F. Kesiapan Evolusi (Versi 1 → 4)

Karena Data Access Layer terisolasi di balik interface repository:
- **v2 (LAN + shared DB):** ganti SQLite lokal dengan SQLite di file share / atau Postgres, ganti implementasi repository saja, tanpa mengubah service/UI.
- **v3 (multi-user + API):** Application Layer yang sekarang berjalan di frontend dipindah jadi HTTP API server (bisa reuse logic karena sudah terpisah dari UI), UI tetap sama, tinggal ganti pemanggilan `service` lokal menjadi `fetch` ke API.
- **v4 (centralized deployment):** deployment API layer ke server pusat, desktop app jadi thin client.

Ini sebabnya modular monolith dipilih di atas "menulis backend Rust penuh + no separation" — pemisahan Application/Data layer inilah kunci future-proofing, bukan pemilihan framework semata.

## G. Yang Sengaja TIDAK Dibuat di V1

- Tidak ada API server wajib
- Tidak ada message broker
- Tidak ada multi-database/distributed DB
- Tidak ada microservices
- Tidak ada sinkronisasi otomatis online

Sesuai prinsip "jangan over-engineering" di brief.
