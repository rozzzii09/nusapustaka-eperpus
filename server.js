'use strict';

require('dotenv').config();
const express = require('express');
const path = require('path');
const { ensureDatabase, getDriverName } = require('./config/database');
const apiRouter = require('./routes/api');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');

// Middleware parsing body & file statis
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(PUBLIC_DIR));

// Pastikan schema & seed database siap sebelum memproses request API (cold-start safe)
app.use('/api', async (_req, res, next) => {
  try {
    await ensureDatabase();
    next();
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal menginisialisasi database: ' + err.message,
    });
  }
});

// API REST Routes
app.use('/api', apiRouter);

// Fallback untuk root SPA
app.get('/', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// Start server lokal (tidak dijalankan saat di-import oleh Vercel Serverless Function)
async function startServer() {
  try {
    await ensureDatabase();
    app.listen(PORT, () => {
      console.log('========================================================');
      console.log(`  NusaPustaka • E-Perpus (Node.js + ${getDriverName()})`);
      console.log(`  Server aktif di : http://localhost:${PORT}`);
      console.log(`  Health check    : http://localhost:${PORT}/api/health`);
      console.log('========================================================');
    });
  } catch (err) {
    console.error('[ERROR] Gagal terhubung ke database:', err.message);
    console.error('Pastikan MySQL Laragon sudah aktif dan konfigurasi .env sudah benar.');
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
