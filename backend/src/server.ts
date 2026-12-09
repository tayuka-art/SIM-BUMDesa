// dotenv HARUS dimuat pertama, sebelum route/middleware diimpor: modul auth
// membaca JWT_SECRET dan DEMO_PERSONA_SWITCH saat diimpor, dan import
// JavaScript dieksekusi sebelum baris kode lain di file ini. Tanpa ini,
// .env belum terbaca saat middleware auth dimuat dan server akan menolak
// jalan meski .env sudah benar. Jalankan server dari folder backend/
// agar file backend/.env ditemukan.
import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { runMigrationsAndSeed } from './db/seed';

import authRoutes from './modules/auth/auth.routes';
import orgRoutes from './modules/organizations/org.routes';
import marketRoutes from './modules/market/market.routes';
import foodRoutes from './modules/food-programs/food.routes';
import accountingRoutes from './modules/accounting/accounting.routes';
import reportRoutes from './modules/reports/reports.routes';
import calkRoutes from './modules/calk/calk.routes';
import importRoutes from './modules/imports/imports.routes';
import approvalRoutes from './modules/approvals/approvals.routes';
import auditRoutes from './modules/audit/audit.routes';
import syncRoutes from './modules/sync/sync.routes';
import lettersRoutes from './modules/letters/letters.routes';
import backupRoutes from './modules/backup/backup.routes';
import assetsRoutes from './modules/assets/assets.routes';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
// PERBAIKAN KEAMANAN: CORS tidak lagi terbuka untuk semua origin ('*').
// Hanya origin yang terdaftar di CORS_ORIGINS (dipisah koma) yang diizinkan.
// Default: aplikasi yang disajikan server ini sendiri + Vite dev server.
// Contoh produksi lokal: CORS_ORIGINS=http://localhost:5000,http://localhost:5173
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5000,http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Request tanpa header Origin (curl, Postman, server-to-server) tetap diizinkan;
    // pembatasan origin hanya relevan untuk browser.
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Origin tidak diizinkan oleh CORS: ${origin}`));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Ensure database is initialized with tables and seed
runMigrationsAndSeed();

// Health check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    system: 'Sistem Manajemen BUMDesa V1.0',
    version: '1.0.0-MVP',
    timestamp: new Date().toISOString()
  });
});

import fs from 'fs';

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/organization', orgRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/food', foodRoutes);
app.use('/api/accounting', accountingRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/calk', calkRoutes);
app.use('/api/imports', importRoutes);
app.use('/api/approvals', approvalRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/sync', syncRoutes);
app.use('/api/letters', lettersRoutes);
app.use('/api/backup', backupRoutes);
app.use('/api/assets', assetsRoutes);

// Route /api yang tidak dikenal: jawab 404 JSON agar tidak hang.
// Handler ini HARUS di atas static frontend + SPA fallback di bawah:
// fallback lama diam saja untuk path /api (tidak mengirim respons dan
// tidak memanggil next()), sehingga request /api yang tak dikenal hang.
app.use('/api', (req: Request, res: Response) => {
  res.status(404).json({ error: `Route API tidak ditemukan: ${req.method} ${req.originalUrl}` });
});

// Static frontend serving (Production & Hybrid mode)
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(frontendDist, 'index.html'));
    } else {
      next();
    }
  });
}

// Global Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('[Server Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Terjadi kesalahan internal pada server'
  });
});

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 Sistem Manajemen BUMDesa V1.0 Backend API Aktif`);
  console.log(`📡 Port: http://localhost:${PORT}`);
  console.log(`📦 Database: SQLite WAL Embedded (PostgreSQL Compatible DDL)`);
  console.log(`=======================================================`);
});

export default app;
