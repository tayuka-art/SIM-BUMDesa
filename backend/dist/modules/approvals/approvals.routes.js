"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
// 1. List Approval Requests
router.get('/', auth_middleware_1.authMiddleware, (req, res) => {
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
    const params = [];
    if (status) {
        sql += ' AND a.status = ?';
        params.push(status);
    }
    sql += ' ORDER BY a.requested_at DESC';
    const approvals = database_1.query.all(sql, params);
    res.json({ approvals });
});
// 2. Decide Approval (Approve / Reject)
router.post('/:id/decide', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur'), (req, res) => {
    const { id } = req.params;
    const { decision, notes } = req.body; // decision: 'approved' | 'rejected'
    if (!['approved', 'rejected'].includes(decision)) {
        return res.status(400).json({ error: "Keputusan harus berupa 'approved' atau 'rejected'" });
    }
    const app = database_1.query.get('SELECT * FROM approvals WHERE id = ?', [id]);
    if (!app)
        return res.status(404).json({ error: 'Pengajuan persetujuan tidak ditemukan' });
    database_1.query.run(`
    UPDATE approvals
    SET status = ?, approved_by = ?, notes = ?, decided_at = datetime('now')
    WHERE id = ?
  `, [decision, req.user.id, notes || null, id]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'DECIDE_APPROVAL', 'approvals', id, `Keputusan '${decision}' untuk pengajuan ${app.entity_type}`);
    res.json({ message: `Persetujuan berhasil diproses dengan status '${decision}'` });
});
exports.default = router;
