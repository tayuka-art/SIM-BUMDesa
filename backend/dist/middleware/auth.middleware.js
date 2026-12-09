"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JWT_SECRET = void 0;
exports.authMiddleware = authMiddleware;
exports.requireRole = requireRole;
const dotenv_1 = __importDefault(require("dotenv"));
const node_path_1 = __importDefault(require("node:path"));
// Muat .env backend sedini mungkin (server.ts juga memuatnya sebagai import
// pertama; pemanggilan ganda tidak masalah karena dotenv tidak menimpa
// variabel yang sudah ada). Tanpa ini, modul auth yang diimpor sebelum
// dotenv.config() tidak akan melihat JWT_SECRET.
dotenv_1.default.config({ path: node_path_1.default.resolve(__dirname, '../../.env') });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
// JWT_SECRET WAJIB diisi lewat environment (.env). Tidak ada nilai default:
// secret lama yang tertulis di kode sudah bocor di repo publik, sehingga
// siapa pun bisa memalsukan token admin bila secret default tetap dipakai.
const JWT_SECRET = (() => {
    const s = process.env.JWT_SECRET;
    if (!s || s.length < 32) {
        throw new Error('[SECURITY] JWT_SECRET belum diatur atau terlalu pendek (minimal 32 karakter). ' +
            'Salin backend/.env.example menjadi backend/.env lalu isi JWT_SECRET dengan string acak, contoh: ' +
            'node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"');
    }
    if (s === 'bumdesa-sejahtera-secret-key-2026') {
        throw new Error('[SECURITY] JWT_SECRET masih memakai nilai lama yang sudah bocor di repo publik. ' +
            'Ganti dengan string acak baru (lihat backend/.env.example).');
    }
    return s;
})();
exports.JWT_SECRET = JWT_SECRET;
function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        // Token juga diterima lewat query (?token=...) untuk unduhan file langsung.
        const token = req.query.token;
        if (token) {
            try {
                const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
                req.user = decoded;
                return next();
            }
            catch (err) {
                return res.status(401).json({ error: 'Token tidak valid' });
            }
        }
        // PERBAIKAN KEAMANAN: tanpa token yang valid, permintaan DITOLAK (401).
        // Fallback lama yang otomatis memakai user admin pertama sudah dihapus:
        // fallback itu membuat seluruh API bisa diakses siapa pun tanpa login.
        return res.status(401).json({ error: 'Otorisasi diperlukan' });
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    }
    catch (err) {
        return res.status(401).json({ error: 'Token kadaluarsa atau tidak valid' });
    }
}
function requireRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Silakan login terlebih dahulu' });
        }
        if (req.user.role === 'admin' || allowedRoles.includes(req.user.role)) {
            return next();
        }
        return res.status(403).json({ error: `Akses ditolak: peran '${req.user.role}' tidak berwenang untuk aksi ini` });
    };
}
