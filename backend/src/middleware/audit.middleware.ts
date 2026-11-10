import { query } from '../db/database';
import { v4 as uuidv4 } from 'uuid';

export function recordAuditLog(
  actorUserId: string | null,
  action: string,
  entityType: string,
  entityId: string | null,
  details: string,
  ipAddress?: string
) {
  try {
    query.run(`
      INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [uuidv4(), actorUserId, action, entityType, entityId, details, ipAddress || '127.0.0.1']);
  } catch (err) {
    console.error('[Audit Log] Gagal menyimpan log audit:', err);
  }
}
