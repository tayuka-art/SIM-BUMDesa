"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const uuid_1 = require("uuid");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
// 1. Food Security Dashboard Stats
router.get('/stats', auth_middleware_1.authMiddleware, (req, res) => {
    const bu = database_1.query.get("SELECT id FROM business_units WHERE unit_type = 'peternakan' LIMIT 1");
    const buId = bu?.id;
    const totalPrograms = database_1.query.get('SELECT COUNT(*) as c FROM food_programs WHERE business_unit_id = ?', [buId])?.c || 0;
    const totalPartners = database_1.query.get('SELECT COUNT(*) as c, SUM(member_count) as members, SUM(initial_capital) as capital FROM program_partners');
    const livestockSummary = database_1.query.get(`
    SELECT 
      SUM(current_count) as totalLivestock,
      SUM(birth_count) as totalBirths,
      SUM(death_count) as totalDeaths,
      SUM(sold_count) as totalSold
    FROM livestock_batches WHERE status = 'aktif'
  `);
    const fishSummary = database_1.query.get(`
    SELECT 
      COUNT(*) as pondCount,
      SUM(current_estimate) as totalFish,
      SUM(feed_consumed_kg) as totalFeedConsumed
    FROM fish_batches WHERE status = 'pemeliharaan'
  `);
    const cropSummary = database_1.query.get(`
    SELECT 
      COUNT(*) as totalCrops,
      SUM(land_area_ha) as totalAreaHa,
      SUM(actual_yield_kg) as totalYieldKg
    FROM crop_cycles
  `);
    const inventorySummary = database_1.query.get(`
    SELECT 
      COUNT(*) as totalItems,
      SUM(quantity_on_hand * unit_cost) as totalInventoryValue
    FROM inventory_items WHERE business_unit_id = ?
  `, [buId]);
    const salesSummary = database_1.query.get(`
    SELECT 
      SUM(total_amount) as totalSalesAmount,
      COUNT(*) as totalSalesCount
    FROM production_sales WHERE business_unit_id = ?
  `, [buId]);
    res.json({
        totalPrograms,
        totalPartners: totalPartners?.c || 0,
        totalPartnerMembers: totalPartners?.members || 0,
        totalCapitalDisbursed: totalPartners?.capital || 0,
        livestock: {
            totalCount: livestockSummary?.totalLivestock || 0,
            births: livestockSummary?.totalBirths || 0,
            deaths: livestockSummary?.totalDeaths || 0,
            sold: livestockSummary?.totalSold || 0,
            mortalityRate: livestockSummary?.totalLivestock > 0
                ? ((livestockSummary.totalDeaths / (livestockSummary.totalLivestock + livestockSummary.totalDeaths)) * 100).toFixed(1)
                : '0.0'
        },
        fishery: {
            activePonds: fishSummary?.pondCount || 0,
            totalFish: fishSummary?.totalFish || 0,
            feedConsumedKg: fishSummary?.totalFeedConsumed || 0
        },
        crops: {
            totalCrops: cropSummary?.totalCrops || 0,
            totalAreaHa: cropSummary?.totalAreaHa || 0,
            totalYieldKg: cropSummary?.totalYieldKg || 0
        },
        inventoryValue: inventorySummary?.totalInventoryValue || 0,
        totalSales: salesSummary?.totalSalesAmount || 0
    });
});
// 2. Food Programs List
router.get('/programs', auth_middleware_1.authMiddleware, (req, res) => {
    const bu = database_1.query.get("SELECT id FROM business_units WHERE unit_type = 'peternakan' OR code LIKE '%PANGAN%' LIMIT 1");
    const buId = bu?.id;
    const programs = database_1.query.all(`
    SELECT fp.*, bu.name as businessUnitName,
      (SELECT COUNT(*) FROM program_partners WHERE program_id = fp.id) as partnerCount,
      (SELECT COALESCE(SUM(initial_capital), 0) FROM program_partners WHERE program_id = fp.id) as capitalUsed
    FROM food_programs fp
    LEFT JOIN business_units bu ON bu.id = fp.business_unit_id
    ORDER BY fp.created_at DESC
  `);
    res.json({ programs, businessUnitId: buId });
});
// Create Food Program Manual
router.post('/programs', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'pengelola_pangan'), (req, res) => {
    const { name, code, program_type, description, budget_allocated, start_date, end_date, status, business_unit_id } = req.body;
    if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Nama program ketahanan pangan wajib diisi' });
    }
    const validTypes = ['peternakan', 'pertanian', 'perikanan', 'kemitraan'];
    const type = validTypes.includes(program_type) ? program_type : 'peternakan';
    // Default business unit to Pangan unit
    let buId = business_unit_id;
    if (!buId) {
        const bu = database_1.query.get("SELECT id FROM business_units WHERE unit_type = 'peternakan' OR code LIKE '%PANGAN%' LIMIT 1");
        buId = bu?.id;
    }
    // Auto-generate program code if empty
    let programCode = code ? String(code).trim().toUpperCase() : '';
    if (!programCode) {
        const prefixMap = {
            peternakan: 'PROG-KMB',
            perikanan: 'PROG-IKN',
            pertanian: 'PROG-TNI',
            kemitraan: 'PROG-MTR'
        };
        const prefix = prefixMap[type] || 'PROG-PNG';
        const countRes = database_1.query.get('SELECT COUNT(*) as c FROM food_programs WHERE program_type = ?', [type]);
        const num = String((countRes?.c || 0) + 1).padStart(2, '0');
        programCode = `${prefix}-${num}`;
    }
    // Check code uniqueness
    const existing = database_1.query.get('SELECT id FROM food_programs WHERE code = ?', [programCode]);
    if (existing) {
        programCode = `${programCode}-${Date.now().toString().slice(-4)}`;
    }
    const id = (0, uuid_1.v4)();
    const startDateStr = start_date || new Date().toISOString().split('T')[0];
    const progStatus = status || 'aktif';
    database_1.query.run(`
    INSERT INTO food_programs (id, business_unit_id, code, name, program_type, description, budget_allocated, start_date, end_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
        id,
        buId,
        programCode,
        name.trim(),
        type,
        description ? description.trim() : null,
        Number(budget_allocated) || 0,
        startDateStr,
        end_date || null,
        progStatus
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'CREATE_FOOD_PROGRAM', 'food_programs', id, `Menambahkan program ketahanan pangan baru: [${programCode}] ${name.trim()} (Tipe: ${type}, Anggaran: Rp ${Number(budget_allocated || 0).toLocaleString('id-ID')})`);
    res.json({
        message: 'Program ketahanan pangan berhasil ditambahkan',
        program: {
            id,
            code: programCode,
            name: name.trim(),
            program_type: type,
            budget_allocated: Number(budget_allocated) || 0,
            start_date: startDateStr,
            status: progStatus
        }
    });
});
// Update Food Program
router.put('/programs/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'pengelola_pangan'), (req, res) => {
    const { id } = req.params;
    const { name, code, program_type, description, budget_allocated, start_date, end_date, status, business_unit_id } = req.body;
    const existing = database_1.query.get('SELECT * FROM food_programs WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Program ketahanan pangan tidak ditemukan' });
    }
    const newName = name ? name.trim() : existing.name;
    const newCode = code ? code.trim().toUpperCase() : existing.code;
    const newType = program_type || existing.program_type;
    const newDesc = description !== undefined ? description : existing.description;
    const newBudget = budget_allocated !== undefined ? Number(budget_allocated) : existing.budget_allocated;
    const newStartDate = start_date || existing.start_date;
    const newEndDate = end_date !== undefined ? end_date : existing.end_date;
    const newStatus = status || existing.status;
    const newBuId = business_unit_id || existing.business_unit_id;
    database_1.query.run(`
    UPDATE food_programs
    SET name = ?, code = ?, program_type = ?, description = ?, budget_allocated = ?, start_date = ?, end_date = ?, status = ?, business_unit_id = ?
    WHERE id = ?
  `, [newName, newCode, newType, newDesc, newBudget, newStartDate, newEndDate, newStatus, newBuId, id]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'UPDATE_FOOD_PROGRAM', 'food_programs', id, `Mengubah data program ketahanan pangan: [${newCode}] ${newName}`);
    res.json({ message: 'Program ketahanan pangan berhasil diperbarui' });
});
// Delete Food Program
router.delete('/programs/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'pengelola_pangan'), (req, res) => {
    const { id } = req.params;
    const existing = database_1.query.get('SELECT * FROM food_programs WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Program ketahanan pangan tidak ditemukan' });
    }
    // Check associations
    const partnersCount = database_1.query.get('SELECT COUNT(*) as c FROM program_partners WHERE program_id = ?', [id])?.c || 0;
    const livestockCount = database_1.query.get('SELECT COUNT(*) as c FROM livestock_batches WHERE program_id = ?', [id])?.c || 0;
    const fishCount = database_1.query.get('SELECT COUNT(*) as c FROM fish_batches WHERE program_id = ?', [id])?.c || 0;
    const cropCount = database_1.query.get('SELECT COUNT(*) as c FROM crop_cycles WHERE program_id = ?', [id])?.c || 0;
    const totalAssoc = partnersCount + livestockCount + fishCount + cropCount;
    if (totalAssoc > 0) {
        return res.status(400).json({
            error: `Program tidak dapat dihapus karena memiliki ${totalAssoc} data terkait (${partnersCount} mitra, ${livestockCount} ternak, ${fishCount} kolam, ${cropCount} panen sawah). Anda dapat mengubah statusnya menjadi 'selesai'.`
        });
    }
    database_1.query.run('DELETE FROM food_programs WHERE id = ?', [id]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'DELETE_FOOD_PROGRAM', 'food_programs', id, `Menghapus program ketahanan pangan: [${existing.code}] ${existing.name}`);
    res.json({ message: 'Program ketahanan pangan berhasil dihapus' });
});
// 3. Program Partners (Modal Kelompok & Bagi Hasil)
router.get('/partners', auth_middleware_1.authMiddleware, (req, res) => {
    const partners = database_1.query.all(`
    SELECT pp.*, fp.name as programName, fp.code as programCode, fp.program_type as programType
    FROM program_partners pp
    JOIN food_programs fp ON fp.id = pp.program_id
    ORDER BY pp.partner_name ASC
  `);
    res.json({ partners });
});
router.post('/partners', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'pengelola_pangan'), (req, res) => {
    const { program_id, partner_name, leader_name, contact_phone, member_count, village_rt_rw, initial_capital, profit_share_bumdes_percent, notes } = req.body;
    if (!program_id || !partner_name || !leader_name) {
        return res.status(400).json({ error: 'Program, nama mitra, dan ketua kelompok wajib diisi' });
    }
    const id = (0, uuid_1.v4)();
    database_1.query.run(`
    INSERT INTO program_partners (id, program_id, partner_name, leader_name, contact_phone, member_count, village_rt_rw, initial_capital, profit_share_bumdes_percent, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [id, program_id, partner_name, leader_name, contact_phone || null, member_count || 1, village_rt_rw || null, initial_capital || 0, profit_share_bumdes_percent || 50, notes || null]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'CREATE_PARTNER', 'program_partners', id, `Menambahkan mitra kelompok kemitraan pangan: ${partner_name}`);
    res.json({ message: 'Mitra kelompok berhasil ditambahkan', id });
});
// 4. Livestock (Ternak) Batches & Events
router.get('/livestock', auth_middleware_1.authMiddleware, (req, res) => {
    const batches = database_1.query.all(`
    SELECT lb.*, fp.name as programName, fp.code as programCode
    FROM livestock_batches lb
    JOIN food_programs fp ON fp.id = lb.program_id
    ORDER BY lb.created_at DESC
  `);
    const events = database_1.query.all(`
    SELECT le.*, lb.batch_code as batchCode, lb.livestock_type as livestockType, u.full_name as createdByName
    FROM livestock_events le
    JOIN livestock_batches lb ON lb.id = le.batch_id
    LEFT JOIN users u ON u.id = le.created_by
    ORDER BY le.event_date DESC, le.created_at DESC
    LIMIT 30
  `);
    res.json({ batches, events });
});
// Record Livestock Event (Pakan, Kelahiran, Kematian, Vaksin, dll)
router.post('/livestock/events', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'pengelola_pangan'), (req, res) => {
    const { batch_id, event_date, event_type, count_change, weight_kg, cost_amount, description } = req.body;
    if (!batch_id || !event_type || !description) {
        return res.status(400).json({ error: 'Batch ternak, jenis kegiatan, dan keterangan wajib diisi' });
    }
    const eventId = (0, uuid_1.v4)();
    database_1.query.transaction(() => {
        database_1.query.run(`
      INSERT INTO livestock_events (id, batch_id, event_date, event_type, count_change, weight_kg, cost_amount, description, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [eventId, batch_id, event_date || dateNow(), event_type, count_change || 0, weight_kg || 0, cost_amount || 0, description, req.user?.id || null]);
        // Update batch counters based on event type
        const change = Number(count_change || 0);
        if (event_type === 'kematian') {
            database_1.query.run(`UPDATE livestock_batches SET death_count = death_count + 1, current_count = current_count - 1 WHERE id = ?`, [batch_id]);
        }
        else if (event_type === 'kelahiran') {
            const added = change > 0 ? change : 1;
            database_1.query.run(`UPDATE livestock_batches SET birth_count = birth_count + ?, current_count = current_count + ? WHERE id = ?`, [added, added, batch_id]);
        }
        else if (event_type === 'penjualan') {
            const sold = change > 0 ? change : 1;
            database_1.query.run(`UPDATE livestock_batches SET sold_count = sold_count + ?, current_count = current_count - ? WHERE id = ?`, [sold, sold, batch_id]);
        }
        if (weight_kg && weight_kg > 0) {
            database_1.query.run(`UPDATE livestock_batches SET average_weight_kg = ? WHERE id = ?`, [weight_kg, batch_id]);
        }
    });
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'CREATE_LIVESTOCK_EVENT', 'livestock_events', eventId, `Catatan ternak: ${event_type} (${description})`);
    res.json({ message: 'Kegiatan ternak berhasil dicatat', id: eventId });
});
// 5. Fishery (Perikanan)
router.get('/fishery', auth_middleware_1.authMiddleware, (req, res) => {
    const batches = database_1.query.all(`
    SELECT fb.*, fp.name as programName, fp.code as programCode
    FROM fish_batches fb
    JOIN food_programs fp ON fp.id = fb.program_id
    ORDER BY fb.stocking_date DESC
  `);
    res.json({ batches });
});
// 6. Crops (Pertanian)
router.get('/crops', auth_middleware_1.authMiddleware, (req, res) => {
    const cycles = database_1.query.all(`
    SELECT cc.*, fp.name as programName, fp.code as programCode
    FROM crop_cycles cc
    JOIN food_programs fp ON fp.id = cc.program_id
    ORDER BY cc.planting_date DESC
  `);
    res.json({ cycles });
});
// 7. Inventory Items & Movements
router.get('/inventory', auth_middleware_1.authMiddleware, (req, res) => {
    const bu = database_1.query.get("SELECT id FROM business_units WHERE unit_type = 'peternakan' LIMIT 1");
    const items = database_1.query.all(`
    SELECT * FROM inventory_items WHERE business_unit_id = ? ORDER BY category, name
  `, [bu?.id]);
    const movements = database_1.query.all(`
    SELECT m.*, i.name as itemName, i.unit_of_measure as uom, u.full_name as createdByName
    FROM inventory_movements m
    JOIN inventory_items i ON i.id = m.item_id
    LEFT JOIN users u ON u.id = m.created_by
    ORDER BY m.movement_date DESC, m.created_at DESC
    LIMIT 30
  `);
    res.json({ items, movements });
});
router.post('/inventory/movement', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'pengelola_pangan'), (req, res) => {
    const { item_id, movement_date, movement_type, quantity, unit_price, notes } = req.body;
    if (!item_id || !movement_type || !quantity || quantity <= 0) {
        return res.status(400).json({ error: 'Barang, tipe mutasi, dan jumlah valid wajib diisi' });
    }
    const id = (0, uuid_1.v4)();
    const total_cost = (Number(quantity) || 0) * (Number(unit_price) || 0);
    database_1.query.transaction(() => {
        database_1.query.run(`
      INSERT INTO inventory_movements (id, item_id, movement_date, movement_type, quantity, unit_price, total_cost, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, item_id, movement_date || dateNow(), movement_type, quantity, unit_price || 0, total_cost, notes || null, req.user?.id || null]);
        const change = movement_type === 'in' ? Number(quantity) : -Number(quantity);
        database_1.query.run(`
      UPDATE inventory_items
      SET quantity_on_hand = quantity_on_hand + ?
      WHERE id = ?
    `, [change, item_id]);
    });
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'INVENTORY_MOVEMENT', 'inventory_movements', id, `Mutasi stok ${movement_type}: ${quantity} unit`);
    res.json({ message: 'Mutasi stok berhasil disimpan', id });
});
// 8. Production Sales
router.get('/sales', auth_middleware_1.authMiddleware, (req, res) => {
    const bu = database_1.query.get("SELECT id FROM business_units WHERE unit_type = 'peternakan' LIMIT 1");
    const sales = database_1.query.all(`
    SELECT s.*, fp.name as programName, u.full_name as createdByName
    FROM production_sales s
    LEFT JOIN food_programs fp ON fp.id = s.program_id
    LEFT JOIN users u ON u.id = s.created_by
    WHERE s.business_unit_id = ?
    ORDER BY s.sale_date DESC
  `, [bu?.id]);
    res.json({ sales });
});
router.post('/sales', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'pengelola_pangan'), (req, res) => {
    const { program_id, sale_date, buyer_name, item_description, quantity, unit_price, payment_status } = req.body;
    if (!buyer_name || !item_description || !quantity || !unit_price) {
        return res.status(400).json({ error: 'Data pembeli, komoditas, kuantitas, dan harga satuan wajib diisi' });
    }
    const bu = database_1.query.get("SELECT id FROM business_units WHERE unit_type = 'peternakan' LIMIT 1");
    const id = (0, uuid_1.v4)();
    const refNum = `SLS-${Date.now().toString().slice(-6)}`;
    const total = Number(quantity) * Number(unit_price);
    database_1.query.run(`
    INSERT INTO production_sales (id, business_unit_id, program_id, sale_date, buyer_name, item_description, quantity, unit_price, total_amount, payment_status, reference_number, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [id, bu?.id, program_id || null, sale_date || dateNow(), buyer_name, item_description, quantity, unit_price, total, payment_status || 'lunas', refNum, req.user?.id || null]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'RECORD_SALE', 'production_sales', id, `Penjualan panen ${item_description} Rp ${total.toLocaleString('id-ID')} kepada ${buyer_name}`);
    res.json({ message: 'Penjualan panen berhasil dicatat', id, referenceNumber: refNum });
});
function dateNow() {
    return new Date().toISOString().split('T')[0];
}
exports.default = router;
