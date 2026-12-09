import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../db/database';
import { authMiddleware, requireRole } from '../../middleware/auth.middleware';
import { recordAuditLog } from '../../middleware/audit.middleware';

const router = Router();

// 1. Get Sync Status & Pending Outbox
router.get('/status', authMiddleware, (req: Request, res: Response) => {
  const pendingOutbox = query.all<any>(`
    SELECT * FROM sync_outbox WHERE status = 'pending' ORDER BY created_at ASC LIMIT 50
  `);

  const conflicts = query.all<any>(`
    SELECT * FROM sync_conflicts WHERE resolution_status = 'pending' ORDER BY id DESC
  `);

  const stats = query.get<any>(`
    SELECT 
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingCount,
      SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sentCount,
      SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failedCount
    FROM sync_outbox
  `);

  res.json({
    status: 'online',
    lastSyncAt: new Date().toISOString(),
    stats: {
      pending: stats?.pendingCount || 0,
      sent: stats?.sentCount || 0,
      failed: stats?.failedCount || 0,
      conflicts: conflicts.length
    },
    pendingOutbox,
    conflicts
  });
});

// 2. Client Push Batch (from PWA Offline Queue)
router.post('/push', authMiddleware, requireRole('admin', 'direktur', 'bendahara', 'petugas_pasar', 'pengelola_pangan'), (req: Request, res: Response) => {
  const { queue } = req.body; // array of offline transactions
  if (!Array.isArray(queue) || queue.length === 0) {
    return res.status(400).json({ error: 'Antrean transaksi kosong' });
  }

  let successCount = 0;
  let duplicateCount = 0;
  const processedIds: string[] = [];

  query.transaction(() => {
    for (const item of queue) {
      const idempotencyKey = item.idempotency_key || item.id;

      // Check if already processed
      const existing = query.get<any>('SELECT key FROM idempotency_keys WHERE key = ?', [idempotencyKey]);
      if (existing) {
        duplicateCount++;
        processedIds.push(item.id);
        continue;
      }

      // Process depending on item.type
      if (item.type === 'market_payment') {
        const payload = item.payload;
        const paymentId = uuidv4();
        const refNum = `KWT-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;
        const bu = query.get<any>("SELECT id FROM business_units WHERE unit_type = 'pasar' LIMIT 1");

        query.run(`
          INSERT INTO payments (id, business_unit_id, merchant_id, payment_date, amount, method, reference_number, notes, idempotency_key)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [paymentId, bu?.id, payload.merchant_id, payload.date || dateNow(), payload.amount, payload.method || 'tunai', refNum, payload.notes || 'Sinkronisasi offline PWA', idempotencyKey]);

        // Allocate to charges
        if (payload.charge_id) {
          query.run(`
            UPDATE market_charges 
            SET amount_paid = amount_paid + ?, status = 'paid'
            WHERE id = ?
          `, [payload.amount, payload.charge_id]);

          query.run(`
            INSERT INTO payment_allocations (id, payment_id, charge_id, amount)
            VALUES (?, ?, ?, ?)
          `, [uuidv4(), paymentId, payload.charge_id, payload.amount]);
        }

        query.run(`
          INSERT INTO idempotency_keys (key, route, response_body, status_code)
          VALUES (?, '/api/sync/push', '{"status":"ok"}', 200)
        `, [idempotencyKey]);

        successCount++;
        processedIds.push(item.id);
      } else if (item.type === 'livestock_event') {
        const payload = item.payload;
        const eventId = uuidv4();

        query.run(`
          INSERT INTO livestock_events (id, batch_id, event_date, event_type, count_change, weight_kg, cost_amount, description)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [eventId, payload.batch_id, payload.event_date || dateNow(), payload.event_type, payload.count_change || 0, payload.weight_kg || 0, payload.cost_amount || 0, payload.description || 'Sinkronisasi offline']);

        query.run(`
          INSERT INTO idempotency_keys (key, route, response_body, status_code)
          VALUES (?, '/api/sync/push', '{"status":"ok"}', 200)
        `, [idempotencyKey]);

        successCount++;
        processedIds.push(item.id);
      }
    }
  });

  recordAuditLog(req.user?.id || null, 'SYNC_BATCH_PUSH', 'sync_outbox', null, `Sinkronisasi batch offline PWA: ${successCount} berhasil, ${duplicateCount} terdeteksi duplikat`);

  res.json({
    message: `Sinkronisasi selesai: ${successCount} transaksi diproses, ${duplicateCount} duplikasi dicegah`,
    successCount,
    duplicateCount,
    processedIds
  });
});

function dateNow() {
  return new Date().toISOString().split('T')[0];
}

export default router;
