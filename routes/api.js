'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const db = require('../config/database');
const { DEFAULT_CATEGORIES, ALLOWED_COVER_THEMES } = require('../config/catalog-seed');
const { getBookReaderContent } = require('../config/ebook-content');
const {
  hashPassword,
  verifyPassword,
  createSessionToken,
  setSessionCookie,
  clearSessionCookie,
  attachUser,
  requireAuth,
  requireAdmin,
} = require('../config/auth');

const router = express.Router();
router.use(attachUser);

const IS_VERCEL = Boolean(process.env.VERCEL);
const DENDA_PER_HARI = Number(process.env.DENDA_PER_HARI || 1000);

const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads', 'covers');
if (!IS_VERCEL && !fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const MIME_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_PDF_BYTES = 3 * 1024 * 1024;
const MAX_COVER_BYTES = (IS_VERCEL ? 2 : 3) * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PDF_BYTES },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === 'sampul_file') {
      if (!MIME_EXT[file.mimetype]) {
        return cb(new Error('Format sampul harus berupa JPG, PNG, atau WebP.'));
      }
      return cb(null, true);
    }
    if (file.fieldname === 'pdf_file') {
      const lowerName = String(file.originalname || '').toLowerCase();
      if (file.mimetype !== 'application/pdf' && !lowerName.endsWith('.pdf')) {
        return cb(new Error('Format isi buku harus berupa file PDF (.pdf).'));
      }
      return cb(null, true);
    }
    return cb(new Error('Field upload tidak dikenali.'));
  },
});

const uploadBookFiles = upload.fields([
  { name: 'sampul_file', maxCount: 1 },
  { name: 'pdf_file', maxCount: 1 },
]);

/* -------------------- Helpers -------------------- */
function sendJson(res, success, message, data = null, status = 200) {
  return res.status(status).json({ success, message, data });
}

function isValidDate(str) {
  if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function daysBetween(earlierDate, laterDate) {
  if (!earlierDate || !laterDate) return 0;
  const [y1, m1, d1] = earlierDate.split('-').map(Number);
  const [y2, m2, d2] = laterDate.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.floor((t2 - t1) / 86400000);
}

function deleteLocalCover(url) {
  if (IS_VERCEL || !url || !url.startsWith('uploads/covers/')) return;
  const fullPath = path.join(UPLOAD_DIR, path.basename(url));
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch (_) {
      // Abaikan jika file sudah terhapus
    }
  }
}

function resolveCoverUrl(file, existingUrl = '', removeCover = false, urlInput = '') {
  if (file) {
    if (file.size > MAX_COVER_BYTES) {
      throw new Error(`Ukuran gambar sampul maksimal ${IS_VERCEL ? 2 : 3} MB.`);
    }
    deleteLocalCover(existingUrl);
    if (IS_VERCEL && file.buffer) {
      return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
    }
    if (file.buffer) {
      const ext = MIME_EXT[file.mimetype] || 'jpg';
      const rnd = crypto.randomBytes(4).toString('hex');
      const filename = `cover_${Date.now()}_${rnd}.${ext}`;
      fs.writeFileSync(path.join(UPLOAD_DIR, filename), file.buffer);
      return `uploads/covers/${filename}`;
    }
    return `uploads/covers/${file.filename}`;
  }
  if (removeCover) {
    deleteLocalCover(existingUrl);
    return '';
  }
  const trimmed = String(urlInput || '').trim();
  if (trimmed !== '') {
    const isHttp = /^https?:\/\//i.test(trimmed);
    const isLocal = trimmed.startsWith('uploads/covers/');
    const isDataImg = /^data:image\/(jpeg|png|webp);base64,/i.test(trimmed);
    if (!isHttp && !isLocal && !isDataImg) {
      throw new Error('URL sampul harus diawali http:// atau https://.');
    }
    if (trimmed !== existingUrl) {
      deleteLocalCover(existingUrl);
    }
    return trimmed;
  }
  return existingUrl;
}

function sanitizePdfFilename(name) {
  const base = path.basename(String(name || 'dokumen.pdf')).replace(/[^\w.\- ]+/g, '_').trim();
  if (!base) return 'dokumen.pdf';
  return base.toLowerCase().endsWith('.pdf') ? base.slice(0, 120) : `${base.slice(0, 115)}.pdf`;
}

function validatePdfFile(file) {
  if (!file) return;
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('Ukuran file PDF maksimal 3 MB. Untuk file lebih besar, gunakan kolom URL PDF Eksternal.');
  }
  const header = file.buffer ? file.buffer.subarray(0, 5).toString('ascii') : '';
  if (header !== '%PDF-') {
    throw new Error('File yang diunggah bukan PDF yang valid.');
  }
}

function resolvePdfUrl(urlInput = '') {
  const trimmed = String(urlInput || '').trim();
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error('URL PDF harus diawali http:// atau https://.');
  }
  return trimmed;
}

async function upsertBookPdf(bukuId, pdfFile) {
  const fileName = sanitizePdfFilename(pdfFile.originalname);
  const fileSize = pdfFile.buffer.length;
  if (db.IS_POSTGRES) {
    await db.getPool().query(
      `INSERT INTO buku_pdf (buku_id, file_name, mime_type, file_size, data, updated_at)
       VALUES ($1, $2, 'application/pdf', $3, $4, CURRENT_TIMESTAMP)
       ON CONFLICT (buku_id) DO UPDATE
       SET file_name = EXCLUDED.file_name,
           mime_type = EXCLUDED.mime_type,
           file_size = EXCLUDED.file_size,
           data = EXCLUDED.data,
           updated_at = CURRENT_TIMESTAMP`,
      [bukuId, fileName, fileSize, pdfFile.buffer]
    );
  } else {
    await db.getPool().execute(
      `INSERT INTO buku_pdf (buku_id, file_name, mime_type, file_size, data)
       VALUES (?, ?, 'application/pdf', ?, ?)
       ON DUPLICATE KEY UPDATE
         file_name = VALUES(file_name),
         mime_type = VALUES(mime_type),
         file_size = VALUES(file_size),
         data = VALUES(data),
         updated_at = CURRENT_TIMESTAMP`,
      [bukuId, fileName, fileSize, pdfFile.buffer]
    );
  }
}

async function generateCode(executor, table, column, prefix) {
  const allowedTables = ['buku', 'anggota', 'peminjaman'];
  const allowedColumns = ['kode_buku', 'kode_anggota', 'kode_pinjam'];
  if (!allowedTables.includes(table) || !allowedColumns.includes(column)) {
    throw new Error('Konfigurasi kode otomatis tidak valid.');
  }
  const [rows] = await executor.execute(
    `SELECT ${column} AS code FROM ${table} WHERE ${column} LIKE ?`,
    [`${prefix}%`]
  );
  let maxNum = 0;
  for (const row of rows) {
    const match = String(row.code || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
}

/* ==========================================================
   HEALTH CHECK (untuk monitoring Cloud Computing)
   ========================================================== */
router.get('/health', async (_req, res) => {
  try {
    await db.query('SELECT 1');
    return res.json({
      success: true,
      status: 'ok',
      runtime: `Node.js ${process.version}`,
      database: 'connected',
      db_driver: db.getDriverName(),
      db_name: db.getDbLabel(),
      uptime_seconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      status: 'error',
      database: 'disconnected',
      message: err.message,
    });
  }
});

/* ==========================================================
   AUTH (Login, Register Anggota, Logout, Me)
   ========================================================== */
router.get('/auth/me', (req, res) => {
  return sendJson(res, true, 'Status sesi.', { user: req.user });
});

router.post('/auth/login', async (req, res, next) => {
  try {
    const b = req.body || {};
    const email = String(b.email || '').trim().toLowerCase();
    const password = String(b.password || '');

    if (!email || !password) {
      return sendJson(res, false, 'Email dan password wajib diisi.', null, 400);
    }

    const [rows] = await db.execute(
      `SELECT u.id, u.nama, u.email, u.password_hash, u.role, u.anggota_id, a.status AS anggota_status
       FROM users u
       LEFT JOIN anggota a ON a.id = u.anggota_id
       WHERE LOWER(u.email) = ?
       LIMIT 1`,
      [email]
    );
    if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
      return sendJson(res, false, 'Email atau password salah.', null, 401);
    }

    const row = rows[0];
    if (row.role === 'anggota' && row.anggota_status === 'nonaktif') {
      return sendJson(res, false, 'Akun anggota Anda berstatus nonaktif. Hubungi pustakawan.', null, 403);
    }

    const user = {
      id: Number(row.id),
      nama: row.nama,
      email: row.email,
      role: row.role === 'admin' ? 'admin' : 'anggota',
      anggota_id: row.anggota_id ? Number(row.anggota_id) : null,
    };

    setSessionCookie(res, createSessionToken(user));
    return sendJson(res, true, `Selamat datang, ${user.nama}.`, { user });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/register', async (req, res, next) => {
  try {
    const b = req.body || {};
    const nama = String(b.nama || '').trim();
    const email = String(b.email || '').trim().toLowerCase();
    const instansi = String(b.instansi || '').trim();
    const telepon = String(b.telepon || '').trim();
    const password = String(b.password || '');

    if (!nama || !email || !instansi || !password) {
      return sendJson(res, false, 'Nama, email, program studi/instansi, dan password wajib diisi.', null, 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, false, 'Format alamat email tidak valid.', null, 400);
    }
    if (password.length < 6) {
      return sendJson(res, false, 'Password minimal 6 karakter.', null, 400);
    }

    const out = await db.withTransaction(async (tx) => {
      const [dup] = await tx.execute('SELECT id FROM users WHERE LOWER(email) = ?', [email]);
      if (dup.length > 0) {
        return { status: 400, message: 'Email sudah terdaftar. Silakan masuk.' };
      }

      const [existingMembers] = await tx.execute(
        'SELECT id, status FROM anggota WHERE LOWER(email) = ? LIMIT 1',
        [email]
      );
      let anggotaId;
      if (existingMembers.length > 0) {
        if (existingMembers[0].status === 'nonaktif') {
          return { status: 403, message: 'Email terdaftar sebagai anggota nonaktif. Hubungi pustakawan.' };
        }
        anggotaId = Number(existingMembers[0].id);
      } else {
        const yearNow = db.todayWIB().slice(0, 4);
        const kodeAnggota = await generateCode(tx, 'anggota', 'kode_anggota', `AGT-${yearNow}-`);
        const [insMember] = await tx.execute(
          `INSERT INTO anggota (kode_anggota, nama, email, telepon, instansi, status)
           VALUES (?, ?, ?, ?, ?, 'aktif')`,
          [kodeAnggota, nama, email, telepon, instansi]
        );
        anggotaId = Number(insMember.insertId);
      }

      const pwHash = hashPassword(password);
      const [insUser] = await tx.execute(
        `INSERT INTO users (nama, email, password_hash, role, anggota_id)
         VALUES (?, ?, ?, 'anggota', ?)`,
        [nama, email, pwHash, anggotaId]
      );

      return {
        ok: true,
        user: {
          id: Number(insUser.insertId),
          nama,
          email,
          role: 'anggota',
          anggota_id: anggotaId,
        },
      };
    });

    if (!out.ok) return sendJson(res, false, out.message, null, out.status);
    setSessionCookie(res, createSessionToken(out.user));
    return sendJson(res, true, 'Pendaftaran berhasil. Anda sudah masuk sebagai Anggota.', { user: out.user }, 201);
  } catch (err) {
    next(err);
  }
});

router.post('/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  return sendJson(res, true, 'Berhasil keluar dari akun.');
});

/* ==========================================================
   BOOTSTRAP (data disesuaikan per role: guest / anggota / admin)
   ========================================================== */
router.get('/bootstrap', async (req, res, next) => {
  try {
    const user = req.user;
    const isAdmin = user?.role === 'admin';
    const isMember = user?.role === 'anggota' && user?.anggota_id;

    const [bukuRows] = await db.query(`
      SELECT
        b.id, b.kode_buku, b.judul, b.penulis, b.penerbit, b.tahun_terbit,
        b.isbn, b.kategori, b.stok_total, b.stok_tersedia, b.lokasi_rak,
        b.deskripsi, b.warna_sampul, b.sampul_url, b.pdf_url, b.created_at, b.updated_at,
        CASE WHEN COALESCE(b.konten_ebook, '') <> '' THEN 1 ELSE 0 END AS has_custom_ebook,
        bp.file_name AS pdf_file_name,
        bp.file_size AS pdf_file_size,
        (SELECT COUNT(*) FROM peminjaman p WHERE p.buku_id = b.id AND p.status = 'dipinjam') AS sedang_dipinjam
      FROM buku b
      LEFT JOIN buku_pdf bp ON bp.buku_id = b.id
      ORDER BY b.id DESC
    `);

    const today = db.todayWIB();
    let anggota = [];
    let anggotaAktif = 0;
    let totalAnggota = 0;

    if (isAdmin) {
      const [anggotaRows] = await db.query(`
        SELECT
          a.*,
          (SELECT COUNT(*) FROM peminjaman p WHERE p.anggota_id = a.id AND p.status = 'dipinjam') AS pinjaman_aktif
        FROM anggota a
        ORDER BY a.id DESC
      `);
      totalAnggota = anggotaRows.length;
      anggota = anggotaRows.map((a) => {
        if (a.status === 'aktif') anggotaAktif++;
        return {
          ...a,
          id: Number(a.id),
          pinjaman_aktif: Number(a.pinjaman_aktif || 0),
        };
      });
    } else {
      const [cntRows] = await db.query(
        "SELECT COUNT(*) AS aktif, (SELECT COUNT(*) FROM anggota) AS total FROM anggota WHERE status = 'aktif'"
      );
      anggotaAktif = Number(cntRows[0]?.aktif || 0);
      totalAnggota = Number(cntRows[0]?.total || 0);
    }

    let rawLoans = [];
    if (isAdmin) {
      const [rows] = await db.query(`
        SELECT
          p.*,
          b.judul AS buku_judul,
          b.kode_buku AS buku_kode,
          b.penulis AS buku_penulis,
          b.warna_sampul AS buku_warna,
          b.sampul_url AS buku_sampul,
          a.nama AS anggota_nama,
          a.kode_anggota AS anggota_kode,
          a.instansi AS anggota_instansi
        FROM peminjaman p
        INNER JOIN buku b ON b.id = p.buku_id
        INNER JOIN anggota a ON a.id = p.anggota_id
        ORDER BY CASE WHEN p.status = 'dipinjam' THEN 0 ELSE 1 END, p.tanggal_jatuh_tempo ASC, p.id DESC
      `);
      rawLoans = rows;
    } else if (isMember) {
      const [rows] = await db.execute(
        `SELECT
          p.*,
          b.judul AS buku_judul,
          b.kode_buku AS buku_kode,
          b.penulis AS buku_penulis,
          b.warna_sampul AS buku_warna,
          b.sampul_url AS buku_sampul,
          a.nama AS anggota_nama,
          a.kode_anggota AS anggota_kode,
          a.instansi AS anggota_instansi
        FROM peminjaman p
        INNER JOIN buku b ON b.id = p.buku_id
        INNER JOIN anggota a ON a.id = p.anggota_id
        WHERE p.anggota_id = ?
        ORDER BY CASE WHEN p.status = 'dipinjam' THEN 0 ELSE 1 END, p.tanggal_jatuh_tempo ASC, p.id DESC`,
        [Number(user.anggota_id)]
      );
      rawLoans = rows;
    }

    let dipinjamAktif = 0;
    let terlambatAktif = 0;
    let totalDenda = 0;

    const peminjaman = rawLoans.map((row) => {
      const denda = Number(row.denda || 0);
      let hariTerlambat = 0;
      let estimasiDenda = denda;

      if (row.status === 'dipinjam') {
        dipinjamAktif++;
        hariTerlambat = Math.max(0, daysBetween(row.tanggal_jatuh_tempo, today));
        estimasiDenda = hariTerlambat * DENDA_PER_HARI;
        if (hariTerlambat > 0) terlambatAktif++;
      } else {
        hariTerlambat = row.tanggal_kembali
          ? Math.max(0, daysBetween(row.tanggal_jatuh_tempo, row.tanggal_kembali))
          : 0;
        totalDenda += denda;
      }

      return {
        ...row,
        id: Number(row.id),
        buku_id: Number(row.buku_id),
        anggota_id: Number(row.anggota_id),
        denda,
        hari_terlambat: hariTerlambat,
        estimasi_denda: estimasiDenda,
      };
    });

    if (!user) {
      const [loanSummary] = await db.query(
        "SELECT COUNT(*) AS aktif FROM peminjaman WHERE status = 'dipinjam'"
      );
      dipinjamAktif = Number(loanSummary[0]?.aktif || 0);
    }

    let totalEksemplar = 0;
    let stokTersedia = 0;
    const buku = bukuRows.map((b) => {
      const stokTotal = Number(b.stok_total || 0);
      const stokAvail = Number(b.stok_tersedia || 0);
      totalEksemplar += stokTotal;
      stokTersedia += stokAvail;
      return {
        ...b,
        id: Number(b.id),
        tahun_terbit: Number(b.tahun_terbit),
        stok_total: stokTotal,
        stok_tersedia: stokAvail,
        pdf_url: b.pdf_url || '',
        pdf_file_name: b.pdf_file_name || '',
        pdf_file_size: Number(b.pdf_file_size || 0),
        has_pdf: Boolean(b.pdf_file_name || b.pdf_url),
        has_custom_ebook: Number(b.has_custom_ebook || 0) === 1,
        sedang_dipinjam: Number(b.sedang_dipinjam || 0),
      };
    });

    return sendJson(res, true, 'Data perpustakaan berhasil dimuat.', {
      user,
      today,
      denda_per_hari: DENDA_PER_HARI,
      kategori_default: DEFAULT_CATEGORIES,
      stats: {
        total_judul: buku.length,
        total_eksemplar: totalEksemplar,
        stok_tersedia: stokTersedia,
        dipinjam_aktif: dipinjamAktif,
        terlambat_aktif: terlambatAktif,
        anggota_aktif: anggotaAktif,
        total_anggota: totalAnggota,
        total_denda: totalDenda,
      },
      buku,
      anggota,
      peminjaman,
    });
  } catch (err) {
    next(err);
  }
});

/* ==========================================================
   READ E-BOOK & STREAM PDF (publik: bisa dibuka di HP & desktop)
   ========================================================== */
router.get('/buku/:id/pdf', async (req, res, next) => {
  try {
    const id = Number(req.params.id || 0);
    if (!Number.isInteger(id) || id <= 0) {
      return sendJson(res, false, 'ID buku tidak valid.', null, 400);
    }

    const [rows] = await db.execute(
      'SELECT file_name, mime_type, file_size, data FROM buku_pdf WHERE buku_id = ?',
      [id]
    );
    if (rows.length === 0 || !rows[0].data) {
      return sendJson(res, false, 'File PDF untuk buku ini belum tersedia.', null, 404);
    }

    const pdf = rows[0];
    const buf = Buffer.isBuffer(pdf.data) ? pdf.data : Buffer.from(pdf.data);
    const safeName = sanitizePdfFilename(pdf.file_name);

    res.setHeader('Content-Type', pdf.mime_type || 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    res.setHeader('Content-Length', buf.length);
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.end(buf);
  } catch (err) {
    next(err);
  }
});

router.get('/buku/:id/read', async (req, res, next) => {
  try {
    const id = Number(req.params.id || 0);
    if (!Number.isInteger(id) || id <= 0) {
      return sendJson(res, false, 'ID buku tidak valid.', null, 400);
    }

    const [rows] = await db.execute(
      `SELECT b.*, bp.file_name AS pdf_file_name, bp.file_size AS pdf_file_size
       FROM buku b
       LEFT JOIN buku_pdf bp ON bp.buku_id = b.id
       WHERE b.id = ?`,
      [id]
    );
    if (rows.length === 0) {
      return sendJson(res, false, 'Data buku tidak ditemukan.', null, 404);
    }

    const b = rows[0];
    const book = {
      id: Number(b.id),
      kode_buku: b.kode_buku,
      judul: b.judul,
      penulis: b.penulis,
      penerbit: b.penerbit || '',
      tahun_terbit: Number(b.tahun_terbit),
      isbn: b.isbn || '',
      kategori: b.kategori,
      lokasi_rak: b.lokasi_rak || 'Rak A-01',
      stok_total: Number(b.stok_total || 0),
      stok_tersedia: Number(b.stok_tersedia || 0),
      warna_sampul: b.warna_sampul || 'indigo',
      sampul_url: b.sampul_url || '',
      pdf_url: b.pdf_url || '',
      deskripsi: b.deskripsi || '',
      konten_ebook: b.konten_ebook || '',
    };

    const reader = getBookReaderContent(book);
    const { konten_ebook, ...publicBook } = book;
    let pdf = null;
    if (b.pdf_file_name) {
      pdf = {
        url: `api/buku/${book.id}/pdf`,
        file_name: b.pdf_file_name,
        file_size: Number(b.pdf_file_size || 0),
        external: false,
      };
    } else if (book.pdf_url) {
      pdf = {
        url: book.pdf_url,
        file_name: path.basename(book.pdf_url.split('?')[0]) || 'dokumen.pdf',
        file_size: 0,
        external: true,
      };
    }

    const payload = { buku: publicBook, reader, pdf };
    if (req.user?.role === 'admin') {
      payload.raw_konten = konten_ebook;
    }

    return sendJson(res, true, 'Konten e-book berhasil dimuat.', payload);
  } catch (err) {
    next(err);
  }
});

/* ==========================================================
   CRUD BUKU
   ========================================================== */
router.post('/buku', requireAdmin, uploadBookFiles, async (req, res, next) => {
  const coverFile = req.files?.sampul_file?.[0] || null;
  const pdfFile = req.files?.pdf_file?.[0] || null;
  try {
    const b = req.body || {};
    const judul = String(b.judul || '').trim();
    const penulis = String(b.penulis || '').trim();
    const penerbit = String(b.penerbit || '').trim();
    const kategori = String(b.kategori || '').trim();
    const isbn = String(b.isbn || '').trim();
    const lokasiRak = String(b.lokasi_rak || '').trim() || 'Rak A-01';
    const deskripsi = String(b.deskripsi || '').trim();
    const kontenEbook = String(b.konten_ebook || '').trim();
    const tahunTerbit = Number(b.tahun_terbit || new Date().getFullYear());
    const stokTotal = Number(b.stok_total || 1);
    const warnaSampul = ALLOWED_COVER_THEMES.includes(b.warna_sampul) ? b.warna_sampul : 'indigo';

    if (!judul || !penulis || !kategori) {
      return sendJson(res, false, 'Judul, penulis, dan kategori wajib diisi.', null, 400);
    }
    if (!Number.isInteger(tahunTerbit) || tahunTerbit < 1800 || tahunTerbit > 2100) {
      return sendJson(res, false, 'Tahun terbit harus di antara 1800 hingga 2100.', null, 400);
    }
    if (!Number.isInteger(stokTotal) || stokTotal < 1) {
      return sendJson(res, false, 'Stok total minimal 1 eksemplar.', null, 400);
    }

    let kodeBuku = String(b.kode_buku || '').trim();
    const yearNow = db.todayWIB().slice(0, 4);
    if (!kodeBuku) {
      kodeBuku = await generateCode(db, 'buku', 'kode_buku', `BK-${yearNow}-`);
    } else {
      const [dup] = await db.execute('SELECT id FROM buku WHERE kode_buku = ?', [kodeBuku]);
      if (dup.length > 0) {
        return sendJson(res, false, `Kode buku '${kodeBuku}' sudah digunakan.`, null, 400);
      }
    }

    let sampulUrl;
    let pdfUrl;
    try {
      sampulUrl = resolveCoverUrl(coverFile, '', false, b.sampul_url);
      validatePdfFile(pdfFile);
      pdfUrl = resolvePdfUrl(b.pdf_url);
    } catch (e) {
      return sendJson(res, false, e.message, null, 400);
    }

    const [result] = await db.execute(
      `INSERT INTO buku (kode_buku, judul, penulis, penerbit, tahun_terbit, isbn, kategori, stok_total, stok_tersedia, lokasi_rak, deskripsi, warna_sampul, sampul_url, konten_ebook, pdf_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [kodeBuku, judul, penulis, penerbit, tahunTerbit, isbn, kategori, stokTotal, stokTotal, lokasiRak, deskripsi, warnaSampul, sampulUrl, kontenEbook, pdfUrl]
    );

    const bukuId = Number(result.insertId);
    if (pdfFile) {
      await upsertBookPdf(bukuId, pdfFile);
    }

    return sendJson(res, true, `Buku "${judul}" berhasil ditambahkan.`, { id: bukuId }, 201);
  } catch (err) {
    next(err);
  }
});

router.put('/buku/:id', requireAdmin, uploadBookFiles, async (req, res, next) => {
  const coverFile = req.files?.sampul_file?.[0] || null;
  const pdfFile = req.files?.pdf_file?.[0] || null;
  try {
    const id = Number(req.params.id || 0);
    if (!Number.isInteger(id) || id <= 0) {
      return sendJson(res, false, 'ID buku tidak valid.', null, 400);
    }

    const [rows] = await db.execute('SELECT * FROM buku WHERE id = ?', [id]);
    if (rows.length === 0) {
      return sendJson(res, false, 'Data buku tidak ditemukan.', null, 404);
    }
    const existing = rows[0];
    const b = req.body || {};

    const judul = String(b.judul || '').trim();
    const penulis = String(b.penulis || '').trim();
    const penerbit = String(b.penerbit || '').trim();
    const kategori = String(b.kategori || '').trim();
    const isbn = String(b.isbn || '').trim();
    const lokasiRak = String(b.lokasi_rak || '').trim() || 'Rak A-01';
    const deskripsi = String(b.deskripsi || '').trim();
    const hasKontenInput = Object.prototype.hasOwnProperty.call(b, 'konten_ebook');
    const kontenEbook = hasKontenInput ? String(b.konten_ebook || '').trim() : (existing.konten_ebook || '');
    const hasPdfUrlInput = Object.prototype.hasOwnProperty.call(b, 'pdf_url');
    const tahunTerbit = Number(b.tahun_terbit || existing.tahun_terbit);
    const stokTotal = Number(b.stok_total || existing.stok_total);
    const warnaSampul = ALLOWED_COVER_THEMES.includes(b.warna_sampul) ? b.warna_sampul : existing.warna_sampul;

    if (!judul || !penulis || !kategori) {
      return sendJson(res, false, 'Judul, penulis, dan kategori wajib diisi.', null, 400);
    }
    if (!Number.isInteger(tahunTerbit) || tahunTerbit < 1800 || tahunTerbit > 2100) {
      return sendJson(res, false, 'Tahun terbit harus di antara 1800 hingga 2100.', null, 400);
    }

    const [activeRows] = await db.execute(
      "SELECT COUNT(*) AS cnt FROM peminjaman WHERE buku_id = ? AND status = 'dipinjam'",
      [id]
    );
    const activeLoans = Number(activeRows[0].cnt || 0);
    if (!Number.isInteger(stokTotal) || stokTotal < activeLoans) {
      return sendJson(
        res,
        false,
        `Stok total tidak boleh lebih kecil dari jumlah buku yang sedang dipinjam (${activeLoans} eksemplar).`,
        null,
        400
      );
    }
    if (stokTotal < 1) {
      return sendJson(res, false, 'Stok total minimal 1 eksemplar.', null, 400);
    }

    const kodeBuku = String(b.kode_buku || '').trim() || existing.kode_buku;
    const [dup] = await db.execute('SELECT id FROM buku WHERE kode_buku = ? AND id != ?', [kodeBuku, id]);
    if (dup.length > 0) {
      return sendJson(res, false, `Kode buku '${kodeBuku}' sudah digunakan buku lain.`, null, 400);
    }

    const removeCover = b.remove_cover === '1' || b.remove_cover === true;
    const removePdf = b.remove_pdf === '1' || b.remove_pdf === true;
    let sampulUrl;
    let pdfUrl;
    try {
      sampulUrl = resolveCoverUrl(coverFile, existing.sampul_url || '', removeCover, b.sampul_url);
      validatePdfFile(pdfFile);
      pdfUrl = hasPdfUrlInput ? resolvePdfUrl(b.pdf_url) : (existing.pdf_url || '');
      if (removePdf && !pdfFile && !pdfUrl) {
        pdfUrl = '';
      }
    } catch (e) {
      return sendJson(res, false, e.message, null, 400);
    }

    await db.execute(
      `UPDATE buku
       SET kode_buku = ?, judul = ?, penulis = ?, penerbit = ?, tahun_terbit = ?, isbn = ?,
           kategori = ?, stok_total = ?, lokasi_rak = ?, deskripsi = ?, warna_sampul = ?, sampul_url = ?, konten_ebook = ?, pdf_url = ?
       WHERE id = ?`,
      [kodeBuku, judul, penulis, penerbit, tahunTerbit, isbn, kategori, stokTotal, lokasiRak, deskripsi, warnaSampul, sampulUrl, kontenEbook, pdfUrl, id]
    );

    if (pdfFile) {
      await upsertBookPdf(id, pdfFile);
    } else if (removePdf) {
      await db.execute('DELETE FROM buku_pdf WHERE buku_id = ?', [id]);
    }

    await db.syncBookStock(db, id);
    return sendJson(res, true, `Data buku "${judul}" berhasil diperbarui.`, { id });
  } catch (err) {
    next(err);
  }
});

router.delete('/buku/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id || 0);
    if (id <= 0) return sendJson(res, false, 'ID buku tidak valid.', null, 400);

    const [rows] = await db.execute('SELECT judul, sampul_url FROM buku WHERE id = ?', [id]);
    if (rows.length === 0) return sendJson(res, false, 'Data buku tidak ditemukan.', null, 404);

    const [activeRows] = await db.execute(
      "SELECT COUNT(*) AS cnt FROM peminjaman WHERE buku_id = ? AND status = 'dipinjam'",
      [id]
    );
    if (Number(activeRows[0].cnt || 0) > 0) {
      return sendJson(
        res,
        false,
        'Buku tidak dapat dihapus karena sedang dipinjam. Proses pengembalian terlebih dahulu.',
        null,
        400
      );
    }

    deleteLocalCover(rows[0].sampul_url || '');
    await db.execute('DELETE FROM buku WHERE id = ?', [id]);
    return sendJson(res, true, `Buku "${rows[0].judul}" berhasil dihapus.`);
  } catch (err) {
    next(err);
  }
});

/* ==========================================================
   CRUD ANGGOTA
   ========================================================== */
router.post('/anggota', requireAdmin, async (req, res, next) => {
  try {
    const b = req.body || {};
    const nama = String(b.nama || '').trim();
    const email = String(b.email || '').trim();
    const telepon = String(b.telepon || '').trim();
    const instansi = String(b.instansi || '').trim();
    const status = b.status === 'nonaktif' ? 'nonaktif' : 'aktif';

    if (!nama || !email || !instansi) {
      return sendJson(res, false, 'Nama, email, dan program studi/instansi wajib diisi.', null, 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, false, 'Format alamat email tidak valid.', null, 400);
    }

    let kodeAnggota = String(b.kode_anggota || '').trim();
    const yearNow = db.todayWIB().slice(0, 4);
    if (!kodeAnggota) {
      kodeAnggota = await generateCode(db, 'anggota', 'kode_anggota', `AGT-${yearNow}-`);
    } else {
      const [dup] = await db.execute('SELECT id FROM anggota WHERE kode_anggota = ?', [kodeAnggota]);
      if (dup.length > 0) {
        return sendJson(res, false, `Kode anggota '${kodeAnggota}' sudah digunakan.`, null, 400);
      }
    }

    const [result] = await db.execute(
      `INSERT INTO anggota (kode_anggota, nama, email, telepon, instansi, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [kodeAnggota, nama, email, telepon, instansi, status]
    );

    return sendJson(res, true, `Anggota "${nama}" berhasil ditambahkan.`, { id: Number(result.insertId) }, 201);
  } catch (err) {
    next(err);
  }
});

router.put('/anggota/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id || 0);
    if (id <= 0) return sendJson(res, false, 'ID anggota tidak valid.', null, 400);

    const [rows] = await db.execute('SELECT * FROM anggota WHERE id = ?', [id]);
    if (rows.length === 0) return sendJson(res, false, 'Data anggota tidak ditemukan.', null, 404);
    const existing = rows[0];

    const b = req.body || {};
    const nama = String(b.nama || '').trim();
    const email = String(b.email || '').trim();
    const telepon = String(b.telepon || '').trim();
    const instansi = String(b.instansi || '').trim();
    const status = b.status === 'nonaktif' ? 'nonaktif' : 'aktif';

    if (!nama || !email || !instansi) {
      return sendJson(res, false, 'Nama, email, dan program studi/instansi wajib diisi.', null, 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, false, 'Format alamat email tidak valid.', null, 400);
    }

    const kodeAnggota = String(b.kode_anggota || '').trim() || existing.kode_anggota;
    const [dup] = await db.execute('SELECT id FROM anggota WHERE kode_anggota = ? AND id != ?', [kodeAnggota, id]);
    if (dup.length > 0) {
      return sendJson(res, false, `Kode anggota '${kodeAnggota}' sudah digunakan anggota lain.`, null, 400);
    }

    await db.execute(
      `UPDATE anggota
       SET kode_anggota = ?, nama = ?, email = ?, telepon = ?, instansi = ?, status = ?
       WHERE id = ?`,
      [kodeAnggota, nama, email, telepon, instansi, status, id]
    );

    return sendJson(res, true, `Data anggota "${nama}" berhasil diperbarui.`, { id });
  } catch (err) {
    next(err);
  }
});

router.delete('/anggota/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id || 0);
    if (id <= 0) return sendJson(res, false, 'ID anggota tidak valid.', null, 400);

    const [rows] = await db.execute('SELECT nama FROM anggota WHERE id = ?', [id]);
    if (rows.length === 0) return sendJson(res, false, 'Data anggota tidak ditemukan.', null, 404);

    const [activeRows] = await db.execute(
      "SELECT COUNT(*) AS cnt FROM peminjaman WHERE anggota_id = ? AND status = 'dipinjam'",
      [id]
    );
    if (Number(activeRows[0].cnt || 0) > 0) {
      return sendJson(
        res,
        false,
        'Anggota masih memiliki pinjaman aktif. Selesaikan pengembalian buku terlebih dahulu.',
        null,
        400
      );
    }

    await db.execute('DELETE FROM anggota WHERE id = ?', [id]);
    return sendJson(res, true, `Anggota "${rows[0].nama}" berhasil dihapus.`);
  } catch (err) {
    next(err);
  }
});

/* ==========================================================
   CRUD PEMINJAMAN (+ Pengembalian 1-Klik)
   ========================================================== */
router.post('/peminjaman', requireAuth, async (req, res, next) => {
  try {
    const b = req.body || {};
    const bukuId = Number(b.buku_id || 0);
    const anggotaId = req.user.role === 'anggota' ? Number(req.user.anggota_id || 0) : Number(b.anggota_id || 0);
    const tglPinjam = String(b.tanggal_pinjam || db.todayWIB()).trim();
    const tglJatuhTempo = String(b.tanggal_jatuh_tempo || '').trim();
    const catatan = String(b.catatan || '').trim();

    if (bukuId <= 0 || anggotaId <= 0) {
      return sendJson(res, false, 'Pilih buku dan anggota terlebih dahulu.', null, 400);
    }
    if (!isValidDate(tglPinjam) || !isValidDate(tglJatuhTempo)) {
      return sendJson(res, false, 'Format tanggal peminjaman tidak valid.', null, 400);
    }
    if (tglJatuhTempo < tglPinjam) {
      return sendJson(res, false, 'Tanggal jatuh tempo tidak boleh sebelum tanggal pinjam.', null, 400);
    }
    if (req.user.role === 'anggota') {
      const dur = daysBetween(tglPinjam, tglJatuhTempo);
      if (dur < 1 || dur > 14) {
        return sendJson(res, false, 'Durasi pinjam anggota maksimal 1 sampai 14 hari.', null, 400);
      }
    }

    const out = await db.withTransaction(async (tx) => {
      const [members] = await tx.execute('SELECT id, nama, status FROM anggota WHERE id = ?', [anggotaId]);
      if (members.length === 0) return { status: 404, message: 'Data anggota tidak ditemukan.' };
      if (members[0].status !== 'aktif') {
        return { status: 400, message: 'Anggota berstatus nonaktif dan tidak dapat meminjam buku.' };
      }

      const [books] = await tx.execute(
        'SELECT id, judul, stok_tersedia FROM buku WHERE id = ? FOR UPDATE',
        [bukuId]
      );
      if (books.length === 0) return { status: 404, message: 'Data buku tidak ditemukan.' };
      if (Number(books[0].stok_tersedia || 0) <= 0) {
        return { status: 400, message: 'Stok buku sedang habis dipinjam.' };
      }

      const yearNow = db.todayWIB().slice(0, 4);
      const kodePinjam = await generateCode(tx, 'peminjaman', 'kode_pinjam', `PJM-${yearNow}-`);

      const [result] = await tx.execute(
        `INSERT INTO peminjaman (kode_pinjam, buku_id, anggota_id, tanggal_pinjam, tanggal_jatuh_tempo, status, denda, catatan)
         VALUES (?, ?, ?, ?, ?, 'dipinjam', 0, ?)`,
        [kodePinjam, bukuId, anggotaId, tglPinjam, tglJatuhTempo, catatan]
      );

      await db.syncBookStock(tx, bukuId);
      return { status: 201, ok: true, id: Number(result.insertId), kode_pinjam: kodePinjam };
    });

    if (!out.ok) return sendJson(res, false, out.message, null, out.status);
    return sendJson(res, true, `Peminjaman "${out.kode_pinjam}" berhasil dicatat.`, { id: out.id, kode_pinjam: out.kode_pinjam }, 201);
  } catch (err) {
    next(err);
  }
});

router.post('/peminjaman/:id/return', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id || 0);
    const b = req.body || {};
    const tglKembali = String(b.tanggal_kembali || db.todayWIB()).trim();
    const denda = Math.max(0, Math.round(Number(b.denda || 0)));
    const catatan = String(b.catatan || '').trim();

    if (id <= 0) return sendJson(res, false, 'ID peminjaman tidak valid.', null, 400);
    if (!isValidDate(tglKembali)) return sendJson(res, false, 'Format tanggal kembali tidak valid.', null, 400);

    const out = await db.withTransaction(async (tx) => {
      const [rows] = await tx.execute('SELECT * FROM peminjaman WHERE id = ? FOR UPDATE', [id]);
      if (rows.length === 0) return { status: 404, message: 'Data peminjaman tidak ditemukan.' };

      const loan = rows[0];
      const finalNote = catatan !== '' ? catatan : String(loan.catatan || '');

      await tx.execute(
        `UPDATE peminjaman
         SET status = 'dikembalikan', tanggal_kembali = ?, denda = ?, catatan = ?
         WHERE id = ?`,
        [tglKembali, denda, finalNote, id]
      );

      await db.syncBookStock(tx, loan.buku_id);
      return { ok: true, kode_pinjam: loan.kode_pinjam };
    });

    if (!out.ok) return sendJson(res, false, out.message, null, out.status);
    return sendJson(res, true, `Buku pada transaksi ${out.kode_pinjam} berhasil dikembalikan.`);
  } catch (err) {
    next(err);
  }
});

router.put('/peminjaman/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id || 0);
    const b = req.body || {};
    const bukuId = Number(b.buku_id || 0);
    const anggotaId = Number(b.anggota_id || 0);
    const tglPinjam = String(b.tanggal_pinjam || '').trim();
    const tglJatuhTempo = String(b.tanggal_jatuh_tempo || '').trim();
    const status = b.status === 'dikembalikan' ? 'dikembalikan' : 'dipinjam';
    const tglKembaliRaw = String(b.tanggal_kembali || '').trim();
    const tglKembali = status === 'dikembalikan' ? (tglKembaliRaw || db.todayWIB()) : null;
    const denda = Math.max(0, Math.round(Number(b.denda || 0)));
    const catatan = String(b.catatan || '').trim();

    if (id <= 0 || bukuId <= 0 || anggotaId <= 0) {
      return sendJson(res, false, 'Data peminjaman tidak lengkap.', null, 400);
    }
    if (!isValidDate(tglPinjam) || !isValidDate(tglJatuhTempo)) {
      return sendJson(res, false, 'Format tanggal pinjam/jatuh tempo tidak valid.', null, 400);
    }
    if (tglJatuhTempo < tglPinjam) {
      return sendJson(res, false, 'Tanggal jatuh tempo tidak boleh sebelum tanggal pinjam.', null, 400);
    }
    if (status === 'dikembalikan' && !isValidDate(tglKembali)) {
      return sendJson(res, false, 'Format tanggal kembali tidak valid.', null, 400);
    }

    const out = await db.withTransaction(async (tx) => {
      const [existingRows] = await tx.execute('SELECT * FROM peminjaman WHERE id = ? FOR UPDATE', [id]);
      if (existingRows.length === 0) return { status: 404, message: 'Data peminjaman tidak ditemukan.' };

      const existing = existingRows[0];
      const oldBukuId = Number(existing.buku_id);
      const needsCopy = status === 'dipinjam' && (oldBukuId !== bukuId || existing.status === 'dikembalikan');

      if (needsCopy) {
        const [books] = await tx.execute('SELECT stok_tersedia FROM buku WHERE id = ? FOR UPDATE', [bukuId]);
        if (books.length === 0) return { status: 404, message: 'Buku tujuan tidak ditemukan.' };
        if (Number(books[0].stok_tersedia || 0) <= 0) {
          return { status: 400, message: 'Stok buku tujuan sedang habis dipinjam.' };
        }
      }

      await tx.execute(
        `UPDATE peminjaman
         SET buku_id = ?, anggota_id = ?, tanggal_pinjam = ?, tanggal_jatuh_tempo = ?,
             tanggal_kembali = ?, status = ?, denda = ?, catatan = ?
         WHERE id = ?`,
        [bukuId, anggotaId, tglPinjam, tglJatuhTempo, tglKembali, status, denda, catatan, id]
      );

      await db.syncBookStock(tx, oldBukuId);
      if (bukuId !== oldBukuId) {
        await db.syncBookStock(tx, bukuId);
      }

      return { ok: true };
    });

    if (!out.ok) return sendJson(res, false, out.message, null, out.status);
    return sendJson(res, true, 'Data peminjaman berhasil diperbarui.');
  } catch (err) {
    next(err);
  }
});

router.delete('/peminjaman/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id || 0);
    if (id <= 0) return sendJson(res, false, 'ID peminjaman tidak valid.', null, 400);

    const out = await db.withTransaction(async (tx) => {
      const [rows] = await tx.execute('SELECT buku_id, kode_pinjam FROM peminjaman WHERE id = ? FOR UPDATE', [id]);
      if (rows.length === 0) return { status: 404, message: 'Data peminjaman tidak ditemukan.' };

      await tx.execute('DELETE FROM peminjaman WHERE id = ?', [id]);
      await db.syncBookStock(tx, rows[0].buku_id);
      return { ok: true, kode_pinjam: rows[0].kode_pinjam };
    });

    if (!out.ok) return sendJson(res, false, out.message, null, out.status);
    return sendJson(res, true, `Transaksi ${out.kode_pinjam} berhasil dihapus.`);
  } catch (err) {
    next(err);
  }
});

/* -------------------- Error Handler -------------------- */
router.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendJson(res, false, 'Ukuran file maksimal 3 MB.', null, 400);
    }
    return sendJson(res, false, `Gagal mengunggah file: ${err.message}`, null, 400);
  }
  const msg = String(err.message || '');
  const isClientErr = msg.startsWith('Format ') || msg.startsWith('Field upload') || msg.startsWith('Ukuran ');
  return sendJson(res, false, msg || 'Terjadi kesalahan pada server.', null, isClientErr ? 400 : 500);
});

module.exports = router;
