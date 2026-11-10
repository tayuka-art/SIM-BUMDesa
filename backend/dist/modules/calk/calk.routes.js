"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const uuid_1 = require("uuid");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
// 1. Get Complete CALK Document
router.get('/', auth_middleware_1.authMiddleware, (req, res) => {
    const report = database_1.query.get(`
    SELECT * FROM financial_reports 
    WHERE report_type = 'posisi_keuangan' 
    ORDER BY version_number DESC, snapshot_at DESC 
    LIMIT 1
  `);
    if (!report) {
        return res.status(404).json({ error: 'Laporan keuangan belum tersedia' });
    }
    const notes = database_1.query.all(`
    SELECT * FROM calk_notes 
    WHERE report_id = ? 
    ORDER BY order_index ASC
  `, [report.id]);
    const fullNotes = notes.map(n => {
        const values = database_1.query.all(`
      SELECT * FROM calk_note_values 
      WHERE note_id = ? 
      ORDER BY id ASC
    `, [n.id]);
        return {
            ...n,
            values
        };
    });
    const org = database_1.query.get('SELECT * FROM organizations LIMIT 1');
    res.json({
        report,
        organization: org,
        notes: fullNotes
    });
});
// 2. Update a CALK Note Narrative
router.put('/notes/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id } = req.params;
    const { title, narrative } = req.body;
    const note = database_1.query.get('SELECT * FROM calk_notes WHERE id = ?', [id]);
    if (!note)
        return res.status(404).json({ error: 'Catatan CALK tidak ditemukan' });
    database_1.query.run(`
    UPDATE calk_notes
    SET title = ?, narrative = ?
    WHERE id = ?
  `, [title || note.title, narrative || note.narrative, id]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'UPDATE_CALK_NOTE', 'calk_notes', id, `Pembaruan Catatan CALK: ${note.title}`);
    res.json({ message: 'Catatan pengungkapan CALK berhasil diperbarui' });
});
// 3. Add Custom Note to CALK
router.post('/notes', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara'), (req, res) => {
    const { report_id, note_code, category, title, narrative } = req.body;
    if (!title || !narrative) {
        return res.status(400).json({ error: 'Judul dan uraian pengungkapan wajib diisi' });
    }
    const report = database_1.query.get('SELECT id FROM financial_reports ORDER BY version_number DESC LIMIT 1');
    const rId = report_id || report?.id;
    const id = (0, uuid_1.v4)();
    const count = database_1.query.get('SELECT COUNT(*) as c FROM calk_notes WHERE report_id = ?', [rId])?.c || 0;
    database_1.query.run(`
    INSERT INTO calk_notes (id, report_id, note_code, category, title, narrative, order_index)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [id, rId, note_code || `CALK-${(count + 1).toString().padStart(2, '0')}`, category || 'pengungkapan_lain', title, narrative, count + 1]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'CREATE_CALK_NOTE', 'calk_notes', id, `Menambahkan Catatan CALK baru: ${title}`);
    res.json({ message: 'Catatan CALK berhasil ditambahkan', id });
});
exports.default = router;
