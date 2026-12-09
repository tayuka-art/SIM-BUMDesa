"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const uuid_1 = require("uuid");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
// 1. Get Sync Status & Pending Outbox
router.get('/status', auth_middleware_1.authMiddleware, (req, res) => {
    const pendingOutbox = database_1.query.all(`
    SELECT * FROM sync_outbox WHERE status = 'pending' ORDER BY created_at ASC LIMIT 50
  `);
    const conflicts = database_1.query.all(`
    SELECT * FROM sync_conflicts WHERE resolution_status = 'pending' ORDER BY id DESC
  `);
    const stats = database_1.query.get(`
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
router.post('/push', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'petugas_pasar', 'pengelola_pangan'), (req, res) => {
    const { queue } = req.body; // array of offline transactions
    if (!Array.isArray(queue) || queue.length === 0) {
        return res.status(400).json({ error: 'Antrean transaksi kosong' });
    }
    let successCount = 0;
    let duplicateCount = 0;
    const processedIds = [];
    database_1.query.transaction(() => {
        for (const item of queue) {
            const idempotencyKey = item.idempotency_key || item.id;
            // Check if already processed
            const existing = database_1.query.get('SELECT key FROM idempotency_keys WHERE key = ?', [idempotencyKey]);
            if (existing) {
                duplicateCount++;
                processedIds.push(item.id);
                continue;
            }
            // Process depending on item.type
            if (item.type === 'market_payment') {
                const payload = item.payload;
                const paymentId = (0, uuid_1.v4)();
                const refNum = `KWT-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;
                const bu = database_1.query.get("SELECT id FROM business_units WHERE unit_type = 'pasar' LIMIT 1");
                database_1.query.run(`
          INSERT INTO payments (id, business_unit_id, merchant_id, payment_date, amount, method, reference_number, notes, idempotency_key)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [paymentId, bu?.id, payload.merchant_id, payload.date || dateNow(), payload.amount, payload.method || 'tunai', refNum, payload.notes || 'Sinkronisasi offline PWA', idempotencyKey]);
                // Allocate to charges
                if (payload.charge_id) {
                    database_1.query.run(`
            UPDATE market_charges 
            SET amount_paid = amount_paid + ?, status = 'paid'
            WHERE id = ?
          `, [payload.amount, payload.charge_id]);
                    database_1.query.run(`
            INSERT INTO payment_allocations (id, payment_id, charge_id, amount)
            VALUES (?, ?, ?, ?)
          `, [(0, uuid_1.v4)(), paymentId, payload.charge_id, payload.amount]);
                }
                database_1.query.run(`
          INSERT INTO idempotency_keys (key, route, response_body, status_code)
          VALUES (?, '/api/sync/push', '{"status":"ok"}', 200)
        `, [idempotencyKey]);
                successCount++;
                processedIds.push(item.id);
            }
            else if (item.type === 'livestock_event') {
                const payload = item.payload;
                const eventId = (0, uuid_1.v4)();
                database_1.query.run(`
          INSERT INTO livestock_events (id, batch_id, event_date, event_type, count_change, weight_kg, cost_amount, description)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [eventId, payload.batch_id, payload.event_date || dateNow(), payload.event_type, payload.count_change || 0, payload.weight_kg || 0, payload.cost_amount || 0, payload.description || 'Sinkronisasi offline']);
                database_1.query.run(`
          INSERT INTO idempotency_keys (key, route, response_body, status_code)
          VALUES (?, '/api/sync/push', '{"status":"ok"}', 200)
        `, [idempotencyKey]);
                successCount++;
                processedIds.push(item.id);
            }
        }
    });
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'SYNC_BATCH_PUSH', 'sync_outbox', null, `Sinkronisasi batch offline PWA: ${successCount} berhasil, ${duplicateCount} terdeteksi duplikat`);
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
exports.default = router;
