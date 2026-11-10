"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
// Login
router.post('/login', (req, res) => {
    const { username, password } = req.body;
    if (!username) {
        return res.status(400).json({ error: 'Username wajib diisi' });
    }
    const user = database_1.query.get(`
    SELECT u.id, u.username, u.password_hash, u.full_name as fullName, u.email, u.phone, u.organization_id as organizationId,
           r.name as role, r.display_name as roleDisplayName, ur.business_unit_id as businessUnitId,
           o.name as organizationName, o.village_name as villageName, bu.name as businessUnitName
    FROM users u
    JOIN organizations o ON o.id = u.organization_id
    LEFT JOIN user_roles ur ON ur.user_id = u.id
    LEFT JOIN roles r ON r.id = ur.role_id
    LEFT JOIN business_units bu ON bu.id = ur.business_unit_id
    WHERE u.username = ? AND u.is_active = 1
  `, [username]);
    if (!user) {
        return res.status(401).json({ error: 'Pengguna tidak ditemukan atau tidak aktif' });
    }
    // Simplified check for seed demo; in production with bcrypt
    if (password && password !== 'bumdesa123' && user.password_hash !== password) {
        return res.status(401).json({ error: 'Password tidak sesuai' });
    }
    const tokenPayload = {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        organizationId: user.organizationId,
        role: user.role || 'petugas_pasar',
        businessUnitId: user.businessUnitId
    };
    const token = jsonwebtoken_1.default.sign(tokenPayload, auth_middleware_1.JWT_SECRET, { expiresIn: '7d' });
    (0, audit_middleware_1.recordAuditLog)(user.id, 'LOGIN', 'users', user.id, `Pengguna ${user.username} (${user.roleDisplayName}) berhasil login`, req.ip);
    return res.json({
        message: 'Login berhasil',
        token,
        user: {
            id: user.id,
            username: user.username,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            roleDisplayName: user.roleDisplayName,
            organizationId: user.organizationId,
            organizationName: user.organizationName,
            villageName: user.villageName,
            businessUnitId: user.businessUnitId,
            businessUnitName: user.businessUnitName
        }
    });
});
// Profile
router.get('/me', auth_middleware_1.authMiddleware, (req, res) => {
    const user = database_1.query.get(`
    SELECT u.id, u.username, u.full_name as fullName, u.email, u.phone, u.organization_id as organizationId,
           r.name as role, r.display_name as roleDisplayName, ur.business_unit_id as businessUnitId,
           o.name as organizationName, o.village_name as villageName, bu.name as businessUnitName
    FROM users u
    JOIN organizations o ON o.id = u.organization_id
    LEFT JOIN user_roles ur ON ur.user_id = u.id
    LEFT JOIN roles r ON r.id = ur.role_id
    LEFT JOIN business_units bu ON bu.id = ur.business_unit_id
    WHERE u.id = ?
  `, [req.user.id]);
    if (!user) {
        return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
    }
    return res.json({ user });
});
// List all personas for fast role switching in demo mode
router.get('/personas', (req, res) => {
    const users = database_1.query.all(`
    SELECT u.id, u.username, u.full_name as fullName, r.name as role, r.display_name as roleDisplayName,
           r.description as roleDescription, bu.name as unitName, bu.code as unitCode
    FROM users u
    LEFT JOIN user_roles ur ON ur.user_id = u.id
    LEFT JOIN roles r ON r.id = ur.role_id
    LEFT JOIN business_units bu ON bu.id = ur.business_unit_id
    WHERE u.is_active = 1
    ORDER BY 
      CASE r.name 
        WHEN 'direktur' THEN 1
        WHEN 'bendahara' THEN 2
        WHEN 'petugas_pasar' THEN 3
        WHEN 'pengelola_pangan' THEN 4
        WHEN 'pengawas' THEN 5
        ELSE 6
      END
  `);
    return res.json({ personas: users });
});
exports.default = router;
