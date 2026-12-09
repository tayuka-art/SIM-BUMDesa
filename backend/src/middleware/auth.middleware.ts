import dotenv from 'dotenv';
import path from 'node:path';
// Muat .env backend sedini mungkin (server.ts juga memuatnya sebagai import
// pertama; pemanggilan ganda tidak masalah karena dotenv tidak menimpa
// variabel yang sudah ada). Tanpa ini, modul auth yang diimpor sebelum
// dotenv.config() tidak akan melihat JWT_SECRET.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// JWT_SECRET WAJIB diisi lewat environment (.env). Tidak ada nilai default:
// secret lama yang tertulis di kode sudah bocor di repo publik, sehingga
// siapa pun bisa memalsukan token admin bila secret default tetap dipakai.
const JWT_SECRET: string = (() => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) {
    throw new Error(
      '[SECURITY] JWT_SECRET belum diatur atau terlalu pendek (minimal 32 karakter). ' +
      'Salin backend/.env.example menjadi backend/.env lalu isi JWT_SECRET dengan string acak, contoh: ' +
      'node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"'
    );
  }
  if (s === 'bumdesa-sejahtera-secret-key-2026') {
    throw new Error(
      '[SECURITY] JWT_SECRET masih memakai nilai lama yang sudah bocor di repo publik. ' +
      'Ganti dengan string acak baru (lihat backend/.env.example).'
    );
  }
  return s;
})();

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
    // Token juga diterima lewat query (?token=...) untuk unduhan file langsung.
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

    // PERBAIKAN KEAMANAN: tanpa token yang valid, permintaan DITOLAK (401).
    // Fallback lama yang otomatis memakai user admin pertama sudah dihapus:
    // fallback itu membuat seluruh API bisa diakses siapa pun tanpa login.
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
