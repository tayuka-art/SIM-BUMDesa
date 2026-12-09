"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// dotenv HARUS dimuat pertama, sebelum route/middleware diimpor: modul auth
// membaca JWT_SECRET dan DEMO_PERSONA_SWITCH saat diimpor, dan import
// JavaScript dieksekusi sebelum baris kode lain di file ini. Tanpa ini,
// .env belum terbaca saat middleware auth dimuat dan server akan menolak
// jalan meski .env sudah benar. Jalankan server dari folder backend/
// agar file backend/.env ditemukan.
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const seed_1 = require("./db/seed");
const auth_routes_1 = __importDefault(require("./modules/auth/auth.routes"));
const org_routes_1 = __importDefault(require("./modules/organizations/org.routes"));
const market_routes_1 = __importDefault(require("./modules/market/market.routes"));
const food_routes_1 = __importDefault(require("./modules/food-programs/food.routes"));
const accounting_routes_1 = __importDefault(require("./modules/accounting/accounting.routes"));
const reports_routes_1 = __importDefault(require("./modules/reports/reports.routes"));
const calk_routes_1 = __importDefault(require("./modules/calk/calk.routes"));
const imports_routes_1 = __importDefault(require("./modules/imports/imports.routes"));
const approvals_routes_1 = __importDefault(require("./modules/approvals/approvals.routes"));
const audit_routes_1 = __importDefault(require("./modules/audit/audit.routes"));
const sync_routes_1 = __importDefault(require("./modules/sync/sync.routes"));
const letters_routes_1 = __importDefault(require("./modules/letters/letters.routes"));
const backup_routes_1 = __importDefault(require("./modules/backup/backup.routes"));
const assets_routes_1 = __importDefault(require("./modules/assets/assets.routes"));
const app = (0, express_1.default)();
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
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        // Request tanpa header Origin (curl, Postman, server-to-server) tetap diizinkan;
        // pembatasan origin hanya relevan untuk browser.
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            callback(new Error(`Origin tidak diizinkan oleh CORS: ${origin}`));
        }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express_1.default.json({ limit: '50mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '50mb' }));
// Ensure database is initialized with tables and seed
(0, seed_1.runMigrationsAndSeed)();
// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        system: 'Sistem Manajemen BUMDesa V1.0',
        version: '1.0.0-MVP',
        timestamp: new Date().toISOString()
    });
});
const fs_1 = __importDefault(require("fs"));
// Mount Routes
app.use('/api/auth', auth_routes_1.default);
app.use('/api/organization', org_routes_1.default);
app.use('/api/market', market_routes_1.default);
app.use('/api/food', food_routes_1.default);
app.use('/api/accounting', accounting_routes_1.default);
app.use('/api/reports', reports_routes_1.default);
app.use('/api/calk', calk_routes_1.default);
app.use('/api/imports', imports_routes_1.default);
app.use('/api/approvals', approvals_routes_1.default);
app.use('/api/audit', audit_routes_1.default);
app.use('/api/sync', sync_routes_1.default);
app.use('/api/letters', letters_routes_1.default);
app.use('/api/backup', backup_routes_1.default);
app.use('/api/assets', assets_routes_1.default);
// Route /api yang tidak dikenal: jawab 404 JSON agar tidak hang.
// Handler ini HARUS di atas static frontend + SPA fallback di bawah:
// fallback lama diam saja untuk path /api (tidak mengirim respons dan
// tidak memanggil next()), sehingga request /api yang tak dikenal hang.
app.use('/api', (req, res) => {
    res.status(404).json({ error: `Route API tidak ditemukan: ${req.method} ${req.originalUrl}` });
});
// Static frontend serving (Production & Hybrid mode)
const frontendDist = path_1.default.resolve(__dirname, '../../frontend/dist');
if (fs_1.default.existsSync(frontendDist)) {
    app.use(express_1.default.static(frontendDist));
    app.get('*', (req, res, next) => {
        if (!req.path.startsWith('/api')) {
            res.sendFile(path_1.default.join(frontendDist, 'index.html'));
        }
        else {
            next();
        }
    });
}
// Global Error Handler
app.use((err, req, res, next) => {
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
exports.default = app;
