import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../db/database';
import { authMiddleware, requireRole } from '../../middleware/auth.middleware';
import { recordAuditLog } from '../../middleware/audit.middleware';

const router = Router();

// 1. Get Complete CALK Document
router.get('/', authMiddleware, (req: Request, res: Response) => {
  const report = query.get<any>(`
    SELECT * FROM financial_reports 
    WHERE report_type = 'posisi_keuangan' 
    ORDER BY version_number DESC, snapshot_at DESC 
    LIMIT 1
  `);

  if (!report) {
    return res.status(404).json({ error: 'Laporan keuangan belum tersedia' });
  }

  const notes = query.all<any>(`
    SELECT * FROM calk_notes 
    WHERE report_id = ? 
    ORDER BY order_index ASC
  `, [report.id]);

  const fullNotes = notes.map(n => {
    const values = query.all<any>(`
      SELECT * FROM calk_note_values 
      WHERE note_id = ? 
      ORDER BY id ASC
    `, [n.id]);
    return {
      ...n,
      values
    };
  });

  const org = query.get<any>('SELECT * FROM organizations LIMIT 1');

  res.json({
    report,
    organization: org,
    notes: fullNotes
  });
});

// 2. Update a CALK Note Narrative
router.put('/notes/:id', authMiddleware, requireRole('admin', 'bendahara', 'direktur'), (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, narrative } = req.body;

  const note = query.get<any>('SELECT * FROM calk_notes WHERE id = ?', [id]);
  if (!note) return res.status(404).json({ error: 'Catatan CALK tidak ditemukan' });

  query.run(`
    UPDATE calk_notes
    SET title = ?, narrative = ?
    WHERE id = ?
  `, [title || note.title, narrative || note.narrative, id]);

  recordAuditLog(req.user!.id, 'UPDATE_CALK_NOTE', 'calk_notes', id, `Pembaruan Catatan CALK: ${note.title}`);

  res.json({ message: 'Catatan pengungkapan CALK berhasil diperbarui' });
});

// 3. Add Custom Note to CALK
router.post('/notes', authMiddleware, requireRole('admin', 'bendahara'), (req: Request, res: Response) => {
  const { report_id, note_code, category, title, narrative } = req.body;
  if (!title || !narrative) {
    return res.status(400).json({ error: 'Judul dan uraian pengungkapan wajib diisi' });
  }

  const report = query.get<any>('SELECT id FROM financial_reports ORDER BY version_number DESC LIMIT 1');
  const rId = report_id || report?.id;

  const id = uuidv4();
  const count = query.get<any>('SELECT COUNT(*) as c FROM calk_notes WHERE report_id = ?', [rId])?.c || 0;

  query.run(`
    INSERT INTO calk_notes (id, report_id, note_code, category, title, narrative, order_index)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [id, rId, note_code || `CALK-${(count + 1).toString().padStart(2, '0')}`, category || 'pengungkapan_lain', title, narrative, count + 1]);

  recordAuditLog(req.user!.id, 'CREATE_CALK_NOTE', 'calk_notes', id, `Menambahkan Catatan CALK baru: ${title}`);

  res.json({ message: 'Catatan CALK berhasil ditambahkan', id });
});

export default router;
