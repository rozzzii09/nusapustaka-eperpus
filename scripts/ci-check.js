'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const {
  DEFAULT_CATEGORIES,
  ALLOWED_COVER_THEMES,
  INITIAL_BOOKS,
  seedCatalogBooks,
} = require('../config/catalog-seed');
const { EBOOK_LIBRARY, getBookReaderContent } = require('../config/ebook-content');

const root = path.join(__dirname, '..');

const jsFiles = [
  'server.js',
  'api/index.js',
  'config/auth.js',
  'config/catalog-seed.js',
  'config/ebook-content.js',
  'config/database.js',
  'routes/api.js',
  'public/assets/js/icons.js',
  'public/assets/js/app.js',
];

const requiredFiles = [
  'package.json',
  'vercel.json',
  'config/catalog-seed.js',
  'config/ebook-content.js',
  'public/index.html',
  'public/assets/css/style.css',
  'database/db_eperpus.sql',
  '.env.example',
  '.github/workflows/deploy.yml',
  'Dockerfile',
];

function makeFakeAdapter() {
  const rows = new Map();
  return {
    rows,
    async query(_sql, params) {
      const code = params[0];
      if (rows.has(code)) return { rowCount: 0 };
      rows.set(code, params);
      return { rowCount: 1 };
    },
    async execute(_sql, params) {
      const code = params[0];
      if (rows.has(code)) return [{ affectedRows: 0 }];
      rows.set(code, params);
      return [{ affectedRows: 1 }];
    },
  };
}

async function run() {
  let failed = false;
  console.log('=== roziE-perpus CI Check ===');

  // 1. Cek sintaks semua file JS
  for (const rel of jsFiles) {
    const full = path.join(root, rel);
    try {
      execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' });
      console.log(`[OK] Syntax: ${rel}`);
    } catch (err) {
      console.error(`[FAIL] Syntax error in ${rel}:`, err.stderr?.toString() || err.message);
      failed = true;
    }
  }

  // 2. Cek keberadaan file penting
  for (const rel of requiredFiles) {
    const full = path.join(root, rel);
    if (fs.existsSync(full)) {
      console.log(`[OK] File exists: ${rel}`);
    } else {
      console.error(`[FAIL] Missing required file: ${rel}`);
      failed = true;
    }
  }

  // 3. Audit DOM IDs yang direferensikan app.js terhadap index.html
  const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(root, 'public/assets/js/app.js'), 'utf8');
  const iconsJs = fs.readFileSync(path.join(root, 'public/assets/js/icons.js'), 'utf8');

  const htmlIds = new Set([
    ...[...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]),
    ...[...appJs.matchAll(/id="([^"]+)"/g)].map((m) => m[1]),
  ]);
  const jsIds = new Set([
    ...[...appJs.matchAll(/\$\('#([a-zA-Z0-9_-]+)'/g)].map((m) => m[1]),
    ...[...appJs.matchAll(/getElementById\('([a-zA-Z0-9_-]+)'\)/g)].map((m) => m[1]),
  ]);
  const missingIds = [...jsIds].filter((id) => !htmlIds.has(id));
  if (missingIds.length === 0) {
    console.log(`[OK] DOM IDs: ${jsIds.size} referenced IDs valid`);
  } else {
    console.error('[FAIL] Missing DOM IDs:', missingIds);
    failed = true;
  }

  // 4. Audit ikon yang dipakai di HTML dan app.js terhadap icons.js
  const definedIcons = new Set([...iconsJs.matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm)].map((m) => m[1]));
  const usedIcons = new Set([
    ...[...html.matchAll(/data-icon="([^"]+)"/g)].map((m) => m[1]),
    ...[...appJs.matchAll(/window\.icon\('([a-zA-Z0-9_]+)'/g)].map((m) => m[1]),
  ]);
  const missingIcons = [...usedIcons].filter((ic) => !definedIcons.has(ic));
  if (missingIcons.length === 0) {
    console.log(`[OK] Icons: ${usedIcons.size} icons valid`);
  } else {
    console.error('[FAIL] Missing icons:', missingIcons);
    failed = true;
  }

  // 5. Uji modul catalog-seed (integritas metadata & idempotensi kedua adapter)
  const codes = new Set();
  const catCounts = Object.fromEntries(DEFAULT_CATEGORIES.map((c) => [c, 0]));
  const seedErrors = [];

  if (INITIAL_BOOKS.length !== 24) {
    seedErrors.push(`Expected 24 INITIAL_BOOKS, got ${INITIAL_BOOKS.length}`);
  }
  for (const b of INITIAL_BOOKS) {
    if (codes.has(b.kode_buku)) seedErrors.push(`Duplicate kode_buku: ${b.kode_buku}`);
    codes.add(b.kode_buku);
    if (!DEFAULT_CATEGORIES.includes(b.kategori)) seedErrors.push(`Invalid kategori on ${b.kode_buku}: ${b.kategori}`);
    else catCounts[b.kategori] += 1;
    if (!ALLOWED_COVER_THEMES.includes(b.warna_sampul)) seedErrors.push(`Invalid warna_sampul on ${b.kode_buku}: ${b.warna_sampul}`);
    if (/\u2014/.test(b.deskripsi)) seedErrors.push(`Found em-dash in deskripsi of ${b.kode_buku}`);
  }
  for (const [cat, count] of Object.entries(catCounts)) {
    if (count !== 4) seedErrors.push(`Expected 4 books in "${cat}", got ${count}`);
  }

  const pgFake = makeFakeAdapter();
  const pg1 = await seedCatalogBooks(pgFake, { isPostgres: true });
  const pg2 = await seedCatalogBooks(pgFake, { isPostgres: true });
  if (pg1.inserted !== 24 || pg2.inserted !== 0) {
    seedErrors.push(`Postgres idempotency failed: first=${pg1.inserted}, second=${pg2.inserted}`);
  }

  const mysqlFake = makeFakeAdapter();
  const my1 = await seedCatalogBooks(mysqlFake, { isPostgres: false });
  const my2 = await seedCatalogBooks(mysqlFake, { isPostgres: false });
  if (my1.inserted !== 24 || my2.inserted !== 0) {
    seedErrors.push(`MySQL idempotency failed: first=${my1.inserted}, second=${my2.inserted}`);
  }

  if (seedErrors.length === 0) {
    console.log('[OK] Catalog Seed: 24 books (4/category), clean copy, PG & MySQL idempotent');
  } else {
    console.error('[FAIL] Catalog Seed errors:', seedErrors);
    failed = true;
  }

  // 6. Uji modul ebook-content (72 bab bawaan + 3 mode source)
  const ebookErrors = [];
  for (const b of INITIAL_BOOKS) {
    const chs = EBOOK_LIBRARY[b.kode_buku];
    if (!Array.isArray(chs) || chs.length < 3) {
      ebookErrors.push(`Missing/short EBOOK_LIBRARY entry for ${b.kode_buku}`);
      continue;
    }
    for (const ch of chs) {
      if (!ch.judul || !Array.isArray(ch.paragraf) || ch.paragraf.length < 2) {
        ebookErrors.push(`Invalid chapter in ${b.kode_buku}`);
      }
      if (/\u2014/.test(ch.judul) || ch.paragraf.some((p) => /\u2014/.test(p))) {
        ebookErrors.push(`Found em-dash in ebook content of ${b.kode_buku}`);
      }
    }
  }

  const dbMode = getBookReaderContent({
    kode_buku: 'BK-2026-001',
    judul: 'Buku Custom',
    konten_ebook: '## Bab A\nParagraf satu.\n\nParagraf dua.\n\n## Bab B\nParagraf tiga.',
  });
  if (dbMode.source !== 'database' || dbMode.total_bab !== 2) {
    ebookErrors.push(`database mode failed: source=${dbMode.source}, total_bab=${dbMode.total_bab}`);
  }

  const curatedMode = getBookReaderContent({ kode_buku: 'BK-2026-011', judul: 'The Pragmatic Programmer' });
  if (curatedMode.source !== 'curated' || curatedMode.total_bab !== 3) {
    ebookErrors.push(`curated mode failed: source=${curatedMode.source}, total_bab=${curatedMode.total_bab}`);
  }

  const summaryMode = getBookReaderContent({
    kode_buku: 'BK-CUSTOM-999',
    judul: 'Buku Baru Admin',
    penulis: 'Penulis Tes',
    deskripsi: 'Deskripsi singkat buku baru.',
    stok_total: 2,
    stok_tersedia: 2,
  });
  if (summaryMode.source !== 'summary' || summaryMode.total_bab < 2) {
    ebookErrors.push(`summary mode failed: source=${summaryMode.source}, total_bab=${summaryMode.total_bab}`);
  }

  if (ebookErrors.length === 0) {
    console.log('[OK] E-Book Content: 24 books (72 chapters), clean copy, database/curated/summary modes OK');
  } else {
    console.error('[FAIL] E-Book Content errors:', ebookErrors);
    failed = true;
  }

  // 7. Cek keamanan: pastikan .env ada di .gitignore
  const gitignorePath = path.join(root, '.gitignore');
  if (fs.existsSync(gitignorePath)) {
    const gi = fs.readFileSync(gitignorePath, 'utf8');
    if (/^\s*\.env\s*$/m.test(gi)) {
      console.log('[OK] Security: .env ignored in .gitignore');
    } else {
      console.error('[FAIL] Security: .env must be listed in .gitignore');
      failed = true;
    }
  } else {
    console.error('[FAIL] Security: .gitignore not found');
    failed = true;
  }

  if (failed) {
    console.error('[CI FAIL] Pemeriksaan CI menemukan error.');
    process.exit(1);
  }

  console.log('[CI PASS] Semua pemeriksaan sintaks, struktur, UI, seed, dan keamanan berhasil.');
}

run().catch((err) => {
  console.error('[CI FAIL]', err);
  process.exit(1);
});
