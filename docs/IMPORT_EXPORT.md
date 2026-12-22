# Impor dan ekspor

Tanggal 22 Desember 2026 · Commit acuan `4939f3d` · Pemilik pengembang
Sumber bukti — `src/modules/imports/{parser,validator,service}.ts`, `src/modules/exports/` dan halaman Data Perizinan serta Rekapitulasi.

## Menyiapkan data

ADMIN dan OPERATOR dapat mengimpor CSV atau XLSX. Gunakan baris pertama sebagai header dan lembar pertama Excel. Batas parser 10.000 baris data per impor. Contoh CSV sintetis berikut memerlukan jenis dan status default yang sesuai serta tambahan field wajib bila ada.

```csv
Nomor Izin,Nama Pemohon,Tanggal Terbit,Tanggal Berakhir
UJI-001,Pemohon Uji,2026-01-01,2026-12-31
```

| Target pemetaan | Validasi |
|---|---|
| `nomor_izin`, `nama_pemohon` | Keduanya wajib. |
| `permit_type`, `status` | Pilih default atau isi kode atau nama jenis dan kode atau label status yang dikenal. |
| `nama_usaha`, `keterangan` | Teks opsional. |
| `tanggal_dokumen`, `tanggal_terbit`, `tanggal_mulai_berlaku`, `tanggal_berakhir` | Kalender valid YYYY-MM-DD, DD/MM/YYYY atau DD-MM-YYYY. Akhir tidak boleh mendahului terbit. |
| Field dinamis `cf:<id>` | Ikuti kewajiban dan tipe per jenis. Gunakan Ya/Tidak untuk boolean. Cocokkan nilai atau label opsi. Pisahkan pilihan jamak dengan titik koma. |

## Memproses batch

Periksa pratinjau **Impor Data**. Cocokkan saran header dengan field tujuan, termasuk label atau kunci field dinamis. Abaikan kolom yang tidak diperlukan. Tinjau kesalahan per baris, koreksi data dan cocokkan ringkasan hasil dengan sumber. Pembatalan melalui `undoImport` melakukan soft delete atas izin aktif dalam batch. Periksa dampak sebelum membatalkan.

## Ekspor

Semua peran dapat memilih Excel, CSV atau PDF dari Data Perizinan dengan filter aktif atau dari tabel Rekapitulasi berisi hasil. Pilih tujuan lokal. Periksa jumlah dan isi hasil sebelum membagikan sesuai [panduan keamanan](SECURITY.md).

## Riwayat dokumen

- 22 Desember 2026 — Dokumentasikan format masukan, validasi dan arti pembatalan.
