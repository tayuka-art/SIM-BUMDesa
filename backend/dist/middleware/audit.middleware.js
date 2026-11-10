"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordAuditLog = recordAuditLog;
const database_1 = require("../db/database");
const uuid_1 = require("uuid");
function recordAuditLog(actorUserId, action, entityType, entityId, details, ipAddress) {
    try {
        database_1.query.run(`
      INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [(0, uuid_1.v4)(), actorUserId, action, entityType, entityId, details, ipAddress || '127.0.0.1']);
    }
    catch (err) {
        console.error('[Audit Log] Gagal menyimpan log audit:', err);
    }
}
