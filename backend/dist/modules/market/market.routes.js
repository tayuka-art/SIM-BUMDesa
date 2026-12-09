"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const uuid_1 = require("uuid");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
// 1. Market Statistics
router.get('/stats', auth_middleware_1.authMiddleware, (req, res) => {
    const bu = database_1.query.get("SELECT id FROM business_units WHERE unit_type = 'pasar' LIMIT 1");
    const buId = bu?.id;
    const totalUnits = database_1.query.get('SELECT COUNT(*) as count FROM market_units WHERE business_unit_id = ?', [buId])?.count || 0;
    const occupiedUnits = database_1.query.get("SELECT COUNT(*) as count FROM market_units WHERE business_unit_id = ? AND status = 'terisi'", [buId])?.count || 0;
    const availableUnits = database_1.query.get("SELECT COUNT(*) as count FROM market_units WHERE business_unit_id = ? AND status = 'tersedia'", [buId])?.count || 0;
    const overdueUnits = database_1.query.get("SELECT COUNT(*) as count FROM market_units WHERE business_unit_id = ? AND status = 'menunggak'", [buId])?.count || 0;
    const maintenanceUnits = database_1.query.get("SELECT COUNT(*) as count FROM market_units WHERE business_unit_id = ? AND status = 'pemeliharaan'", [buId])?.count || 0;
    const totalMerchants = database_1.query.get('SELECT COUNT(*) as count FROM merchants')?.count || 0;
    const chargesSum = database_1.query.get(`
    SELECT 
      SUM(amount_due) as totalBilled,
      SUM(amount_paid) as totalCollected,
      SUM(CASE WHEN status IN ('unpaid', 'overdue') THEN (amount_due - amount_paid) ELSE 0 END) as totalArrears
    FROM market_charges
  `);
    const monthlyCollections = database_1.query.all(`
    SELECT strftime('%Y-%m', payment_date) as month, SUM(amount) as total
    FROM payments
    WHERE business_unit_id = ?
    GROUP BY month
    ORDER BY month DESC
    LIMIT 6
  `, [buId]);
    res.json({
        totalUnits,
        occupiedUnits,
        availableUnits,
        overdueUnits,
        maintenanceUnits,
        occupancyRate: totalUnits > 0 ? Math.round(((occupiedUnits + overdueUnits) / totalUnits) * 100) : 0,
        totalMerchants,
        totalBilled: chargesSum?.totalBilled || 0,
        totalCollected: chargesSum?.totalCollected || 0,
        totalArrears: chargesSum?.totalArrears || 0,
        monthlyCollections
    });
});
// 2. Market Zones
router.get('/zones', auth_middleware_1.authMiddleware, (req, res) => {
    const zones = database_1.query.all(`
    SELECT z.*, 
      COUNT(u.id) as unitCount,
      SUM(CASE WHEN u.status = 'terisi' THEN 1 ELSE 0 END) as occupiedCount,
      SUM(CASE WHEN u.status = 'menunggak' THEN 1 ELSE 0 END) as overdueCount,
      SUM(CASE WHEN u.status = 'tersedia' THEN 1 ELSE 0 END) as availableCount
    FROM market_zones z
    LEFT JOIN market_units u ON u.zone_id = z.id
    GROUP BY z.id
    ORDER BY z.zone_code ASC
  `);
    res.json({ zones });
});
// 3. Market Units (with filter by zone, status, type, search)
router.get('/units', auth_middleware_1.authMiddleware, (req, res) => {
    const { zone_id, status, unit_type, search } = req.query;
    let sql = `
    SELECT u.*, z.zone_code as zoneCode, z.name as zoneName, z.color_code as zoneColor,
           o.id as occupancyId, o.start_date as occupancyStart, o.end_date as occupancyEnd, o.rate_agreed as rateAgreed,
           o.agreement_number as occupancyAgreementNumber,
           m.id as merchantId, m.full_name as merchantName, m.phone as merchantPhone, m.merchant_code as merchantCode,
           (SELECT SUM(amount_due - amount_paid) FROM market_charges WHERE market_unit_id = u.id AND status IN ('unpaid', 'overdue')) as totalDue
    FROM market_units u
    JOIN market_zones z ON z.id = u.zone_id
    LEFT JOIN market_occupancies o ON o.market_unit_id = u.id AND o.status = 'aktif'
    LEFT JOIN merchants m ON m.id = o.merchant_id
    WHERE 1=1
  `;
    const params = [];
    if (zone_id) {
        sql += ' AND u.zone_id = ?';
        params.push(zone_id);
    }
    if (status) {
        sql += ' AND u.status = ?';
        params.push(status);
    }
    if (unit_type) {
        sql += ' AND u.unit_type = ?';
        params.push(unit_type);
    }
    if (search) {
        sql += ' AND (u.unit_code LIKE ? OR m.full_name LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY u.unit_code ASC';
    const units = database_1.query.all(sql, params);
    res.json({ units });
});
// 4. Single Market Unit Details + Billing History & Ownership History
router.get('/units/:id', auth_middleware_1.authMiddleware, (req, res) => {
    const { id } = req.params;
    const unit = database_1.query.get(`
    SELECT u.*, z.zone_code as zoneCode, z.name as zoneName, z.color_code as zoneColor,
           o.id as occupancyId, o.start_date as occupancyStart, o.end_date as occupancyEnd, o.billing_cycle as billingCycle,
           o.rate_agreed as rateAgreed, o.agreement_number as agreementNumber,
           m.id as merchantId, m.full_name as merchantName, m.nik as merchantNik, m.phone as merchantPhone, m.merchant_code as merchantCode
    FROM market_units u
    JOIN market_zones z ON z.id = u.zone_id
    LEFT JOIN market_occupancies o ON o.market_unit_id = u.id AND o.status = 'aktif'
    LEFT JOIN merchants m ON m.id = o.merchant_id
    WHERE u.id = ?
  `, [id]);
    if (!unit) {
        return res.status(404).json({ error: 'Tempat usaha tidak ditemukan' });
    }
    const charges = database_1.query.all(`
    SELECT c.*, ct.name as chargeTypeName
    FROM market_charges c
    JOIN charge_types ct ON ct.id = c.charge_type_id
    WHERE c.market_unit_id = ?
    ORDER BY c.due_date DESC
    LIMIT 20
  `, [id]);
    const histories = database_1.query.all(`
    SELECT * FROM market_unit_histories 
    WHERE market_unit_id = ? 
    ORDER BY start_date DESC, created_at DESC
  `, [id]);
    res.json({ unit, charges, histories });
});
// 4b. Update Market Unit Details (Nama Pemilik, Status, Bukti, Harga, dll)
router.put('/units/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'petugas_pasar'), (req, res) => {
    const { id } = req.params;
    const { owner_name, ownership_status, ownership_proof, rental_proof, purchase_price, daily_rate, monthly_rate, annual_rate, status, area_m2, coord_x, coord_y, width, height } = req.body;
    const unit = database_1.query.get('SELECT id, unit_code FROM market_units WHERE id = ?', [id]);
    if (!unit)
        return res.status(404).json({ error: 'Unit kios tidak ditemukan' });
    database_1.query.run(`
    UPDATE market_units
    SET owner_name = COALESCE(?, owner_name),
        ownership_status = COALESCE(?, ownership_status),
        ownership_proof = COALESCE(?, ownership_proof),
        rental_proof = COALESCE(?, rental_proof),
        purchase_price = COALESCE(?, purchase_price),
        daily_rate = COALESCE(?, daily_rate),
        monthly_rate = COALESCE(?, monthly_rate),
        annual_rate = COALESCE(?, annual_rate),
        status = COALESCE(?, status),
        area_m2 = COALESCE(?, area_m2),
        coord_x = COALESCE(?, coord_x),
        coord_y = COALESCE(?, coord_y),
        width = COALESCE(?, width),
        height = COALESCE(?, height)
    WHERE id = ?
  `, [
        owner_name,
        ownership_status,
        ownership_proof,
        rental_proof,
        purchase_price !== undefined ? Number(purchase_price) : null,
        daily_rate !== undefined ? Number(daily_rate) : null,
        monthly_rate !== undefined ? Number(monthly_rate) : null,
        annual_rate !== undefined ? Number(annual_rate) : null,
        status,
        area_m2 !== undefined ? Number(area_m2) : null,
        coord_x !== undefined ? Number(coord_x) : null,
        coord_y !== undefined ? Number(coord_y) : null,
        width !== undefined ? Number(width) : null,
        height !== undefined ? Number(height) : null,
        id
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'UPDATE_MARKET_UNIT', 'market_units', id, `Memperbarui detil kios ${unit.unit_code}`);
    res.json({ message: 'Data tempat usaha berhasil diperbarui' });
});
// 4c. Batch Update Layout Coordinates (Drag & Drop Floor Plan)
router.patch('/units/layout/batch', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara'), (req, res) => {
    const { updates } = req.body;
    if (!Array.isArray(updates) || updates.length === 0) {
        return res.status(400).json({ error: 'Data koordinat layout tidak valid' });
    }
    database_1.query.transaction(() => {
        for (const item of updates) {
            if (item.id && item.coord_x !== undefined && item.coord_y !== undefined) {
                database_1.query.run(`
          UPDATE market_units 
          SET coord_x = ?, coord_y = ?
          WHERE id = ?
        `, [Number(item.coord_x), Number(item.coord_y), item.id]);
            }
        }
    });
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'UPDATE_MARKET_LAYOUT', 'market_units', 'batch', `Memperbarui tata letak visual ${updates.length} kios pada denah pasar`);
    res.json({ message: `Berhasil memperbarui letak ${updates.length} kios pada denah` });
});
// 4d. Add Unit History (Riwayat Kepemilikan / Sewa / Peralihan)
router.post('/units/:id/history', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'petugas_pasar'), (req, res) => {
    const { id } = req.params;
    const { change_type, party_name, id_number, phone, proof_document, start_date, end_date, price, notes } = req.body;
    if (!party_name || !start_date) {
        return res.status(400).json({ error: 'Nama pihak dan tanggal mulai wajib diisi' });
    }
    const historyId = (0, uuid_1.v4)();
    database_1.query.run(`
    INSERT INTO market_unit_histories 
    (id, market_unit_id, change_type, party_name, id_number, phone, proof_document, start_date, end_date, price, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
        historyId,
        id,
        change_type || 'sewa',
        party_name,
        id_number || null,
        phone || null,
        proof_document || null,
        start_date,
        end_date || null,
        price ? Number(price) : 0,
        notes || null
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'ADD_UNIT_HISTORY', 'market_unit_histories', historyId, `Menambah riwayat ${change_type || 'sewa'} untuk kios ${id} (${party_name})`);
    res.json({ message: 'Riwayat berhasil ditambahkan', id: historyId });
});
// 4e. Delete Unit History
router.delete('/units/history/:historyId', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'petugas_pasar'), (req, res) => {
    const { historyId } = req.params;
    database_1.query.run('DELETE FROM market_unit_histories WHERE id = ?', [historyId]);
    res.json({ message: 'Riwayat berhasil dihapus' });
});
// 5. Merchants List
router.get('/merchants', auth_middleware_1.authMiddleware, (req, res) => {
    const { search, status } = req.query;
    let sql = `
    SELECT m.*, 
      (SELECT COUNT(*) FROM market_occupancies WHERE merchant_id = m.id AND status = 'aktif') as activeUnitsCount,
      (SELECT SUM(amount_due - amount_paid) FROM market_charges WHERE merchant_id = m.id AND status IN ('unpaid', 'overdue')) as totalArrears
    FROM merchants m
    WHERE 1=1
  `;
    const params = [];
    if (search) {
        sql += ' AND (m.full_name LIKE ? OR m.merchant_code LIKE ? OR m.nik LIKE ?)';
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) {
        sql += ' AND m.status = ?';
        params.push(status);
    }
    sql += ' ORDER BY m.merchant_code ASC';
    const merchants = database_1.query.all(sql, params);
    res.json({ merchants });
});
// 6. Create Merchant
router.post('/merchants', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'petugas_pasar'), (req, res) => {
    const { full_name, nik, phone, address, business_type } = req.body;
    if (!full_name)
        return res.status(400).json({ error: 'Nama pedagang wajib diisi' });
    const org = database_1.query.get('SELECT id FROM organizations LIMIT 1');
    const count = database_1.query.get('SELECT COUNT(*) as c FROM merchants')?.c || 0;
    const merchant_code = `PED-${(count + 1).toString().padStart(4, '0')}`;
    const id = (0, uuid_1.v4)();
    database_1.query.run(`
    INSERT INTO merchants (id, organization_id, merchant_code, full_name, nik, phone, address, business_type, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'aktif')
  `, [id, org.id, merchant_code, full_name, nik || null, phone || null, address || null, business_type || 'umum']);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'CREATE_MERCHANT', 'merchants', id, `Menambahkan pedagang baru ${full_name} (${merchant_code})`);
    res.json({ message: 'Pedagang berhasil didaftarkan', id, merchant_code });
});
// 6b. Update Merchant (validasi sama seperti POST: nama wajib diisi)
router.put('/merchants/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'petugas_pasar'), (req, res) => {
    const { id } = req.params;
    const { full_name, nik, phone, address, business_type, status } = req.body;
    const existing = database_1.query.get('SELECT * FROM merchants WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Pedagang tidak ditemukan' });
    }
    if (!full_name || !String(full_name).trim()) {
        return res.status(400).json({ error: 'Nama pedagang wajib diisi' });
    }
    database_1.query.run(`
    UPDATE merchants
    SET full_name = ?, nik = ?, phone = ?, address = ?, business_type = ?, status = ?
    WHERE id = ?
  `, [
        String(full_name).trim(),
        nik !== undefined ? nik : existing.nik,
        phone !== undefined ? phone : existing.phone,
        address !== undefined ? address : existing.address,
        business_type || existing.business_type,
        status || existing.status,
        id
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'UPDATE_MERCHANT', 'merchants', id, `Memperbarui data pedagang ${String(full_name).trim()} (${existing.merchant_code})`);
    res.json({ message: 'Data pedagang berhasil diperbarui' });
});
// 6c. Delete Merchant — ditolak bila masih punya okupansi/tagihan aktif
router.delete('/merchants/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'petugas_pasar'), (req, res) => {
    const { id } = req.params;
    const existing = database_1.query.get('SELECT * FROM merchants WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Pedagang tidak ditemukan' });
    }
    const activeOccupancy = database_1.query.get("SELECT COUNT(*) as c FROM market_occupancies WHERE merchant_id = ? AND status = 'aktif'", [id])?.c || 0;
    if (activeOccupancy > 0) {
        return res.status(400).json({ error: 'Pedagang tidak dapat dihapus karena masih memiliki okupansi aktif di pasar' });
    }
    const activeCharges = database_1.query.get("SELECT COUNT(*) as c FROM market_charges WHERE merchant_id = ? AND status IN ('unpaid', 'partial', 'overdue') AND (amount_due - amount_paid) > 0", [id])?.c || 0;
    if (activeCharges > 0) {
        return res.status(400).json({ error: 'Pedagang tidak dapat dihapus karena masih memiliki tagihan yang belum lunas' });
    }
    database_1.query.run('DELETE FROM merchants WHERE id = ?', [id]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'DELETE_MERCHANT', 'merchants', id, `Menghapus pedagang ${existing.full_name} (${existing.merchant_code})`);
    res.json({ message: 'Pedagang berhasil dihapus' });
});
// 7. Occupancies & Agreements
router.post('/occupancies', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'petugas_pasar'), (req, res) => {
    const { market_unit_id, merchant_id, start_date, end_date, billing_cycle, rate_agreed, agreement_number } = req.body;
    if (!market_unit_id || !merchant_id || !rate_agreed) {
        return res.status(400).json({ error: 'Data tempat usaha, pedagang, dan tarif sewa wajib diisi' });
    }
    // Cek apakah tempat usaha sedang terisi
    const existing = database_1.query.get("SELECT id FROM market_occupancies WHERE market_unit_id = ? AND status = 'aktif'", [market_unit_id]);
    if (existing) {
        return res.status(400).json({ error: 'Tempat usaha ini sedang terisi oleh kontrak lain yang masih aktif' });
    }
    const id = (0, uuid_1.v4)();
    database_1.query.transaction(() => {
        database_1.query.run(`
      INSERT INTO market_occupancies (id, market_unit_id, merchant_id, start_date, end_date, billing_cycle, rate_agreed, status, agreement_number)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'aktif', ?)
    `, [id, market_unit_id, merchant_id, start_date, end_date || null, billing_cycle || 'bulanan', rate_agreed, agreement_number || `SPK/PSR/${id.slice(0, 6)}/2026`]);
        database_1.query.run(`UPDATE market_units SET status = 'terisi' WHERE id = ?`, [market_unit_id]);
    });
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'CREATE_OCCUPANCY', 'market_occupancies', id, `Penempatan pedagang pada unit tempat usaha`);
    res.json({ message: 'Penempatan pedagang berhasil disimpan', id });
});
// 8. Charges List
router.get('/charges', auth_middleware_1.authMiddleware, (req, res) => {
    const { status, merchant_id, unit_id } = req.query;
    let sql = `
    SELECT c.*, ct.name as chargeTypeName, m.full_name as merchantName, m.merchant_code as merchantCode,
           u.unit_code as unitCode, z.name as zoneName
    FROM market_charges c
    JOIN charge_types ct ON ct.id = c.charge_type_id
    JOIN merchants m ON m.id = c.merchant_id
    LEFT JOIN market_units u ON u.id = c.market_unit_id
    LEFT JOIN market_zones z ON z.id = u.zone_id
    WHERE 1=1
  `;
    const params = [];
    if (status) {
        sql += ' AND c.status = ?';
        params.push(status);
    }
    if (merchant_id) {
        sql += ' AND c.merchant_id = ?';
        params.push(merchant_id);
    }
    if (unit_id) {
        sql += ' AND c.market_unit_id = ?';
        params.push(unit_id);
    }
    sql += ' ORDER BY c.due_date DESC LIMIT 100';
    const charges = database_1.query.all(sql, params);
    res.json({ charges });
});
// 9. Record Payment (With Idempotency Key, partial payment support, auto-allocation to charges)
router.post('/payments', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'petugas_pasar'), (req, res) => {
    const { merchant_id, amount, method, notes, charge_id, idempotency_key } = req.body;
    if (!merchant_id || !amount || amount <= 0) {
        return res.status(400).json({ error: 'Pedagang dan nominal pembayaran yang valid wajib diisi' });
    }
    // Idempotency check to prevent duplicate sync submissions
    if (idempotency_key) {
        const existing = database_1.query.get('SELECT response_body, status_code FROM idempotency_keys WHERE key = ?', [idempotency_key]);
        if (existing) {
            return res.status(existing.status_code).json(JSON.parse(existing.response_body));
        }
    }
    const bu = database_1.query.get("SELECT id FROM business_units WHERE unit_type = 'pasar' LIMIT 1");
    const buId = bu?.id;
    const paymentId = (0, uuid_1.v4)();
    const refNum = `KWT-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;
    let responseData;
    database_1.query.transaction(() => {
        // 1. Catat payment
        database_1.query.run(`
      INSERT INTO payments (id, business_unit_id, merchant_id, payment_date, amount, method, reference_number, collected_by, notes, idempotency_key)
      VALUES (?, ?, ?, date('now'), ?, ?, ?, ?, ?, ?)
    `, [paymentId, buId, merchant_id, amount, method || 'tunai', refNum, req.user?.id || null, notes || 'Pembayaran sewa/retribusi', idempotency_key || null]);
        // 2. Alokasikan ke tagihan
        let remainingAmount = Number(amount);
        // Ambil tagihan yang belum lunas milik pedagang ini (prioritas jatuh tempo terlama)
        let pendingCharges = [];
        if (charge_id) {
            const c = database_1.query.get('SELECT * FROM market_charges WHERE id = ?', [charge_id]);
            if (c)
                pendingCharges = [c];
        }
        else {
            pendingCharges = database_1.query.all(`
        SELECT * FROM market_charges 
        WHERE merchant_id = ? AND status IN ('unpaid', 'partial', 'overdue')
        ORDER BY due_date ASC
      `, [merchant_id]);
        }
        for (const ch of pendingCharges) {
            if (remainingAmount <= 0)
                break;
            const unpaidCharge = ch.amount_due - ch.amount_paid;
            const allocate = Math.min(remainingAmount, unpaidCharge);
            database_1.query.run(`
        INSERT INTO payment_allocations (id, payment_id, charge_id, amount)
        VALUES (?, ?, ?, ?)
      `, [(0, uuid_1.v4)(), paymentId, ch.id, allocate]);
            const newPaid = ch.amount_paid + allocate;
            const newStatus = newPaid >= ch.amount_due ? 'paid' : 'partial';
            database_1.query.run(`
        UPDATE market_charges
        SET amount_paid = ?, status = ?
        WHERE id = ?
      `, [newPaid, newStatus, ch.id]);
            // Jika tagihan lunas dan unitnya sebelumnya 'menunggak', periksa apakah masih ada tunggakan lain
            if (ch.market_unit_id && newStatus === 'paid') {
                const otherOverdue = database_1.query.get(`
          SELECT COUNT(*) as c FROM market_charges 
          WHERE market_unit_id = ? AND status IN ('unpaid', 'overdue')
        `, [ch.market_unit_id]);
                if (otherOverdue?.c === 0) {
                    database_1.query.run(`UPDATE market_units SET status = 'terisi' WHERE id = ?`, [ch.market_unit_id]);
                }
            }
            remainingAmount -= allocate;
        }
        responseData = {
            message: 'Pembayaran berhasil dicatat',
            paymentId,
            referenceNumber: refNum,
            amount,
            method: method || 'tunai',
            date: new Date().toISOString().split('T')[0]
        };
        // Simpan idempotency key jika disediakan
        if (idempotency_key) {
            database_1.query.run(`
        INSERT INTO idempotency_keys (key, route, response_body, status_code)
        VALUES (?, '/api/market/payments', ?, 200)
      `, [idempotency_key, JSON.stringify(responseData)]);
        }
    });
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'CREATE_PAYMENT', 'payments', paymentId, `Penerimaan kas pasar Rp ${Number(amount).toLocaleString('id-ID')} via ${method || 'tunai'} (No: ${refNum})`);
    return res.json(responseData);
});
// 10. Arrears (Tunggakan) Summary & Detailed List
router.get('/arrears', auth_middleware_1.authMiddleware, (req, res) => {
    const arrearsList = database_1.query.all(`
    SELECT m.id as merchantId, m.full_name as merchantName, m.phone as merchantPhone, m.merchant_code as merchantCode,
           u.id as unitId, u.unit_code as unitCode, z.name as zoneName,
           COUNT(c.id) as overdueCount,
           SUM(c.amount_due - c.amount_paid) as totalArrears,
           MIN(c.due_date) as oldestDueDate
    FROM market_charges c
    JOIN merchants m ON m.id = c.merchant_id
    LEFT JOIN market_units u ON u.id = c.market_unit_id
    LEFT JOIN market_zones z ON z.id = u.zone_id
    WHERE c.status IN ('unpaid', 'overdue')
    GROUP BY m.id, u.id
    ORDER BY totalArrears DESC
  `);
    const summary = database_1.query.get(`
    SELECT 
      COUNT(DISTINCT merchant_id) as totalDebtors,
      COUNT(id) as totalOverdueBills,
      SUM(amount_due - amount_paid) as grandTotalArrears
    FROM market_charges
    WHERE status IN ('unpaid', 'overdue')
  `);
    res.json({
        summary: {
            totalDebtors: summary?.totalDebtors || 0,
            totalOverdueBills: summary?.totalOverdueBills || 0,
            grandTotalArrears: summary?.grandTotalArrears || 0
        },
        arrears: arrearsList
    });
});
exports.default = router;
