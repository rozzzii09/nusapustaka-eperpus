# Panduan Pengumpulan UAS — Cloud Computing (UNWAHA)

Berdasarkan ketentuan resmi di **E-Learning `Cloud Computing` (`course/view.php?id=861`) → `Pengumpulan UAS`** (*Deadline: Sabtu, 2 Januari 2027, 23:59*):

1. Lakukan deploy projek dengan **CI/CD berbasis GitHub Actions** sebagaimana di video/panduan contoh.
2. **Copy seluruh kode `*.yml` ke Word**.
3. **Screenshot halaman GitHub Actions** (pastikan merekam proses yang **berhasil dan/atau gagal**).
4. **Berikan link web dari projek di bagian atas kode `.yml`**.

---

## Format Siap Copy ke Microsoft Word

```text
NAMA               : [Isi Nama Lengkap]
NIM                : [Isi NIM]
KELAS              : [Isi Kelas]
MATKUL             : Cloud Computing

Link Web Projek    : https://nusapustaka-eperpus.vercel.app
Health Check API   : https://nusapustaka-eperpus.vercel.app/api/health
Repository GitHub  : https://github.com/rozzzii09/nusapustaka-eperpus
```

### Kode Workflow `.github/workflows/deploy.yml`

```yaml
name: CI/CD -> Test & Deploy E-Perpus to Vercel Production

on:
  push:
    branches: [ main, development ]
  workflow_dispatch:

env:
  VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
  VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run CI check (syntax, structure & security)
        run: npm test

      - name: Install Vercel CLI
        run: npm install --global vercel@latest

      - name: Pull Vercel Environment Information
        run: vercel pull --yes --environment=production --token=${{ secrets.VERCEL_TOKEN }}

      - name: Build Project Artifacts
        run: vercel build --prod --token=${{ secrets.VERCEL_TOKEN }}

      - name: Deploy Project Artifacts to Vercel Production
        run: vercel deploy --prebuilt --prod --token=${{ secrets.VERCEL_TOKEN }}
```

---

## Daftar GitHub Secrets (Keamanan — Tanpa Hardcode Kredensial)

Pada repository GitHub → **Settings → Secrets and variables → Actions**:
- `VERCEL_ORG_ID` — ID Team/Akun Vercel (`team_...`)
- `VERCEL_PROJECT_ID` — ID Project Vercel (`prj_...`)
- `VERCEL_TOKEN` — Access Token Vercel untuk CI/CD GitHub Actions

*(File `.env`, `.env.local`, `.vercel/`, dan `node_modules/` otomatis diabaikan oleh `.gitignore` sehingga tidak ada password/kredensial yang bocor ke repository publik.)*

## Arsitektur Cloud & Dual Database
- **Frontend & Serverless API**: Vercel (`Node.js` + `Express`), live di `https://nusapustaka-eperpus.vercel.app`
- **Database Online (Production)**: Cloud PostgreSQL (**Neon Free**, region Singapura `sin1`), terhubung otomatis lewat `DATABASE_URL` dari Vercel Integration dengan auto-schema & auto-seed.
- **Database Lokal (Development)**: **MySQL Laragon** (`127.0.0.1:3306`, database `db_eperpus`).
- **CI/CD**: GitHub Actions (`.github/workflows/deploy.yml`) menjalankan `npm ci` → `npm test` → `vercel pull` → `vercel build --prod` → `vercel deploy --prebuilt --prod`.

## Screenshot untuk Dokumen Word
1. Buka tab **Actions** di repository GitHub Anda (`https://github.com/rozzzii09/nusapustaka-eperpus/actions`).
2. Screenshot **daftar workflow run** (tanda merah ❌ gagal saat secret belum dipasang dan/atau tanda hijau ✅ berhasil setelah secret terpasang).
3. Screenshot **detail log job `build-and-deploy`** (menampilkan step `Run CI check` dan `Deploy Project Artifacts to Vercel Production`).
4. Tempelkan semua screenshot di bawah kode `.yml` pada dokumen Word, lalu unggah ke Moodle `Pengumpulan UAS`.
