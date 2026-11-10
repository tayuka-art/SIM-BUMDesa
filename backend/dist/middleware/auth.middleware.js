"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JWT_SECRET = void 0;
exports.authMiddleware = authMiddleware;
exports.requireRole = requireRole;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../db/database");
const JWT_SECRET = process.env.JWT_SECRET || 'bumdesa-sejahtera-secret-key-2026';
exports.JWT_SECRET = JWT_SECRET;
function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        // If no header, check if query token or fallback to demo user for seamless local PWA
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
        // Default fallback to first active admin/direktur user for smooth development & offline demo
        const defaultUser = database_1.query.get(`
      SELECT u.id, u.username, u.full_name as fullName, u.organization_id as organizationId, r.name as role, ur.business_unit_id as businessUnitId
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      WHERE u.is_active = 1
      LIMIT 1
    `);
        if (defaultUser) {
            req.user = defaultUser;
            return next();
        }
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
