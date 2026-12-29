'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');

const jsFiles = [
  'server.js',
  'api/index.js',
  'config/auth.js',
  'config/database.js',
  'routes/api.js',
  'public/assets/js/icons.js',
  'public/assets/js/app.js',
];

const requiredFiles = [
  'package.json',
  'vercel.json',
  'public/index.html',
  'public/assets/css/style.css',
  'database/db_eperpus.sql',
  '.env.example',
  '.github/workflows/deploy.yml',
  'Dockerfile',
];

let failed = false;

console.log('=== NusaPustaka E-Perpus CI Check ===');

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

// 3. Cek keamanan: pastikan .env ada di .gitignore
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

console.log('[CI PASS] Semua pemeriksaan sintaks, struktur, dan keamanan berhasil.');
