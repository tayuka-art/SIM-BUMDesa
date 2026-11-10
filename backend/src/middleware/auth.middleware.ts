import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../db/database';

const JWT_SECRET = process.env.JWT_SECRET || 'bumdesa-sejahtera-secret-key-2026';

export interface AuthenticatedUser {
  id: string;
  username: string;
  fullName: string;
  organizationId: string;
  role: string;
  businessUnitId: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // If no header, check if query token or fallback to demo user for seamless local PWA
    const token = req.query.token as string;
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as AuthenticatedUser;
        req.user = decoded;
        return next();
      } catch (err) {
        return res.status(401).json({ error: 'Token tidak valid' });
      }
    }

    // Default fallback to first active admin/direktur user for smooth development & offline demo
    const defaultUser = query.get<any>(`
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
    const decoded = jwt.verify(token, JWT_SECRET) as AuthenticatedUser;
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token kadaluarsa atau tidak valid' });
  }
}

export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Silakan login terlebih dahulu' });
    }
    if (req.user.role === 'admin' || allowedRoles.includes(req.user.role)) {
      return next();
    }
    return res.status(403).json({ error: `Akses ditolak: peran '${req.user.role}' tidak berwenang untuk aksi ini` });
  };
}

export { JWT_SECRET };
