-- ==========================================================
-- roziE-perpus - Database Schema & Seed Data
-- Engine: MySQL 8.0+ / MariaDB (Laragon)
-- Charset: utf8mb4_unicode_ci
-- ==========================================================

CREATE DATABASE IF NOT EXISTS db_eperpus
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE db_eperpus;

DROP TABLE IF EXISTS peminjaman;
DROP TABLE IF EXISTS buku_pdf;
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
  konten_ebook MEDIUMTEXT,
  pdf_url VARCHAR(500) NOT NULL DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- Tabel: buku_pdf (file PDF isi e-book per buku)
-- ----------------------------------------------------------
CREATE TABLE buku_pdf (
  buku_id INT PRIMARY KEY,
  file_name VARCHAR(255) NOT NULL DEFAULT 'dokumen.pdf',
  mime_type VARCHAR(80) NOT NULL DEFAULT 'application/pdf',
  file_size INT NOT NULL DEFAULT 0,
  data LONGBLOB NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_buku_pdf_buku FOREIGN KEY (buku_id) REFERENCES buku(id) ON DELETE CASCADE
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
-- Seed Data: buku (24 judul lintas 6 kategori)
-- ----------------------------------------------------------
INSERT INTO buku (kode_buku, judul, penulis, penerbit, tahun_terbit, isbn, kategori, stok_total, stok_tersedia, lokasi_rak, deskripsi, warna_sampul, sampul_url) VALUES
('BK-2026-001', 'Filosofi Teras', 'Henry Manampiring', 'Kompas', 2018, '978-602-412-518-9', 'Sejarah & Filsafat', 5, 5, 'Rak D-02', 'Pengantar filsafat Stoa untuk mengelola emosi negatif dan menjaga ketenangan mental. Ditulis ringan dengan contoh kasus kehidupan sehari-hari.', 'amber', ''),
('BK-2026-002', 'Clean Code: Panduan Kode Bersih', 'Robert C. Martin', 'Prentice Hall', 2008, '978-013-235-088-4', 'Teknologi & Pemrograman', 4, 4, 'Rak A-01', 'Panduan menulis perangkat lunak yang mudah dibaca, diuji, dan dirawat oleh tim. Membahas penamaan variabel, struktur fungsi, dan refactoring.', 'indigo', ''),
('BK-2026-003', 'Bumi Manusia', 'Pramoedya Ananta Toer', 'Lentera Dipantara', 2005, '978-979-973-123-4', 'Fiksi & Sastra', 6, 6, 'Rak B-04', 'Kisah Minke, pemuda pribumi yang menuntut keadilan di masa kolonial Hindia Belanda. Memadukan romansa, pendidikan, dan perjuangan harga diri bangsa.', 'rose', ''),
('BK-2026-004', 'Atomic Habits', 'James Clear', 'Gramedia Pustaka Utama', 2019, '978-602-063-317-6', 'Bisnis & Ekonomi', 5, 5, 'Rak C-01', 'Panduan praktis membangun kebiasaan baik lewat perubahan kecil 1 persen setiap hari. Dilengkapi empat hukum perubahan perilaku yang mudah diterapkan.', 'emerald', ''),
('BK-2026-005', 'Designing Data-Intensive Applications', 'Martin Kleppmann', 'O''Reilly Media', 2017, '978-144-937-332-0', 'Teknologi & Pemrograman', 2, 2, 'Rak A-03', 'Pembahasan mendalam tentang basis data, replikasi, partisi, dan pemrosesan stream pada sistem terdistribusi. Cocok untuk engineer yang merancang backend skala besar.', 'cyan', ''),
('BK-2026-006', 'Laut Bercerita', 'Leila S. Chudori', 'KPG (Kepustakaan Populer Gramedia)', 2017, '978-602-424-694-5', 'Fiksi & Sastra', 4, 4, 'Rak B-02', 'Novel tentang persahabatan dan kehilangan para aktivis mahasiswa menjelang Reformasi 1998. Dituturkan bergantian dari sudut pandang Biru Laut dan adiknya, Asmara Jati.', 'cyan', ''),
('BK-2026-007', 'The Psychology of Money', 'Morgan Housel', 'Baca', 2021, '978-602-648-657-8', 'Bisnis & Ekonomi', 5, 5, 'Rak C-03', 'Kumpulan 19 cerita pendek tentang cara manusia menyikapi uang, risiko, dan keputusan finansial. Menunjukkan bahwa kebiasaan baik lebih berpengaruh dari rumus rumit.', 'emerald', ''),
('BK-2026-008', 'Sapiens: Riwayat Singkat Umat Manusia', 'Yuval Noah Harari', 'KPG', 2017, '978-602-424-416-3', 'Sejarah & Filsafat', 3, 3, 'Rak D-01', 'Menelusuri sejarah Homo sapiens dari masa berburu hingga era modern lewat revolusi kognitif, pertanian, dan sains. Membahas asal-usul uang, negara, dan kerja sama manusia.', 'violet', ''),
('BK-2026-009', 'Refactoring UI', 'Adam Wathan & Steve Schoger', 'Self-Published', 2018, '978-173-294-780-1', 'Desain & Kreatif', 3, 3, 'Rak E-01', 'Panduan desain antarmuka untuk developer dan desainer. Mengulas hierarki visual, tipografi, spasi, dan pemilihan warna dengan contoh sebelum dan sesudah.', 'rose', ''),
('BK-2026-010', 'Kosmos', 'Carl Sagan', 'KPG', 2016, '978-602-424-224-4', 'Sains & Matematika', 4, 4, 'Rak F-02', 'Pengantar astronomi yang membahas asal-usul alam semesta, bintang, galaksi, dan sejarah riset sains. Disajikan dengan bahasa populer yang mudah diikuti pembaca umum.', 'indigo', ''),
('BK-2026-011', 'The Pragmatic Programmer', 'David Thomas & Andrew Hunt', 'Addison-Wesley', 2019, '978-013-595-705-9', 'Teknologi & Pemrograman', 4, 4, 'Rak A-02', 'Kumpulan kebiasaan kerja programmer dari desain kode, otomatisasi pengujian, sampai cara belajar teknologi baru. Edisi ulang tahun ke-20 dengan studi kasus modern.', 'cyan', ''),
('BK-2026-012', 'Sistem Basis Data: Konsep dan Implementasi', 'Abdul Kadir', 'Andi Offset', 2021, '978-623-011-248-5', 'Teknologi & Pemrograman', 5, 5, 'Rak A-04', 'Buku pegangan kuliah tentang pemodelan ER, normalisasi tabel, dan kueri SQL relasional. Dilengkapi latihan perancangan database untuk aplikasi web dan desktop.', 'indigo', ''),
('BK-2026-013', 'Laskar Pelangi', 'Andrea Hirata', 'Bentang Pustaka', 2005, '978-979-306-279-2', 'Fiksi & Sastra', 5, 5, 'Rak B-01', 'Kisah sepuluh anak di Belitung yang bersekolah di SD Muhammadiyah sederhana di bawah bimbingan Bu Muslimah dan Pak Harfan. Hangat, jenaka, dan penuh kisah persahabatan.', 'amber', ''),
('BK-2026-014', 'Cantik Itu Luka', 'Eka Kurniawan', 'Gramedia Pustaka Utama', 2002, '978-602-036-651-7', 'Fiksi & Sastra', 3, 3, 'Rak B-03', 'Novel berlatar sejarah Halimunda yang mengikuti perjalanan keluarga Dewi Ayu sejak akhir masa kolonial. Memadukan realisme magis dengan satire sosial Indonesia.', 'rose', ''),
('BK-2026-015', 'Zero to One', 'Peter Thiel & Blake Masters', 'Crown Business', 2014, '978-080-413-929-8', 'Bisnis & Ekonomi', 4, 4, 'Rak C-02', 'Catatan tentang cara membangun produk baru yang belum ada sebelumnya, bukan sekadar meniru kompetitor. Membahas strategi pasar, tim awal, dan pertumbuhan startup.', 'indigo', ''),
('BK-2026-016', 'The Lean Startup', 'Eric Ries', 'Crown Business', 2011, '978-030-788-789-4', 'Bisnis & Ekonomi', 4, 4, 'Rak C-04', 'Metode pengujian ide bisnis melalui produk minimum (MVP) dan siklus ukur-belajar yang cepat. Membantu tim kecil menghemat biaya sebelum memperluas skala produk.', 'emerald', ''),
('BK-2026-017', 'Madilog', 'Tan Malaka', 'Narasi', 2014, '978-979-168-334-0', 'Sejarah & Filsafat', 3, 3, 'Rak D-03', 'Gagasan Tan Malaka mengenai cara berpikir materialisme, dialektika, dan logika untuk meninggalkan tahayul. Ditulis selama masa pelarian sebagai bacaan pembebasan nalar.', 'rose', ''),
('BK-2026-018', 'Dunia Sophie', 'Jostein Gaarder', 'Mizan', 2010, '978-979-433-574-1', 'Sejarah & Filsafat', 4, 4, 'Rak D-04', 'Novel tentang seorang remaja bernama Sophie yang menerima surat misterius berisi pertanyaan filsafat. Merangkum sejarah pemikiran Barat dari Socrates hingga Sartre.', 'violet', ''),
('BK-2026-019', 'The Design of Everyday Things', 'Don Norman', 'Basic Books', 2013, '978-046-505-065-9', 'Desain & Kreatif', 3, 3, 'Rak E-02', 'Membahas alasan sebagian produk terasa intuitif dipakai sementara lainnya membingungkan pengguna. Mengenalkan konsep affordance, signifier, dan umpan balik dalam desain.', 'amber', ''),
('BK-2026-020', 'Don''t Make Me Think', 'Steve Krug', 'New Riders', 2014, '978-032-196-551-6', 'Desain & Kreatif', 4, 4, 'Rak E-03', 'Buku ringkas tentang usability web dan aplikasi seluler yang langsung pada praktik. Menjelaskan cara menguji halaman bersama pengguna asli dalam waktu singkat.', 'cyan', ''),
('BK-2026-021', 'Steal Like an Artist', 'Austin Kleon', 'Workman Publishing', 2012, '978-076-116-925-3', 'Desain & Kreatif', 4, 4, 'Rak E-04', 'Sepuluh catatan singkat tentang proses kreatif, mengumpulkan referensi, dan memulai karya tanpa menunggu sempurna. Dilengkapi ilustrasi sketsa karya penulis.', 'violet', ''),
('BK-2026-022', 'A Brief History of Time', 'Stephen Hawking', 'Bantam Books', 1988, '978-055-338-016-3', 'Sains & Matematika', 4, 4, 'Rak F-01', 'Penjelasan fisika kosmologi mengenai dentuman besar, lubang hitam, ruang, dan waktu untuk pembaca umum. Ditulis tanpa banyak persamaan matematika rumit.', 'indigo', ''),
('BK-2026-023', 'Thinking, Fast and Slow', 'Daniel Kahneman', 'Farrar Straus Giroux', 2011, '978-037-453-355-7', 'Sains & Matematika', 3, 3, 'Rak F-03', 'Mengulas dua sistem berpikir manusia, yaitu intuisi cepat dan penalaran analitis lambat. Membantu pembaca mengenali bias kognitif saat mengambil keputusan.', 'emerald', ''),
('BK-2026-024', 'The Selfish Gene', 'Richard Dawkins', 'Oxford University Press', 2016, '978-019-878-860-7', 'Sains & Matematika', 3, 3, 'Rak F-04', 'Penjelasan evolusi biologis dilihat dari sudut pandang gen dan perilaku kerja sama makhluk hidup. Memperkenalkan istilah meme dalam kajian penyebaran budaya.', 'amber', '');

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
