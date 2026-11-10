import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../db/database';
import { authMiddleware, requireRole } from '../../middleware/auth.middleware';
import { recordAuditLog } from '../../middleware/audit.middleware';

const router = Router();

// 1. List Approval Requests
router.get('/', authMiddleware, (req: Request, res: Response) => {
  const { status } = req.query;
  let sql = `
    SELECT a.*, 
      u1.full_name as requestedByName,
      u2.full_name as approvedByName
    FROM approvals a
    JOIN users u1 ON u1.id = a.requested_by
    LEFT JOIN users u2 ON u2.id = a.approved_by
    WHERE 1=1
  `;
  const params: any[] = [];
  if (status) {
    sql += ' AND a.status = ?';
    params.push(status);
  }
  sql += ' ORDER BY a.requested_at DESC';

  const approvals = query.all<any>(sql, params);
  res.json({ approvals });
});

// 2. Decide Approval (Approve / Reject)
router.post('/:id/decide', authMiddleware, requireRole('admin', 'direktur'), (req: Request, res: Response) => {
  const { id } = req.params;
  const { decision, notes } = req.body; // decision: 'approved' | 'rejected'

  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ error: "Keputusan harus berupa 'approved' atau 'rejected'" });
  }

  const app = query.get<any>('SELECT * FROM approvals WHERE id = ?', [id]);
  if (!app) return res.status(404).json({ error: 'Pengajuan persetujuan tidak ditemukan' });

  query.run(`
    UPDATE approvals
    SET status = ?, approved_by = ?, notes = ?, decided_at = datetime('now')
    WHERE id = ?
  `, [decision, req.user!.id, notes || null, id]);

  recordAuditLog(req.user!.id, 'DECIDE_APPROVAL', 'approvals', id, `Keputusan '${decision}' untuk pengajuan ${app.entity_type}`);

  res.json({ message: `Persetujuan berhasil diproses dengan status '${decision}'` });
});

export default router;
