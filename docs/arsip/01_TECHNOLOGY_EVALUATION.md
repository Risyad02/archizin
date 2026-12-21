> Arsip historis. Dokumen ini bukan sumber kebenaran dan dapat sudah usang. Keputusan terkini ada di docs/DECISIONS.md dan kode.
# 01. Technology Evaluation — ArchIzin

Status: DRAFT — menunggu persetujuan
Tanggal: 2026-09-16

## A. Ringkasan Kebutuhan yang Mempengaruhi Pilihan Teknologi

| Faktor | Implikasi |
|---|---|
| Offline-first, single device (awal) | Tidak butuh server wajib; database lokal file-based |
| Pengguna: staf pemda, PC kantor rata-rata | Harus ringan (RAM/CPU/startup rendah), UI harus tetap terasa modern |
| Data izin sangat beragam field-nya | Butuh model data dinamis (custom fields), bukan skema kaku |
| Solo developer | Kompleksitas tooling & jumlah bahasa harus minimal |
| Harus bisa berkembang ke LAN/multi-user/API | Arsitektur harus berlapis (data access terpisah dari UI), bukan monolith tercampur |
| Dokumen (PDF/DOCX) bisa sangat banyak & besar | Jangan simpan blob besar di DB secara default — simpan path/link |

## B. Risiko Teknis Utama

1. **Runtime terlalu berat di PC spek rendah** — Electron menanam Chromium+Node penuh per instance (~100–200MB RAM idle, startup 1–3 detik, bundle 80–150MB). Untuk PC kantor lawas ini terasa.
2. **Kurva belajar Rust (jika Tauri)** — solo dev yang belum terbiasa Rust bisa melambat di awal, tapi Tauri v2 memungkinkan sebagian besar logika bisnis tetap ditulis di TypeScript, dan lapisan Rust dibuat setipis mungkin (hanya command tipis + plugin resmi).
3. **Model data dinamis yang salah desain** — EAV (Entity-Attribute-Value) naif tanpa indexing yang benar bisa membuat query lambat & sulit di-sort/filter. Perlu desain custom-field yang typed dan terindeks.
4. **Keamanan filesystem/URL** — membuka `document_url` sembarangan berisiko path traversal atau command injection jika tidak divalidasi.
5. **Migrasi skema database** — tanpa migration tool, perubahan schema berisiko korupsi data produksi pengguna.
6. **Lock-in ke satu OS** — .NET/WPF dan WinUI adalah Windows-only murni. Jika suatu saat target berubah ke Linux/macOS (jarang untuk instansi pemda, tapi mungkin), ini jadi hambatan.

## C. Perbandingan Desktop Framework

| Kriteria | **Electron** | **Tauri v2** | **.NET / WPF** | **.NET MAUI** | **Flutter Desktop** |
|---|---|---|---|---|---|
| RAM idle (app sederhana) | ~120–250 MB | ~25–60 MB | ~40–80 MB | ~60–100 MB | ~60–120 MB |
| Startup time | Lambat (1–3s) | Cepat (<1s) | Cepat (<1s, perlu .NET runtime) | Sedang | Sedang |
| Bundle size installer | 80–150 MB | 8–20 MB | 40–80 MB (self-contained) | 50–100 MB | 40–80 MB |
| Bahasa utama | JS/TS (+Node) | Rust (core) + JS/TS (UI) | C# | C# | Dart |
| Kurva belajar solo dev JS/TS | Rendah | Sedang (Rust minimal, tapi tetap ada) | Sedang–Tinggi (C#/XAML baru) | Sedang–Tinggi | Sedang (Dart baru) |
| Cross-platform (Win/Mac/Linux) | Ya | Ya | Tidak (Windows only untuk WPF) | Ya (belum sematang WPF utk desktop) | Ya |
| Integrasi filesystem native | Baik (Node fs) | Sangat baik (plugin resmi: fs, dialog, path, opener) | Sangat baik (native .NET) | Baik | Sedang |
| Integrasi SQLite | Mudah (better-sqlite3) | Baik (tauri-plugin-sql berbasis sqlx) | Sangat baik (EF Core/Dapper matang) | Baik | Sedang (sqflite/drift) |
| Ekosistem UI modern | Sangat besar (React/Vue ecosystem) | Sama (pakai web frontend apa saja) | Baik (tapi desain lebih "kaku"/enterprise) | Sedang | Baik (Material) |
| Keamanan model (sandboxing) | Perlu konfigurasi manual (context isolation) | Aman secara default (permission model per-command) | Native, tergantung implementasi | Native | Native |
| Packaging/installer | Electron Builder (matang) | Tauri bundler (matang) | MSIX/ClickOnce (matang) | .NET MAUI packaging | Flutter packaging |
| Cocok utk PC spek rendah | Kurang ideal | Sangat cocok | Cocok (khusus Windows) | Cukup | Cukup |
| Cocok utk solo dev + UI modern ringan | Ya (tapi berat runtime) | **Ya — kombinasi terbaik** | Ya jika sudah familiar C# | Kurang matang utk desktop | Ya jika sudah familiar Dart |

## D. Rekomendasi

**Pilihan utama: Tauri v2 + React + TypeScript + SQLite**

Alasan:
- Prioritas #3 (ringan di PC spek rendah) dan #2 (desktop cross-platform) paling terpenuhi oleh Tauri — jauh lebih hemat RAM/disk/startup dibanding Electron, tanpa kehilangan kemampuan membuat UI modern (tetap pakai React + Tailwind seperti web biasa).
- Tauri v2 punya plugin resmi yang menutup hampir semua kebutuhan native: `tauri-plugin-sql` (SQLite), `tauri-plugin-fs`, `tauri-plugin-dialog`, `tauri-plugin-opener` (buka file/URL default OS — persis kebutuhan "Lihat Dokumen"), `tauri-plugin-shell` (dibatasi/di-scope, bukan arbitrary exec).
- Model keamanan Tauri secara default lebih ketat dari Electron (permission per-command, tidak ada Node.js terbuka penuh ke frontend) — relevan untuk kebutuhan security di dokumen (poin 27).
- Rust yang dibutuhkan bisa ditekan minimal: sebagian besar business logic (validasi, query builder, mapping dynamic field) tetap ditulis di TypeScript; Rust hanya jadi command tipis yang memanggil plugin. Ini menjaga kesesuaian dengan prioritas #4/#5 (mudah dikembangkan & dipelihara solo dev).
- Cross-platform by default menjaga opsi masa depan (poin 44) tanpa rewrite.

**Alternatif fallback (jika Rust benar-benar jadi hambatan besar di praktik):**
Electron + Node.js + `better-sqlite3` + Drizzle ORM + React. Trade-off: developer experience 100% JS/TS (paling mudah untuk solo dev pemula), tapi RAM/startup/bundle jauh lebih berat. Cocok dipertimbangkan hanya jika target PC kantor ternyata cukup baru/mumpuni, atau jika kecepatan development jangka pendek lebih penting daripada efisiensi resource.

.NET/WPF tidak direkomendasikan sebagai pilihan utama karena Windows-only dan menambah bahasa baru (C#) tanpa keuntungan resource yang signifikan dibanding Tauri. Flutter Desktop dan .NET MAUI disisihkan karena ekosistem desktop-nya belum sematang Tauri/Electron untuk kasus data-heavy (tabel besar, dynamic form, import/export dokumen).

## E. Stack Detail yang Diusulkan

| Layer | Pilihan | Alasan singkat |
|---|---|---|
| Desktop shell | **Tauri v2** | Ringan, aman, cross-platform |
| Bahasa command layer | **Rust (minimal, thin commands)** | Dibutuhkan Tauri, dijaga tipis |
| Frontend framework | **React 18 + TypeScript** | Ekosistem besar, solo-dev friendly |
| Styling | **Tailwind CSS + komponen headless (shadcn/ui style)** | Ringan, modern, tidak perlu desain dari nol |
| State management | **Zustand** (client state) + **TanStack Query** (server/data-layer cache) | Sederhana, tidak over-engineered |
| Tabel data | **TanStack Table** (+ virtualisasi utk dataset besar) | Performa pada dataset besar, sorting/filter built-in |
| Form & validasi | **React Hook Form + Zod** | Cocok untuk dynamic form dari custom-field definition |
| Database | **SQLite** (file lokal, WAL mode) | Offline-first, stabil, 1 file, mudah backup |
| Akses DB | **tauri-plugin-sql (sqlx/SQLite di sisi Rust, dipanggil dari TS)** | Resmi, aman, mendukung prepared statement |
| Query layer di TS | **Kysely** (type-safe SQL query builder) via adapter tauri-plugin-sql | Lebih cocok dari ORM konvensional untuk model dynamic-field yang butuh query fleksibel |
| Migration | **File migration SQL bernomor + runner sendiri (atau `refinery`/`sqlx migrate` di sisi Rust)** | Schema berubah terkontrol, sejalan dengan poin 38 |
| Export Excel | **`exceljs`** (mendukung hyperlink di sel) | Sesuai kebutuhan poin 15 |
| Export PDF | **`pdf-lib`** atau **Rust `printpdf`** (dievaluasi lebih lanjut saat implementasi) | Ringan, tanpa headless browser |
| Import Excel/CSV | **`exceljs` / `papaparse`** | Matang, ringan |
| Password hashing | **argon2** (via crate Rust `argon2`) | Standar modern, aman |
| Testing | **Vitest** (frontend/logic), **cargo test** (Rust command layer) | Native ke masing-masing ekosistem |
| Packaging | **Tauri bundler** (MSI/NSIS untuk Windows, dmg/AppImage jika multi-OS) | Bawaan Tauri |

## F. Catatan Ketidakpastian

- Library export PDF di Rust ekosistem tidak sebanyak Node; opsi final (Rust `printpdf`/`genpdf` vs memanggil layout via HTML-to-PDF ringan) akan diverifikasi ulang saat implementasi poin export (Fase 9), bukan diasumsikan sekarang.
- Jika saat prototyping RAM/CPU Tauri ternyata tidak sesuai ekspektasi pada PC target sebenarnya, fallback ke Electron+Drizzle tetap dibuka sebagai opsi — keputusan final dicatat sebagai ADR-001, bukan final tanpa evaluasi (sesuai poin 43).
