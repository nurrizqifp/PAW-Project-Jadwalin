const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const config = require('./config');
const { connectDatabase } = require('./config/database');
const logger = require('./middlewares/logger');
const requestId = require('./middlewares/requestId');
const routes = require('./routes');
const { startBot, stopBot } = require('./bot/bot');

const app = express();

// Konfigurasi View Engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Global Middlewares & Security Headers
app.disable('x-powered-by');
app.use(requestId);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com https://cdn.tailwindcss.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com; font-src 'self' https://fonts.gstatic.com https://unpkg.com data:; img-src 'self' data: https:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none';"
  );
  next();
});
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Middleware Logger untuk mencatat semua HTTP Request ke logs/logger.md
app.use(logger);

// Global locals untuk view
app.use((req, res, next) => {
  res.locals.appName = config.appName;
  res.locals.appVersion = config.appVersion;
  next();
});

// Routing Aplikasi
app.use('/', routes);

// 404 Handler untuk route yang tidak terdaftar
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({
      sukses: false,
      pesan: `Endpoint '${req.originalUrl}' tidak ditemukan.`,
    });
  }
  res.status(404).render('errors/404', {
    judul: '404 — Halaman Tidak Ditemukan · Jadwalin'
  });
});

// Global 500 Error Handler
app.use((err, req, res, next) => {
  console.error('[Jadwalin Server Error]:', err);
  if (req.originalUrl.startsWith('/api')) {
    return res.status(500).json({
      sukses: false,
      pesan: 'Terjadi kendala pemrosesan pada server internal.',
      error: config.nodeEnv === 'development' ? err.message : undefined
    });
  }
  res.status(500).render('errors/500', {
    judul: '500 — Kendala Server · Jadwalin',
    pesanError: config.nodeEnv === 'development' ? err.message : 'Terjadi kendala pada sistem backend.'
  });
});

// Menjalankan Server jika dieksekusi langsung
if (require.main === module) {
  connectDatabase();
  const server = app.listen(config.port, () => {
    console.log(`\n======================================================`);
    console.log(`[Jadwalin Server] Running on http://localhost:${config.port}`);
    console.log(`[Jadwalin Role Mahasiswa] http://localhost:${config.port}/mahasiswa/dashboard`);
    console.log(`[Jadwalin Role Admin]     http://localhost:${config.port}/admin/dashboard`);
    console.log(`[Jadwalin Role Dosen]     http://localhost:${config.port}/dosen/dashboard`);
    console.log(`[Jadwalin Environment]    ${config.nodeEnv}`);
    console.log(`======================================================\n`);
    startBot();
  });

  const gracefulShutdown = (signal) => {
    console.log(`\n[Jadwalin Server] Menerima ${signal}, menghentikan server dan bot Telegram...`);
    stopBot()
      .catch(() => {})
      .finally(() => {
        server.close(() => {
          process.exit(0);
        });
      });
  };

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n[Jadwalin Error] Port ${config.port} sedang digunakan oleh proses lain.`);
      console.error(`Solusi: Ubah PORT di file .env (misal PORT=4000 atau 8080) lalu jalankan ulang.\n`);
    } else {
      console.error('[Jadwalin Error]:', err);
    }
  });
}

module.exports = app;
