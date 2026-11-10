"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const router = (0, express_1.Router)();
router.get('/', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'pengawas', 'bendahara'), (req, res) => {
    const { action, entity_type, limit = 500 } = req.query;
    let sql = `
    SELECT al.*, u.full_name as actorName, u.username as actorUsername, r.display_name as actorRole
    FROM audit_logs al
    LEFT JOIN users u ON u.id = al.actor_user_id
    LEFT JOIN user_roles ur ON ur.user_id = u.id
    LEFT JOIN roles r ON r.id = ur.role_id
    WHERE 1=1
  `;
    const params = [];
    if (action) {
        sql += ' AND al.action = ?';
        params.push(action);
    }
    if (entity_type) {
        sql += ' AND al.entity_type = ?';
        params.push(entity_type);
    }
    sql += ' ORDER BY al.occurred_at DESC LIMIT ?';
    params.push(Number(limit) || 50);
    const logs = database_1.query.all(sql, params);
    const actions = database_1.query.all('SELECT DISTINCT action FROM audit_logs ORDER BY action ASC');
    res.json({ logs, actions: actions.map(a => a.action) });
});
exports.default = router;
