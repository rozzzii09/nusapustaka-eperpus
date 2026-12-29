'use strict';

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { Pool: PgPool, types: pgTypes } = require('pg');
const { hashPassword } = require('./auth');

// Pastikan DATE Postgres dikembalikan persis 'YYYY-MM-DD' tanpa geser zona waktu UTC
pgTypes.setTypeParser(1082, (v) => v);
// Pastikan BIGINT / COUNT(*) Postgres dikembalikan sebagai Number
pgTypes.setTypeParser(20, (v) => Number(v));

const PG_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
const IS_POSTGRES = /^postgres(ql)?:\/\//i.test(PG_URL);

const DB_CONFIG = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'db_eperpus',
};

let mysqlPool = null;
let pgPool = null;
let initPromise = null;

function isLocalHost(host) {
  return host === '127.0.0.1' || host === 'localhost' || host === '::1';
}

function getMysqlSslOption() {
  if (process.env.DB_SSL === 'false') return undefined;
  if (process.env.DB_SSL === 'true' || !isLocalHost(DB_CONFIG.host)) {
    return { minVersion: 'TLSv1.2', rejectUnauthorized: false };
  }
  return undefined;
}

function getDriverName() {
  return IS_POSTGRES ? 'PostgreSQL (Cloud Neon)' : 'MySQL';
}

function getDbLabel() {
  if (IS_POSTGRES) {
    try {
      const u = new URL(PG_URL);
      return u.pathname.replace(/^\//, '') || 'neondb';
    } catch {
      return 'cloud-postgres';
    }
  }
  return DB_CONFIG.database;
}

function getPool() {
  if (IS_POSTGRES) {
    if (!pgPool) {
      pgPool = new PgPool({
        connectionString: PG_URL,
        max: 5,
        ssl: { rejectUnauthorized: false },
      });
    }
    return pgPool;
  }

  if (!mysqlPool) {
    mysqlPool = mysql.createPool({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password,
      database: DB_CONFIG.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      dateStrings: true,
      charset: 'utf8mb4',
      ssl: getMysqlSslOption(),
    });
  }
  return mysqlPool;
}

function toPgSql(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

function makePgExecutor(client) {
  return {
    async query(sql, params = []) {
      const pgSql = params.length > 0 ? toPgSql(sql) : sql;
      const res = await client.query(pgSql, params);
      return [res.rows];
    },
    async execute(sql, params = []) {
      let pgSql = toPgSql(sql).trim();
      const isInsert = /^\s*INSERT\s+INTO\b/i.test(pgSql);
      const isSelect = /^\s*SELECT\b/i.test(pgSql);
      if (isInsert && !/\bRETURNING\b/i.test(pgSql)) {
        pgSql = pgSql.replace(/;?\s*$/, ' RETURNING id');
      }
      const res = await client.query(pgSql, params);
      if (isSelect) {
        return [res.rows];
      }
      const insertId = isInsert && res.rows[0]?.id !== undefined ? Number(res.rows[0].id) : 0;
      return [{ insertId, affectedRows: res.rowCount || 0 }];
    },
  };
}

async function query(sql, params = []) {
  if (IS_POSTGRES) {
    return makePgExecutor(getPool()).query(sql, params);
  }
  return getPool().query(sql, params);
}

async function execute(sql, params = []) {
  if (IS_POSTGRES) {
    return makePgExecutor(getPool()).execute(sql, params);
  }
  return getPool().execute(sql, params);
}

async function withTransaction(fn) {
  if (IS_POSTGRES) {
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      const result = await fn(makePgExecutor(client));
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const tx = {
      query: (sql, params = []) => conn.query(sql, params),
      execute: (sql, params = []) => conn.execute(sql, params),
    };
    const result = await fn(tx);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/* ---------- Schema & Seed Postgres (Cloud Neon) ---------- */
async function initPostgres() {
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS buku (
      id SERIAL PRIMARY KEY,
      kode_buku VARCHAR(25) NOT NULL UNIQUE,
      judul VARCHAR(200) NOT NULL,
      penulis VARCHAR(150) NOT NULL,
      penerbit VARCHAR(150) NOT NULL DEFAULT '',
      tahun_terbit INTEGER NOT NULL,
      isbn VARCHAR(35) NOT NULL DEFAULT '',
      kategori VARCHAR(80) NOT NULL,
      stok_total INTEGER NOT NULL DEFAULT 1,
      stok_tersedia INTEGER NOT NULL DEFAULT 1,
      lokasi_rak VARCHAR(40) NOT NULL DEFAULT 'Rak A-01',
      deskripsi TEXT,
      warna_sampul VARCHAR(20) NOT NULL DEFAULT 'indigo',
      sampul_url TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS anggota (
      id SERIAL PRIMARY KEY,
      kode_anggota VARCHAR(25) NOT NULL UNIQUE,
      nama VARCHAR(150) NOT NULL,
      email VARCHAR(150) NOT NULL,
      telepon VARCHAR(30) NOT NULL DEFAULT '',
      instansi VARCHAR(120) NOT NULL DEFAULT '',
      status VARCHAR(20) NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'nonaktif')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS peminjaman (
      id SERIAL PRIMARY KEY,
      kode_pinjam VARCHAR(30) NOT NULL UNIQUE,
      buku_id INTEGER NOT NULL REFERENCES buku(id) ON DELETE CASCADE,
      anggota_id INTEGER NOT NULL REFERENCES anggota(id) ON DELETE CASCADE,
      tanggal_pinjam DATE NOT NULL,
      tanggal_jatuh_tempo DATE NOT NULL,
      tanggal_kembali DATE DEFAULT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'dipinjam' CHECK (status IN ('dipinjam', 'dikembalikan')),
      denda INTEGER NOT NULL DEFAULT 0,
      catatan VARCHAR(255) NOT NULL DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const countRes = await pool.query('SELECT COUNT(*) AS cnt FROM buku');
  if (Number(countRes.rows[0]?.cnt || 0) === 0) {
    await pool.query(`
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
      ('BK-2026-010', 'Kosmos', 'Carl Sagan', 'KPG', 2016, '978-602-424-224-4', 'Sains & Matematika', 4, 4, 'Rak F-02', 'Eksplorasi puitis tentang asal-usul alam semesta, bintang, galaksi, dan perjalanan sains manusia sepanjang sejarah. Menghubungkan astronomi dengan rasa ingin tahu dan kemanusiaan.', 'indigo', '')
      ON CONFLICT (kode_buku) DO NOTHING;

      INSERT INTO anggota (kode_anggota, nama, email, telepon, instansi, status) VALUES
      ('AGT-2026-001', 'Raka Pratama Putra', 'raka.pratama@kampus.ac.id', '0812-3456-7801', 'Teknik Informatika', 'aktif'),
      ('AGT-2026-002', 'Nabila Aulia Rahma', 'nabila.aulia@kampus.ac.id', '0813-4567-8902', 'Sistem Informasi', 'aktif'),
      ('AGT-2026-003', 'Dimas Arya Saputra', 'dimas.arya@kampus.ac.id', '0856-7890-1203', 'Ilmu Komputer', 'aktif'),
      ('AGT-2026-004', 'Siti Sarah Azzahra', 'siti.sarah@kampus.ac.id', '0821-2345-6704', 'Desain Komunikasi Visual', 'aktif'),
      ('AGT-2026-005', 'Fajar Nugroho', 'fajar.nugroho@kampus.ac.id', '0878-3456-7805', 'Manajemen Bisnis', 'aktif'),
      ('AGT-2026-006', 'Putri Lestari', 'putri.lestari@kampus.ac.id', '0819-8765-4306', 'Teknik Elektro', 'nonaktif')
      ON CONFLICT (kode_anggota) DO NOTHING;

      INSERT INTO peminjaman (kode_pinjam, buku_id, anggota_id, tanggal_pinjam, tanggal_jatuh_tempo, tanggal_kembali, status, denda, catatan) VALUES
      ('PJM-2026-001', (SELECT id FROM buku WHERE kode_buku='BK-2026-002'), (SELECT id FROM anggota WHERE kode_anggota='AGT-2026-001'), CURRENT_DATE - 3, CURRENT_DATE + 4, NULL, 'dipinjam', 0, 'Untuk referensi mata kuliah Rekayasa Perangkat Lunak.'),
      ('PJM-2026-002', (SELECT id FROM buku WHERE kode_buku='BK-2026-009'), (SELECT id FROM anggota WHERE kode_anggota='AGT-2026-004'), CURRENT_DATE - 2, CURRENT_DATE + 5, NULL, 'dipinjam', 0, 'Dipinjam untuk studi kasus proyek UI/UX.'),
      ('PJM-2026-003', (SELECT id FROM buku WHERE kode_buku='BK-2026-005'), (SELECT id FROM anggota WHERE kode_anggota='AGT-2026-003'), CURRENT_DATE - 11, CURRENT_DATE - 4, NULL, 'dipinjam', 0, 'Sedang digunakan untuk penyusunan bab 2 skripsi.'),
      ('PJM-2026-004', (SELECT id FROM buku WHERE kode_buku='BK-2026-001'), (SELECT id FROM anggota WHERE kode_anggota='AGT-2026-002'), CURRENT_DATE - 14, CURRENT_DATE - 7, CURRENT_DATE - 8, 'dikembalikan', 0, 'Dikembalikan tepat waktu dalam kondisi sangat baik.'),
      ('PJM-2026-005', (SELECT id FROM buku WHERE kode_buku='BK-2026-004'), (SELECT id FROM anggota WHERE kode_anggota='AGT-2026-005'), CURRENT_DATE - 16, CURRENT_DATE - 9, CURRENT_DATE - 7, 'dikembalikan', 2000, 'Terlambat 2 hari, denda telah dilunasi.')
      ON CONFLICT (kode_pinjam) DO NOTHING;

      UPDATE buku b
      SET stok_tersedia = GREATEST(0, b.stok_total - (
        SELECT COUNT(*) FROM peminjaman p WHERE p.buku_id = b.id AND p.status = 'dipinjam'
      ));
    `);
    console.log('[DB] Cloud PostgreSQL (Neon) berhasil diinisialisasi & diisi data awal.');
  }

  // Migrasi idempoten tabel users (tetap jalan walau tabel buku sudah ada)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      nama VARCHAR(150) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'anggota' CHECK (role IN ('admin', 'anggota')),
      anggota_id INTEGER DEFAULT NULL REFERENCES anggota(id) ON DELETE SET NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const userCnt = await pool.query('SELECT COUNT(*) AS cnt FROM users');
  if (Number(userCnt.rows[0]?.cnt || 0) === 0) {
    const adminHash = hashPassword('admin123');
    const memberHash = hashPassword('anggota123');
    const raka = await pool.query("SELECT id FROM anggota WHERE kode_anggota = 'AGT-2026-001' LIMIT 1");
    const nabila = await pool.query("SELECT id FROM anggota WHERE kode_anggota = 'AGT-2026-002' LIMIT 1");
    await pool.query(
      `INSERT INTO users (nama, email, password_hash, role, anggota_id) VALUES
       ($1, $2, $3, 'admin', NULL),
       ($4, $5, $6, 'anggota', $7),
       ($8, $9, $10, 'anggota', $11)
       ON CONFLICT (email) DO NOTHING`,
      [
        'Admin Pustakawan', 'admin@eperpus.id', adminHash,
        'Raka Pratama Putra', 'raka.pratama@kampus.ac.id', memberHash, raka.rows[0]?.id || null,
        'Nabila Aulia Rahma', 'nabila.aulia@kampus.ac.id', memberHash, nabila.rows[0]?.id || null,
      ]
    );
    console.log('[DB] Akun default users (admin & 2 anggota) berhasil dibuat di Cloud PostgreSQL.');
  }
}

/* ---------- Schema & Seed MySQL (Laragon / Cloud MySQL) ---------- */
async function initMysql() {
  const safeDbName = DB_CONFIG.database.replace(/[^a-zA-Z0-9_]/g, '');
  const ssl = getMysqlSslOption();
  let conn;

  try {
    conn = await mysql.createConnection({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password,
      database: safeDbName,
      multipleStatements: true,
      charset: 'utf8mb4',
      ssl,
    });
  } catch (err) {
    if (err.code === 'ER_BAD_DB_ERROR') {
      const setupConn = await mysql.createConnection({
        host: DB_CONFIG.host,
        port: DB_CONFIG.port,
        user: DB_CONFIG.user,
        password: DB_CONFIG.password,
        multipleStatements: true,
        charset: 'utf8mb4',
        ssl,
      });
      await setupConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${safeDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
      );
      await setupConn.end();

      conn = await mysql.createConnection({
        host: DB_CONFIG.host,
        port: DB_CONFIG.port,
        user: DB_CONFIG.user,
        password: DB_CONFIG.password,
        database: safeDbName,
        multipleStatements: true,
        charset: 'utf8mb4',
        ssl,
      });
    } else {
      throw err;
    }
  }

  try {
    const [tables] = await conn.query("SHOW TABLES LIKE 'buku'");
    if (tables.length === 0) {
      const sqlPath = path.join(__dirname, '..', 'database', 'db_eperpus.sql');
      if (!fs.existsSync(sqlPath)) {
        throw new Error('File schema database tidak ditemukan: database/db_eperpus.sql');
      }
      let sql = fs.readFileSync(sqlPath, 'utf8');
      // Hapus CREATE DATABASE & USE agar kompatibel dengan nama DB custom di cloud
      sql = sql
        .replace(/CREATE\s+DATABASE[\s\S]*?;/i, '')
        .replace(/USE\s+`?[^;\s`]+`?\s*;/i, '');
      await conn.query(sql);
      console.log(`[DB] Database MySQL "${safeDbName}" berhasil dibuat & diisi data awal.`);
    }

    // Migrasi idempoten tabel users (tetap jalan walau tabel buku sudah ada)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nama VARCHAR(150) NOT NULL,
        email VARCHAR(150) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('admin', 'anggota') NOT NULL DEFAULT 'anggota',
        anggota_id INT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_users_anggota FOREIGN KEY (anggota_id) REFERENCES anggota(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const [userCntRows] = await conn.query('SELECT COUNT(*) AS cnt FROM users');
    if (Number(userCntRows[0]?.cnt || 0) === 0) {
      const adminHash = hashPassword('admin123');
      const memberHash = hashPassword('anggota123');
      const [rakaRows] = await conn.query("SELECT id FROM anggota WHERE kode_anggota = 'AGT-2026-001' LIMIT 1");
      const [nabilaRows] = await conn.query("SELECT id FROM anggota WHERE kode_anggota = 'AGT-2026-002' LIMIT 1");
      await conn.execute(
        `INSERT IGNORE INTO users (nama, email, password_hash, role, anggota_id) VALUES
         (?, ?, ?, 'admin', NULL),
         (?, ?, ?, 'anggota', ?),
         (?, ?, ?, 'anggota', ?)`,
        [
          'Admin Pustakawan', 'admin@eperpus.id', adminHash,
          'Raka Pratama Putra', 'raka.pratama@kampus.ac.id', memberHash, rakaRows[0]?.id || null,
          'Nabila Aulia Rahma', 'nabila.aulia@kampus.ac.id', memberHash, nabilaRows[0]?.id || null,
        ]
      );
      console.log('[DB] Akun default users (admin & 2 anggota) berhasil dibuat di MySQL.');
    }
  } finally {
    await conn.end();
  }

  await getPool().query('SELECT 1');
}

async function initDatabase() {
  if (IS_POSTGRES) {
    await initPostgres();
  } else {
    await initMysql();
  }
}

async function ensureDatabase() {
  if (!initPromise) {
    initPromise = initDatabase().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

/**
 * Menyinkronkan kolom stok_tersedia pada tabel buku berdasarkan jumlah peminjaman aktif.
 */
async function syncBookStock(executor, bukuId) {
  const id = Number(bukuId || 0);
  if (id <= 0) return;
  await executor.execute(
    `UPDATE buku
     SET stok_tersedia = GREATEST(0, stok_total - (
       SELECT COUNT(*)
       FROM (SELECT id, buku_id, status FROM peminjaman) AS p
       WHERE p.buku_id = ? AND p.status = 'dipinjam'
     ))
     WHERE id = ?`,
    [id, id]
  );
}

/**
 * Mengembalikan tanggal hari ini dalam zona waktu Asia/Jakarta ('YYYY-MM-DD').
 */
function todayWIB() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

module.exports = {
  DB_CONFIG,
  IS_POSTGRES,
  getDriverName,
  getDbLabel,
  getPool,
  query,
  execute,
  withTransaction,
  initDatabase,
  ensureDatabase,
  syncBookStock,
  todayWIB,
};
