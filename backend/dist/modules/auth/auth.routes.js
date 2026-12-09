"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
// Mode demo persona-switcher (beralih peran tanpa mengetik password, dari
// menu di header) HANYA aktif bila DEMO_PERSONA_SWITCH=true di .env.
// Default: MATI. Jangan pernah mengaktifkan ini di server yang bisa diakses
// pihak lain — bila aktif, siapa pun bisa login sebagai user mana pun hanya
// dengan username. Mode demo hanya untuk uji lokal di komputer sendiri.
const DEMO_PERSONA_SWITCH = process.env.DEMO_PERSONA_SWITCH === 'true';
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
    // PERBAIKAN KEAMANAN: password WAJIB diisi dan dicocokkan dengan hash
    // bcrypt. Celah lama (login tanpa password, atau password apa pun selama
    // password_hash berisi plaintext) sudah ditutup.
    if (!password) {
        if (DEMO_PERSONA_SWITCH) {
            // Hanya untuk uji lokal: beralih persona tanpa password.
            (0, audit_middleware_1.recordAuditLog)(user.id, 'LOGIN_DEMO_PERSONA', 'users', user.id, `Beralih persona demo ke ${user.username} (tanpa password)`, req.ip);
        }
        else {
            return res.status(401).json({ error: 'Password wajib diisi' });
        }
    }
    else {
        const storedHash = String(user.password_hash || '');
        let passwordOk = false;
        if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$') || storedHash.startsWith('$2y$')) {
            passwordOk = bcryptjs_1.default.compareSync(password, storedHash);
        }
        else if (storedHash && password === storedHash) {
            // Baris lama yang luput dari migrasi startup: terima sekali, lalu
            // langsung simpan sebagai hash bcrypt.
            passwordOk = true;
            try {
                database_1.query.run('UPDATE users SET password_hash = ? WHERE id = ?', [bcryptjs_1.default.hashSync(password, 10), user.id]);
            }
            catch (err) {
                console.error('[Auth] Gagal memigrasi password ke bcrypt:', err);
            }
        }
        if (!passwordOk) {
            return res.status(401).json({ error: 'Password tidak sesuai' });
        }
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
// Ganti Password (pengguna yang sedang login)
router.post('/change-password', auth_middleware_1.authMiddleware, (req, res) => {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password) {
        return res.status(400).json({ error: 'Password saat ini dan password baru wajib diisi' });
    }
    if (String(new_password).length < 8) {
        return res.status(400).json({ error: 'Password baru minimal 8 karakter' });
    }
    if (current_password === new_password) {
        return res.status(400).json({ error: 'Password baru harus berbeda dari password saat ini' });
    }
    const user = database_1.query.get('SELECT id, password_hash FROM users WHERE id = ?', [req.user.id]);
    if (!user) {
        return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
    }
    const storedHash = String(user.password_hash || '');
    let currentOk = false;
    if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$') || storedHash.startsWith('$2y$')) {
        currentOk = bcryptjs_1.default.compareSync(current_password, storedHash);
    }
    else {
        currentOk = storedHash !== '' && current_password === storedHash;
    }
    if (!currentOk) {
        return res.status(401).json({ error: 'Password saat ini tidak sesuai' });
    }
    database_1.query.run('UPDATE users SET password_hash = ? WHERE id = ?', [bcryptjs_1.default.hashSync(new_password, 10), req.user.id]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'CHANGE_PASSWORD', 'users', req.user.id, `Pengguna ${req.user.username} mengganti password`, req.ip);
    return res.json({ message: 'Password berhasil diubah. Gunakan password baru pada login berikutnya.' });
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
