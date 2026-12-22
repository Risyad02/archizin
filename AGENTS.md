# Panduan agent ArchIzin

Berlaku untuk seluruh repository. Gunakan Bahasa Indonesia dalam komunikasi proyek.

## Mulai dari konteks aktual

- Baca [CLAUDE.md](CLAUDE.md), terutama §3–6, §9–10 dan §13. Periksa [ROADMAP](ROADMAP.md), [CHANGELOG](CHANGELOG.md), [DoD](DEFINITION_OF_DONE.md) §4–6 dan [alur kontribusi](CONTRIBUTING.md).
- Mulai dari [indeks sumber](docs/README.md) dan [keputusan](docs/DECISIONS.md). Gunakan [prompt audit](docs/agent/ONBOARDING_PROMPT.md) untuk peninjauan baca-saja atau [alur checkpoint](docs/agent/CHECKPOINT_WORKFLOW.md) untuk implementasi.
- Periksa branch, HEAD dan working tree. Lindungi perubahan lokal. Kerjakan satu checkpoint sesuai mandat pemilik.
- Buka file yang akan diubah dan kontrak yang dipanggil. Bila kode berbeda dari dokumen, laporkan perbedaannya dengan bukti. Nyatakan keterbatasan verifikasi.

## Saat mengerjakan checkpoint

- Ikuti alur UI → service → repository → SQLite. Validasi izin mutasi di service dan catat audit sesuai CLAUDE §3. Gunakan query berparameter.
- Gunakan migrasi baru untuk perubahan skema. Pertahankan migrasi yang telah dipakai. Jangan jalankan aplikasi atau pengujian terhadap data produksi.
- Hindari perluasan scope. Catat temuan terpisah di Register Utang sesuai izin perubahan. Jangan menghapus test yang gagal atau menyembunyikan error.
- Jaga kerahasiaan data dalam diff, output publik dan deskripsi PR. Jangan menyalin dokumen lokal ke Git tanpa persetujuan publikasi.

## Sebelum berhenti

Jalankan gate di [CONTRIBUTING.md](CONTRIBUTING.md) dan gate khusus DoD. Periksa sinkronisasi dokumen menurut DoD §2.6. Laporkan [bukti selesai](docs/templates/BUKTI_SELESAI.md), pemeriksaan yang terlewat, status Git dan risiko tersisa. Pisahkan hasil otomatis dari uji manual.

Commit dan push hanya dalam mandat pemilik. Ikuti aturan Tingkat A dan B di panduan kontribusi. Jangan mengakali batas scope token atau melakukan force push. Berhenti pada batas checkpoint yang diminta.
