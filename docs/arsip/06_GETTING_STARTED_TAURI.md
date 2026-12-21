> Arsip historis. Dokumen ini bukan sumber kebenaran dan dapat sudah usang. Keputusan terkini ada di docs/DECISIONS.md dan kode.
# 06. Getting Started — Tauri v2 untuk ArchIzin (Tutorial Pemula, Windows)

Status: Panduan teknis Fase 1 (Foundation)
Ditulis untuk: developer yang belum pernah pakai Rust sama sekali

## A. Jawaban Singkat: Kenapa Tetap Tauri, Bukan Electron atau Lainnya

Kekhawatiran Anda valid: Electron memang berat di device spek rendah. Tapi kabar baiknya — **di Tauri v2, Anda hampir tidak perlu menulis kode Rust sama sekali** untuk aplikasi seperti ArchIzin. Alasannya:

- Semua kebutuhan native ArchIzin (database SQLite, buka file/URL, dialog pilih file, baca/tulis folder) sudah tersedia sebagai **plugin resmi siap pakai**. Anda memanggilnya dari TypeScript seperti memanggil fungsi biasa (`await db.select(...)`), bukan menulis fungsi Rust baru.
- File Rust (`src-tauri/src/lib.rs`) yang perlu Anda sentuh **hanya berisi beberapa baris pendaftaran plugin** (copy-paste dari dokumentasi resmi), bukan logika bisnis. Logika bisnis 100% ada di TypeScript/React seperti web app biasa.
- Rust baru benar-benar "ditulis" kalau suatu saat butuh command custom yang sangat spesifik (jarang untuk CRUD app). ArchIzin di MVP ini **tidak butuh itu**.

Jadi bukan "belajar Rust untuk membangun aplikasi", tapi "menempelkan beberapa blok konfigurasi Rust yang sudah jadi". Kalau nanti ternyata di praktik Anda tetap merasa terhambat, kita masih bisa pindah ke alternatif Electron+Drizzle tanpa membuang desain database/arsitektur (karena keduanya sudah dipisah rapi di lapisan TypeScript).

**Alternatif lain yang sempat dipertimbangkan dan kenapa tidak dipilih:**
- **.NET/WPF/WinUI** — karena target Anda saat ini Windows-only, ini sebenarnya opsi valid. Tapi tetap butuh belajar bahasa baru (C#) dan ekosistem UI-nya lebih "enterprise"/kaku dibanding React, plus tidak membuka opsi cross-platform yang Anda sebut "belum ditentukan di masa depan". Tidak direkomendasikan kecuali Anda berubah pikiran soal Tauri setelah mencoba.
- **Electron** — paling mudah dari sisi bahasa (100% JS/TS, nol Rust), tapi mengorbankan tepat hal yang Anda khawatirkan: RAM/startup/bundle jauh lebih berat di PC spek rendah.

**Kesimpulan: lanjut dengan Tauri v2.** Di bawah ini tutorial lengkapnya.

---

## B. Instalasi Prasyarat (Windows)

Jalankan semua langkah di bawah **sekali saja** di komputer development Anda (bukan di komputer pengguna akhir — pengguna akhir cukup pasang installer `.msi` hasil build).

### 1. Node.js (LTS)
Download dan install dari https://nodejs.org (pilih versi LTS). Setelah install, cek di **Command Prompt / PowerShell**:
```powershell
node -v
npm -v
```

### 2. Rust (via rustup)
Download `rustup-init.exe` dari https://www.rust-lang.org/tools/install lalu jalankan. Pilih opsi default (tekan Enter). Setelah selesai, **tutup dan buka ulang terminal**, lalu cek:
```powershell
rustc --version
cargo --version
```

### 3. Microsoft C++ Build Tools (wajib untuk Rust di Windows)
- Download "Build Tools for Visual Studio" dari https://visualstudio.microsoft.com/visual-cpp-build-tools/
- Saat instalasi, centang workload **"Desktop development with C++"**.
- Ini murni tool compiler di background — Anda tidak akan membuka Visual Studio untuk coding sehari-hari.

### 4. WebView2 Runtime
- Sudah terpasang bawaan di Windows 11. Jika Windows 10, download "Evergreen Bootstrapper" dari halaman resmi Microsoft Edge WebView2.

### 5. Editor
- **VS Code** (https://code.visualstudio.com) + extension: `rust-analyzer`, `Tauri`, `ESLint`, `Prettier`, `Tailwind CSS IntelliSense`.

### 6. Verifikasi semua sekaligus
```powershell
npm create tauri-app@latest --help
```
Jika muncul daftar opsi (bukan error), semua prasyarat sudah benar.

---

## C. Membuat Project

Buka terminal (PowerShell) di folder tempat Anda ingin menyimpan project, lalu:

```powershell
npm create tauri-app@latest
```

Akan muncul wizard interaktif — pilih:
- Project name: `archizin`
- Choose which language to use for your frontend: **TypeScript / JavaScript**
- Choose your package manager: **npm**
- Choose your UI template: **React**
- Choose your UI flavor: **TypeScript**

Setelah selesai:
```powershell
cd archizin
npm install
```

Jalankan aplikasi mode development untuk memastikan semua beres:
```powershell
npm run tauri dev
```
Jendela desktop kosong berisi halaman React default akan muncul. Ini artinya toolchain sudah benar. Tutup jendela / tekan `Ctrl+C` di terminal untuk berhenti.

---

## D. Struktur Folder & Penjelasan Tiap Bagian

```
archizin/
├── src/                        ← SEMUA kode frontend Anda (React/TS) — di sinilah 90% waktu Anda
│   ├── main.tsx                 titik masuk React
│   ├── App.tsx                  root komponen
│   ├── modules/                 (akan kita buat) — 1 folder per modul: permits/, auth/, dst
│   ├── components/              komponen UI yang dipakai berulang
│   └── lib/                     helper, koneksi db, dsb
│
├── src-tauri/                  ← Bagian Rust — HAMPIR TIDAK PERNAH DIUBAH setelah setup awal
│   ├── Cargo.toml               daftar "dependency Rust" (mirip package.json tapi utk Rust)
│   ├── tauri.conf.json          konfigurasi aplikasi: nama, ukuran window, ikon, bundler
│   ├── capabilities/
│   │   └── default.json         daftar IZIN yang boleh dipakai frontend (mis. akses fs, sql, dialog)
│   ├── src/
│   │   ├── main.rs              titik masuk Rust — biasanya cuma 3 baris, panggil lib.rs
│   │   └── lib.rs               tempat SATU-SATUNYA kode Rust yang perlu Anda tempel: registrasi plugin
│   └── icons/                   ikon aplikasi (generate otomatis dari 1 file PNG via `npm run tauri icon`)
│
├── package.json                 dependency & script npm (React, Tailwind, Vitest, dst)
├── vite.config.ts               konfigurasi bundler frontend
└── tsconfig.json                konfigurasi TypeScript
```

**Poin penting untuk Anda:** setelah setup awal selesai (Bagian E di bawah), folder `src-tauri/` nyaris tidak disentuh lagi. Seluruh pekerjaan sehari-hari — membuat halaman, form, tabel, service, query — terjadi di `src/`, sama persis seperti membangun web app React biasa.

---

## E. Setup Plugin yang Dibutuhkan ArchIzin

Semua perintah di bawah dijalankan **di root folder project** (`archizin/`), di PowerShell.

### 1. Plugin SQL (SQLite)
```powershell
npm run tauri add sql
```
Perintah ini otomatis: menambah dependency Rust ke `Cargo.toml`, menambah JS package ke `package.json`, dan mendaftarkan plugin di `lib.rs`. Setelah itu, aktifkan driver SQLite:
```powershell
cd src-tauri
cargo add tauri-plugin-sql --features sqlite
cd ..
```

### 2. Plugin Dialog (untuk "pilih file" saat import Excel/CSV)
```powershell
npm run tauri add dialog
```

### 3. Plugin FS (baca/tulis file & folder, untuk manajemen arsip)
```powershell
npm run tauri add fs
```

### 4. Plugin Opener (untuk tombol "Lihat Dokumen" — buka file/URL pakai aplikasi default OS)
```powershell
npm run tauri add opener
```

Setelah keempatnya terpasang, buka `src-tauri/src/lib.rs` — isinya akan terlihat seperti ini (contoh, urutan `.plugin(...)` boleh berbeda):

```rust
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

**Ini adalah satu-satunya "kode Rust" yang benar-benar Anda lihat/sentuh di seluruh proyek MVP.** Tidak perlu dipahami baris per baris seperti belajar Rust — cukup tahu: "ini daftar kemampuan native yang diaktifkan".

### 5. Atur izin di `capabilities/default.json`
Tauri v2 mewajibkan setiap plugin dieksplisitkan izinnya (bagian dari model keamanan yang kita bahas di 02_ARCHITECTURE_PROPOSAL.md). Contoh isi `src-tauri/capabilities/default.json` setelah 4 plugin di atas ditambahkan (biasanya sudah otomatis ter-update oleh `tauri add`, tapi verifikasi):

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "sql:default",
    "sql:allow-execute",
    "sql:allow-select",
    "dialog:default",
    "fs:default",
    "fs:allow-read-text-file",
    "fs:allow-write-text-file",
    "fs:allow-mkdir",
    "opener:default"
  ]
}
```

### 6. Paket frontend tambahan
```powershell
npm install zustand @tanstack/react-query @tanstack/react-table react-hook-form zod @hookform/resolvers exceljs papaparse
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

**Khusus Tailwind CSS:** sejak versi 4, Tailwind **tidak lagi punya CLI `init`** — jangan jalankan `npx tailwindcss init -p`, itu akan gagal dengan pesan "could not determine executable to run". Cara resmi sekarang untuk project berbasis Vite (seperti scaffold Tauri+React kita) adalah lewat plugin Vite:

```powershell
npm install tailwindcss @tailwindcss/vite
```

Edit `vite.config.ts`:
```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

Edit `src/App.css` (atau `src/index.css`, sesuai file CSS utama yang di-import di `main.tsx`) — hapus isinya, ganti dengan satu baris:
```css
@import "tailwindcss";
```

Tidak perlu `tailwind.config.js` untuk konfigurasi dasar (Tailwind v4 memakai "CSS-first configuration" — kustomisasi tema nanti dilakukan lewat blok `@theme` di file CSS ini, bukan file JS terpisah).

**Catatan soal ORM/query builder:** untuk tahap awal (Fase 1–4), kita **tidak langsung pakai Kysely**, supaya kurva belajar tetap rendah. Kita mulai dengan pola repository sederhana: fungsi TypeScript berisi SQL berparameter langsung lewat `@tauri-apps/plugin-sql` (`db.select(...)`, `db.execute(...)`). Ini lebih transparan untuk dipelajari di awal. Kysely bisa ditambahkan belakangan sebagai peningkatan type-safety kalau memang terasa perlu — dicatat sebagai opsi P2, bukan blocker MVP.

---

## F. Contoh Konkret: Query Pertama (End-to-End)

Untuk memastikan semua nyambung, contoh minimal koneksi DB dari React:

`src/lib/db.ts`
```ts
import Database from "@tauri-apps/plugin-sql";

let dbInstance: Database | null = null;

export async function getDb() {
  if (!dbInstance) {
    // file db akan dibuat otomatis di folder data aplikasi
    dbInstance = await Database.load("sqlite:archizin.db");
  }
  return dbInstance;
}
```

`src/modules/permit-types/repository.ts`
```ts
import { getDb } from "../../lib/db";

export interface PermitType {
  id: number;
  code: string;
  name: string;
  is_active: number;
}

export async function listPermitTypes(): Promise<PermitType[]> {
  const db = await getDb();
  return db.select<PermitType[]>(
    "SELECT id, code, name, is_active FROM permit_types WHERE is_active = 1 ORDER BY name"
  );
}

export async function createPermitType(code: string, name: string) {
  const db = await getDb();
  await db.execute(
    "INSERT INTO permit_types (code, name, is_active) VALUES ($1, $2, 1)",
    [code, name]
  );
}
```

Dipanggil dari komponen React persis seperti memanggil REST API biasa — tidak ada Rust yang perlu disentuh untuk menambah tabel/fitur baru seperti ini.

---

## G. Command Cheat Sheet

Jalankan semua dari **root folder project** (`archizin/`), di PowerShell/terminal VS Code.

| Perintah | Kegunaan |
|---|---|
| `npm run tauri dev` | Jalankan aplikasi mode development (hot reload) |
| `npm run tauri build` | Build installer produksi (`.msi`/`.exe`) untuk Windows |
| `npm run tauri add <plugin>` | Pasang plugin resmi baru (mis. `npm run tauri add fs`) |
| `npm run tauri icon path/ke/logo.png` | Generate semua ukuran ikon aplikasi dari 1 file |
| `npm test` (setelah setup Vitest) | Jalankan unit test TypeScript |
| `npx tsc --noEmit` | Cek error TypeScript tanpa build |
| `npx eslint src` | Lint kode frontend |
| `cargo build` (di dalam `src-tauri/`) | Compile bagian Rust saja (jarang perlu manual) |
| `cargo test` (di dalam `src-tauri/`) | Jalankan test Rust (di MVP ini nyaris tidak ada, karena logic ada di TS) |

---

## H. Setup Testing (Vitest)

`package.json` — tambahkan script:
```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

`vitest.config.ts`
```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
  },
});
```

Contoh test pertama, `src/modules/permit-types/repository.test.ts` (menguji logic murni dulu, bukan DB asli — test terhadap DB nyata masuk kategori integration test di Fase 12):
```ts
import { describe, it, expect } from "vitest";

function validatePermitTypeCode(code: string) {
  return /^[A-Z0-9_]{2,20}$/.test(code);
}

describe("validatePermitTypeCode", () => {
  it("menerima kode valid", () => {
    expect(validatePermitTypeCode("PBG")).toBe(true);
  });
  it("menolak kode dengan spasi", () => {
    expect(validatePermitTypeCode("PBG BARU")).toBe(false);
  });
});
```

Jalankan: `npm test`

---

## I. Build Installer Produksi

```powershell
npm run tauri build
```
Output installer ada di: `src-tauri/target/release/bundle/msi/` (dan/atau `nsis/`). File inilah yang dikirim ke PC pengguna akhir — mereka tinggal double-click, tidak perlu install Node/Rust apa pun.

---

## J. Ringkasan Alur Kerja Harian Anda

1. Buka VS Code di folder `archizin/`
2. Terminal: `npm run tauri dev` (biarkan berjalan)
3. Edit file di `src/` — simpan — jendela aplikasi otomatis reload
4. Kalau butuh kemampuan native baru yang plugin resminya belum ada → beri tahu saya dulu sebelum menambah dependency baru (sesuai aturan di brief: jangan pakai package yang tidak diverifikasi)
5. `src-tauri/` praktis "diam" — hanya disentuh saat menambah plugin baru (`npm run tauri add ...`)

Dengan alur ini, pengalaman development Anda **terasa hampir 100% seperti membangun web app React**, hanya dengan hasil akhir aplikasi desktop native yang ringan.
