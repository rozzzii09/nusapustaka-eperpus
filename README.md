# NusaPustaka • E-Perpus (Node.js + Express + Cloud SQL / MySQL)

Aplikasi **E-Perpus (Perpustakaan Digital)** modern, responsif, dan dilengkapi **CRUD lengkap** menggunakan **Node.js & Express**, mendukung **MySQL Laragon** di lokal dan **Cloud PostgreSQL (Neon)** saat di-deploy online di **Vercel**, lengkap dengan **CI/CD GitHub Actions**.

- **Live Demo:** https://nusapustaka-eperpus.vercel.app
- **Health Check API:** https://nusapustaka-eperpus.vercel.app/api/health
- **Panduan Pengumpulan UAS (Word + `.yml`):** [PANDUAN_PENGUMPULAN_UAS.md](PANDUAN_PENGUMPULAN_UAS.md)

## Fitur Utama

- **Tampilan Modern & Responsif**: Sticky glassmorphic header, Hero search (`Ctrl+K`), 4 Bento stat cards, kartu buku dengan sampul **3D tipografis** (6 tema warna + upload gambar sampul & live preview), **Dark Mode / Light Mode**, tabel responsif menjadi kartu bertumpuk di layar HP, dan navigasi bawah mobile.
- **CRUD Katalog Buku**: Tambah, detail, edit, hapus buku (guardrail tidak bisa hapus saat sedang dipinjam), pencarian, filter kategori/stok, sortir, dan mode Grid/Tabel.
- **CRUD Sirkulasi Peminjaman**: Catat pinjam (validasi stok & anggota aktif dalam transaksi SQL), **pengembalian 1-klik** dengan kalkulasi keterlambatan & denda otomatis (`Rp 1.000/hari`), edit, dan hapus transaksi.
- **CRUD Data Anggota**: Tambah, edit, hapus anggota, filter status (`Aktif`/`Nonaktif`), serta pantau jumlah pinjaman aktif.
- **Dual Database Adapter & Auto-Seed**: Lokal otomatis menggunakan **MySQL Laragon** (`db_eperpus`), produksi di Vercel otomatis menggunakan **Cloud PostgreSQL (Neon `sin1`)** via `DATABASE_URL` dengan pembuatan tabel & data awal otomatis pada startup pertama.
- **CI/CD GitHub Actions & Cloud-Ready**: Workflow [deploy.yml](.github/workflows/deploy.yml) menjalankan `npm test` (`scripts/ci-check.js`) dan deploy produksi ke Vercel secara otomatis setiap `git push`.

## Cara Menjalankan di Lokal (MySQL Laragon)

Pastikan **MySQL di Laragon sudah hidup** (`127.0.0.1:3306`, user `root`, password kosong).

```bash
npm install
npm start
```
Atau klik dua kali **`jalankan-server.bat`**, lalu buka **http://localhost:3000**.

## Struktur Folder

```text
e:\tugascomputing\
├── server.js                      # Entry point Express.js (lokal & Vercel export)
├── api/index.js                   # Vercel Serverless Function entrypoint
├── vercel.json                    # Konfigurasi rewrite & fungsi Vercel
├── package.json                   # Dependensi & script npm (start, test)
├── Dockerfile                     # Konfigurasi container Docker (bonus)
├── .env                           # Konfigurasi MySQL lokal (gitignored)
├── .env.example                   # Template environment produksi
├── .gitignore                     # Melindungi .env, .env.local, .vercel, node_modules
├── jalankan-server.bat            # Launcher cepat http://localhost:3000
├── PANDUAN_PENGUMPULAN_UAS.md     # Panduan Word + copy-paste .yml UAS
├── .github/workflows/deploy.yml   # Pipeline CI/CD GitHub Actions -> Vercel
├── config/database.js             # Dual adapter (MySQL Laragon & Cloud Postgres Neon)
├── routes/api.js                  # REST API CRUD + upload sampul multer
├── scripts/ci-check.js            # Automated CI check (npm test)
├── database/db_eperpus.sql        # Schema MySQL & data awal (10 buku, 6 anggota, 5 pinjam)
└── public/
    ├── index.html                 # Antarmuka utama & 6 modal interaktif
    ├── uploads/covers/            # Folder penyimpanan sampul upload lokal
    └── assets/
        ├── css/style.css          # Desain modern responsif & Dark Mode
        └── js/
            ├── icons.js           # Ikon SVG offline-safe
            └── app.js             # Logika frontend & integrasi REST API
```
