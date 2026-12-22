# Antarmuka ArchIzin

Tanggal 22 Desember 2026 · Commit acuan `b248a2c` · Pemilik pengembang
Sumber bukti — `src/App.tsx`, `src/routes/guards.tsx`, `src/layouts/AppLayout.tsx`, `src/index.css`, `src/lib/permissions.ts` dan DoD.

## Inventaris halaman dan rute

Saat boot, `SetupAdminPage` lalu `SetupStoragePage` dapat muncul sebelum `HashRouter`. Di dalam `AppLayout`, `ProtectedRoute` mengarahkan sesi kosong ke login. `PermissionRoute` menampilkan peringatan jika `can()` menolak aksi. Semua = ADMIN, OPERATOR, VIEWER. Staf = ADMIN dan OPERATOR. Kolom terakhir menunjukkan entri langsung `navItems` yang juga disaring oleh `can()`.

| Path | Komponen | Akses dan aksi PermissionRoute | Menu |
|---|---|---|---|
| `/login` | LoginPage | Tanpa sesi, sesi aktif ke `/` | — |
| `/` | DashboardPage | Semua | Dashboard (`record:read`) |
| `/rekap` | RekapPage | Semua | Rekapitulasi (`record:read`) |
| `/import` | ImportPage | Staf · `import:run` | Impor Data |
| `/audit-log` | AuditLogPage | Staf · `audit:view` | Log Aktivitas |
| `/backup` | BackupPage | ADMIN · `backup:manage` | Backup & Restore |
| `/jenis-izin` | PermitTypesPage | Staf · `permit_type:manage` | Jenis Perizinan |
| `/jenis-izin/:id` | PermitTypeDetailPage | Staf · `permit_type:manage` | — |
| `/permit-records` | PermitRecordsPage | Semua | Data Perizinan (`record:read`) |
| `/permit-records/new` | PermitRecordFormPage | Staf · `record:create` | — |
| `/permit-records/:id/edit` | PermitRecordFormPage | Staf · `record:update` | — |
| `/permit-records/:id` | PermitRecordDetailPage | Semua | — |
| `*` | Navigate | Alihkan ke `/` | — |

## Tata letak dan komponen bersama

- `AppLayout` menempatkan navigasi di atas konten pada layar sempit. Menu/Tutup memakai `aria-expanded` dan menutup saat tautan dipilih. Mulai `md` (48rem, 768px pada dasar 16px menurut tema Tailwind), navigasi menjadi sidebar sticky dan selalu terlihat.
- `PermitRecordsTable` dan `PermitTypesPage` menampilkan kartu di bawah `md` dan tabel dengan gulir horizontal mulai `md`. Jangan menganggap semua tabel berpola sama. Padding `panel` menjadi 1.5rem mulai 640px. Periksa [lebar uji](assets/screenshots/README.md).
- Gunakan `Pagination` dari `src/components` untuk halaman aktif, total halaman dan perubahan halaman. Pertahankan filter saat berpindah halaman. Periksa tombol kembali dan fokus keyboard.

## Sistem desain dan interaksi

Gunakan `paper` dan `paper-raised` untuk latar, `ink` dan `ink-muted` untuk teks, `line` untuk pemisah, `accent` untuk penekanan dan `danger` untuk tindakan berisiko. Kelompokkan isi melalui `panel`, `section-title`, `item-row` dan `data-code`. Tandai navigasi aktif dengan `nav-item-active` pada `nav-item`.

Pasangkan `field-label` dengan `field-input`. Pilih `btn-primary` untuk aksi utama, `btn-secondary` untuk alternatif, `btn-danger` untuk hapus, `btn-text` untuk aksi ringan dan `btn-sm` untuk ukuran ringkas. Tunggu `confirm` dari `@tauri-apps/plugin-dialog` sebelum mutasi berisiko. Batal harus mempertahankan data.

| Keadaan wajib | Yang diperiksa |
|---|---|
| Memuat | Beri umpan balik dan cegah submit ganda. |
| Kosong | Bedakan belum ada data dari filter tanpa hasil. |
| Error | Tampilkan pesan yang dapat ditindaklanjuti tanpa membocorkan data. |
| Berhasil | Perbarui isi dan pastikan aksi sesuai peran. |

Ini kriteria tinjauan. Belum diverifikasi: hasil visual pada perangkat Windows.

## Riwayat dokumen

- 22 Desember 2026 — Petakan rute, guard, menu, komponen dan perubahan tata letak.
