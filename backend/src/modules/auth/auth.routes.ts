import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../../db/database';
import { JWT_SECRET, authMiddleware } from '../../middleware/auth.middleware';
import { recordAuditLog } from '../../middleware/audit.middleware';

const router = Router();

// Login
router.post('/login', (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username) {
    return res.status(400).json({ error: 'Username wajib diisi' });
  }

  const user = query.get<any>(`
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

  const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '7d' });

  recordAuditLog(user.id, 'LOGIN', 'users', user.id, `Pengguna ${user.username} (${user.roleDisplayName}) berhasil login`, req.ip);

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
router.get('/me', authMiddleware, (req: Request, res: Response) => {
  const user = query.get<any>(`
    SELECT u.id, u.username, u.full_name as fullName, u.email, u.phone, u.organization_id as organizationId,
           r.name as role, r.display_name as roleDisplayName, ur.business_unit_id as businessUnitId,
           o.name as organizationName, o.village_name as villageName, bu.name as businessUnitName
    FROM users u
    JOIN organizations o ON o.id = u.organization_id
    LEFT JOIN user_roles ur ON ur.user_id = u.id
    LEFT JOIN roles r ON r.id = ur.role_id
    LEFT JOIN business_units bu ON bu.id = ur.business_unit_id
    WHERE u.id = ?
  `, [req.user!.id]);

  if (!user) {
    return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
  }

  return res.json({ user });
});

// List all personas for fast role switching in demo mode
router.get('/personas', (req: Request, res: Response) => {
  const users = query.all<any>(`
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

export default router;
