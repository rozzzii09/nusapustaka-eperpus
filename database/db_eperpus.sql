-- ==========================================================
-- E-Perpus (NusaPustaka) - Database Schema & Seed Data
-- Engine: MySQL 8.0+ / MariaDB (Laragon)
-- Charset: utf8mb4_unicode_ci
-- ==========================================================

CREATE DATABASE IF NOT EXISTS db_eperpus
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE db_eperpus;

DROP TABLE IF EXISTS peminjaman;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS anggota;
DROP TABLE IF EXISTS buku;

-- ----------------------------------------------------------
-- Tabel: buku
-- ----------------------------------------------------------
CREATE TABLE buku (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode_buku VARCHAR(25) NOT NULL UNIQUE,
  judul VARCHAR(200) NOT NULL,
  penulis VARCHAR(150) NOT NULL,
  penerbit VARCHAR(150) NOT NULL DEFAULT '',
  tahun_terbit SMALLINT UNSIGNED NOT NULL,
  isbn VARCHAR(35) NOT NULL DEFAULT '',
  kategori VARCHAR(80) NOT NULL,
  stok_total INT NOT NULL DEFAULT 1,
  stok_tersedia INT NOT NULL DEFAULT 1,
  lokasi_rak VARCHAR(40) NOT NULL DEFAULT 'Rak A-01',
  deskripsi TEXT,
  warna_sampul VARCHAR(20) NOT NULL DEFAULT 'indigo',
  sampul_url MEDIUMTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- Tabel: anggota
-- ----------------------------------------------------------
CREATE TABLE anggota (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode_anggota VARCHAR(25) NOT NULL UNIQUE,
  nama VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  telepon VARCHAR(30) NOT NULL DEFAULT '',
  instansi VARCHAR(120) NOT NULL DEFAULT '',
  status ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- Tabel: users (akun login 2 role: admin & anggota)
-- ----------------------------------------------------------
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'anggota') NOT NULL DEFAULT 'anggota',
  anggota_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_anggota FOREIGN KEY (anggota_id) REFERENCES anggota(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- Tabel: peminjaman
-- ----------------------------------------------------------
CREATE TABLE peminjaman (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode_pinjam VARCHAR(30) NOT NULL UNIQUE,
  buku_id INT NOT NULL,
  anggota_id INT NOT NULL,
  tanggal_pinjam DATE NOT NULL,
  tanggal_jatuh_tempo DATE NOT NULL,
  tanggal_kembali DATE DEFAULT NULL,
  status ENUM('dipinjam', 'dikembalikan') NOT NULL DEFAULT 'dipinjam',
  denda INT NOT NULL DEFAULT 0,
  catatan VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_peminjaman_buku FOREIGN KEY (buku_id) REFERENCES buku(id) ON DELETE CASCADE,
  CONSTRAINT fk_peminjaman_anggota FOREIGN KEY (anggota_id) REFERENCES anggota(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- Seed Data: buku (10 judul lintas 6 kategori)
-- ----------------------------------------------------------
INSERT INTO buku (kode_buku, judul, penulis, penerbit, tahun_terbit, isbn, kategori, stok_total, stok_tersedia, lokasi_rak, deskripsi, warna_sampul, sampul_url) VALUES
('BK-2026-001', 'Filosofi Teras', 'Henry Manampiring', 'Kompas', 2018, '978-602-412-518-9', 'Sejarah & Filsafat', 5, 5, 'Rak D-02', 'Pengantar filsafat Stoa yang relevan untuk mengelola emosi negatif dan menjaga ketenangan mental di tengah tekanan modern. Ditulis ringan dengan ilustrasi serta contoh kasus kehidupan sehari-hari.', 'amber', ''),
('BK-2026-002', 'Clean Code: Panduan Kode Bersih', 'Robert C. Martin', 'Prentice Hall', 2008, '978-013-235-088-4', 'Teknologi & Pemrograman', 4, 4, 'Rak A-01', 'Panduan klasik membangun perangkat lunak yang mudah dibaca, diuji, dan dirawat oleh tim. Membahas penamaan, struktur fungsi, refactoring, hingga prinsip kebersihan kode profesional.', 'indigo', ''),
('BK-2026-003', 'Bumi Manusia', 'Pramoedya Ananta Toer', 'Lentera Dipantara', 2005, '978-979-973-123-4', 'Fiksi & Sastra', 6, 6, 'Rak B-04', 'Kisah Minke, pemuda pribumi yang berjuang menuntut keadilan dan martabat di era kolonial Hindia Belanda. Roman sejarah monumental yang memadukan cinta, pendidikan, dan kebangkitan bangsa.', 'rose', ''),
('BK-2026-004', 'Atomic Habits', 'James Clear', 'Gramedia Pustaka Utama', 2019, '978-602-063-317-6', 'Bisnis & Ekonomi', 5, 5, 'Rak C-01', 'Kerangka praktis untuk membangun kebiasaan baik dan menghentikan kebiasaan buruk melalui perubahan kecil sebesar 1% setiap hari. Lengkap dengan empat hukum perubahan perilaku berbasis riset.', 'emerald', ''),
('BK-2026-005', 'Designing Data-Intensive Applications', 'Martin Kleppmann', 'O''Reilly Media', 2017, '978-144-937-332-0', 'Teknologi & Pemrograman', 2, 2, 'Rak A-03', 'Bedah mendalam arsitektur sistem terdistribusi modern mulai dari basis data, replikasi, partisi, hingga pemrosesan stream. Referensi wajib bagi engineer yang merancang sistem skala besar.', 'cyan', ''),
('BK-2026-006', 'Laut Bercerita', 'Leila S. Chudori', 'KPG (Kepustakaan Populer Gramedia)', 2017, '978-602-424-694-5', 'Fiksi & Sastra', 4, 4, 'Rak B-02', 'Novel menyentuh tentang persahabatan, idealisme, dan kehilangan para aktivis mahasiswa menjelang Reformasi 1998. Dituturkan melalui sudut pandang Biru Laut dan adiknya, Asmara Jati.', 'cyan', ''),
('BK-2026-007', 'The Psychology of Money', 'Morgan Housel', 'Baca', 2021, '978-602-648-657-8', 'Bisnis & Ekonomi', 5, 5, 'Rak C-03', 'Kumpulan 19 cerita pendek mengenai cara manusia memandang uang, risiko, dan kesuksesan finansial. Menunjukkan bahwa perilaku bijak jauh lebih menentukan daripada rumus rumit.', 'emerald', ''),
('BK-2026-008', 'Sapiens: Riwayat Singkat Umat Manusia', 'Yuval Noah Harari', 'KPG', 2017, '978-602-424-416-3', 'Sejarah & Filsafat', 3, 3, 'Rak D-01', 'Menelusuri perjalanan Homo sapiens dari pemburu-pengumpul hingga penguasa planet melalui revolusi kognitif, agrikultur, dan sains. Mengajak pembaca melihat ulang sejarah uang, negara, dan budaya.', 'violet', ''),
('BK-2026-009', 'Refactoring UI', 'Adam Wathan & Steve Schoger', 'Self-Published', 2018, '978-173-294-780-1', 'Desain & Kreatif', 3, 3, 'Rak E-01', 'Buku praktis desain antarmuka untuk developer dan desainer tanpa teori berbelit. Mengupas hierarki visual, tipografi, spasi, pemilihan warna, dan efek kedalaman agar UI tampak profesional.', 'rose', ''),
('BK-2026-010', 'Kosmos', 'Carl Sagan', 'KPG', 2016, '978-602-424-224-4', 'Sains & Matematika', 4, 4, 'Rak F-02', 'Eksplorasi puitis tentang asal-usul alam semesta, bintang, galaksi, dan perjalanan sains manusia sepanjang sejarah. Menghubungkan astronomi dengan rasa ingin tahu dan kemanusiaan.', 'indigo', '');

-- ----------------------------------------------------------
-- Seed Data: anggota (6 anggota, 5 aktif & 1 nonaktif)
-- ----------------------------------------------------------
INSERT INTO anggota (kode_anggota, nama, email, telepon, instansi, status) VALUES
('AGT-2026-001', 'Raka Pratama Putra', 'raka.pratama@kampus.ac.id', '0812-3456-7801', 'Teknik Informatika', 'aktif'),
('AGT-2026-002', 'Nabila Aulia Rahma', 'nabila.aulia@kampus.ac.id', '0813-4567-8902', 'Sistem Informasi', 'aktif'),
('AGT-2026-003', 'Dimas Arya Saputra', 'dimas.arya@kampus.ac.id', '0856-7890-1203', 'Ilmu Komputer', 'aktif'),
('AGT-2026-004', 'Siti Sarah Azzahra', 'siti.sarah@kampus.ac.id', '0821-2345-6704', 'Desain Komunikasi Visual', 'aktif'),
('AGT-2026-005', 'Fajar Nugroho', 'fajar.nugroho@kampus.ac.id', '0878-3456-7805', 'Manajemen Bisnis', 'aktif'),
('AGT-2026-006', 'Putri Lestari', 'putri.lestari@kampus.ac.id', '0819-8765-4306', 'Teknik Elektro', 'nonaktif');

-- ----------------------------------------------------------
-- Seed Data: peminjaman (tanggal relatif agar selalu mutakhir)
-- ----------------------------------------------------------
INSERT INTO peminjaman (kode_pinjam, buku_id, anggota_id, tanggal_pinjam, tanggal_jatuh_tempo, tanggal_kembali, status, denda, catatan) VALUES
('PJM-2026-001', 2, 1, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_ADD(CURDATE(), INTERVAL 4 DAY), NULL, 'dipinjam', 0, 'Untuk referensi mata kuliah Rekayasa Perangkat Lunak.'),
('PJM-2026-002', 9, 4, DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_ADD(CURDATE(), INTERVAL 5 DAY), NULL, 'dipinjam', 0, 'Dipinjam untuk studi kasus proyek UI/UX.'),
('PJM-2026-003', 5, 3, DATE_SUB(CURDATE(), INTERVAL 11 DAY), DATE_SUB(CURDATE(), INTERVAL 4 DAY), NULL, 'dipinjam', 0, 'Sedang digunakan untuk penyusunan bab 2 skripsi.'),
('PJM-2026-004', 1, 2, DATE_SUB(CURDATE(), INTERVAL 14 DAY), DATE_SUB(CURDATE(), INTERVAL 7 DAY), DATE_SUB(CURDATE(), INTERVAL 8 DAY), 'dikembalikan', 0, 'Dikembalikan tepat waktu dalam kondisi sangat baik.'),
('PJM-2026-005', 4, 5, DATE_SUB(CURDATE(), INTERVAL 16 DAY), DATE_SUB(CURDATE(), INTERVAL 9 DAY), DATE_SUB(CURDATE(), INTERVAL 7 DAY), 'dikembalikan', 2000, 'Terlambat 2 hari, denda telah dilunasi.');

-- Sinkronisasi stok_tersedia berdasarkan pinjaman aktif
UPDATE buku b
SET b.stok_tersedia = GREATEST(
  0,
  b.stok_total - (
    SELECT COUNT(*)
    FROM peminjaman p
    WHERE p.buku_id = b.id AND p.status = 'dipinjam'
  )
);
