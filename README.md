# E-Perpus NusaPustaka

Aplikasi web sederhana untuk pencatatan katalog buku, data anggota, dan transaksi peminjaman maupun pengembalian buku menggunakan Node.js dan Express. Untuk lokal memakai MySQL Laragon, sedangkan versi online memakai PostgreSQL (Neon) di Vercel.

## Fitur

- Tambah, edit, hapus, cari, dan filter kategori katalog buku beserta unggah sampul
- Kelola data anggota perpustakaan (status aktif dan nonaktif)
- Pencatatan peminjaman dan pengembalian buku dengan hitungan denda keterlambatan Rp 1.000/hari
- Tampilan responsif untuk desktop maupun HP dengan pilihan mode terang dan gelap

## Menjalankan di Lokal

1. Pastikan MySQL Laragon sudah aktif.
2. Salin `.env.example` menjadi `.env`, lalu sesuaikan user dan password database lokal.
3. Jalankan perintah berikut:

```bash
npm install
npm start
```

Buka `http://localhost:3000` di browser.

## Akun Demo

- Admin/Pustakawan: `admin@eperpus.id` / `admin123`
- Anggota: `raka.pratama@kampus.ac.id` / `anggota123`

Pengguna baru juga dapat mendaftar sendiri sebagai Anggota lewat tombol **Masuk**.

## Demo

https://nusapustaka-eperpus.vercel.app
