"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const uuid_1 = require("uuid");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
function generateUniqueJournalNumber(prefix = 'JU', dateStr) {
    const year = dateStr && /^\d{4}/.test(dateStr) ? dateStr.slice(0, 4) : String(new Date().getFullYear());
    let seq = (database_1.query.get('SELECT COUNT(*) as c FROM journal_entries')?.c || 0) + 1;
    let candidate = `${prefix}-${year}-${seq.toString().padStart(4, '0')}`;
    while (database_1.query.get('SELECT id FROM journal_entries WHERE journal_number = ?', [candidate])) {
        seq += 1;
        candidate = `${prefix}-${year}-${seq.toString().padStart(4, '0')}`;
    }
    return candidate;
}
function generateUniqueAssetCode() {
    let seq = (database_1.query.get('SELECT COUNT(*) as c FROM assets')?.c || 0) + 1;
    let candidate = `AST-${seq.toString().padStart(4, '0')}`;
    while (database_1.query.get('SELECT id FROM assets WHERE asset_code = ?', [candidate])) {
        seq += 1;
        candidate = `AST-${seq.toString().padStart(4, '0')}`;
    }
    return candidate;
}
function getActivePeriodId() {
    return database_1.query.get("SELECT id FROM accounting_periods WHERE is_closed = 0 ORDER BY start_date DESC LIMIT 1")?.id
        || database_1.query.get('SELECT id FROM accounting_periods ORDER BY start_date DESC LIMIT 1')?.id;
}
// 1. Get all Fixed Assets + Summary + COA/Unit References
router.get('/', auth_middleware_1.authMiddleware, (req, res) => {
    const { unit_id, category, status, search } = req.query;
    let sql = `
    SELECT a.*,
           bu.code as businessUnitCode,
           bu.name as businessUnitName,
           ca_ast.account_code as assetAccountCode,
           ca_ast.account_name as assetAccountName,
           ca_acc.account_code as accumulatedAccountCode,
           ca_acc.account_name as accumulatedAccountName,
           ca_exp.account_code as expenseAccountCode,
           ca_exp.account_name as expenseAccountName,
           ca_fund.account_code as fundingAccountCode,
           ca_fund.account_name as fundingAccountName,
           je.journal_number as acquisitionJournalNumber,
           je.status as acquisitionJournalStatus,
           (SELECT COUNT(*) FROM asset_depreciations ad WHERE ad.asset_id = a.id AND ad.status = 'posted') as depreciatedPeriodsCount
    FROM assets a
    LEFT JOIN business_units bu ON bu.id = a.business_unit_id
    LEFT JOIN chart_of_accounts ca_ast ON ca_ast.id = a.asset_account_id
    LEFT JOIN chart_of_accounts ca_acc ON ca_acc.id = a.accumulated_account_id
    LEFT JOIN chart_of_accounts ca_exp ON ca_exp.id = a.expense_account_id
    LEFT JOIN chart_of_accounts ca_fund ON ca_fund.id = a.funding_account_id
    LEFT JOIN journal_entries je ON je.id = a.acquisition_journal_id
    WHERE 1=1
  `;
    const params = [];
    if (unit_id && unit_id !== 'all') {
        sql += ' AND a.business_unit_id = ?';
        params.push(unit_id);
    }
    if (category && category !== 'all') {
        sql += ' AND a.category = ?';
        params.push(category);
    }
    if (status && status !== 'all') {
        sql += ' AND COALESCE(a.status, \'aktif\') = ?';
        params.push(status);
    }
    if (search && String(search).trim() !== '') {
        const q = `%${String(search).trim()}%`;
        sql += ' AND (a.asset_code LIKE ? OR a.name LIKE ? OR a.location LIKE ? OR a.notes LIKE ?)';
        params.push(q, q, q, q);
    }
    sql += ' ORDER BY a.acquisition_date DESC, a.asset_code ASC';
    const rawAssets = database_1.query.all(sql, params);
    const assets = rawAssets.map((a) => {
        const cost = Number(a.acquisition_cost || 0);
        const salvage = Number(a.salvage_value || 0);
        const life = Number(a.useful_life_months || 0);
        const accum = Number(a.accumulated_depreciation || 0);
        const current = Number(a.current_value ?? (cost - accum));
        const method = a.depreciation_method || (a.category === 'tanah' ? 'tanpa_penyusutan' : 'garis_lurus');
        const isDepreciable = method === 'garis_lurus' && a.category !== 'tanah' && life > 0 && cost > salvage;
        const monthlyDepreciation = isDepreciable ? Math.round((cost - salvage) / life) : 0;
        const depreciableRemaining = Math.max(0, current - salvage);
        return {
            ...a,
            acquisition_cost: cost,
            salvage_value: salvage,
            useful_life_months: life,
            accumulated_depreciation: accum,
            current_value: current,
            depreciation_method: method,
            status: a.status || 'aktif',
            monthlyDepreciation,
            depreciableRemaining,
            isFullyDepreciated: isDepreciable && depreciableRemaining <= 0
        };
    });
    const activeAssets = assets.filter((a) => a.status === 'aktif');
    const summary = {
        totalCount: assets.length,
        activeCount: activeAssets.length,
        totalAcquisitionCost: activeAssets.reduce((s, a) => s + a.acquisition_cost, 0),
        totalAccumulatedDepreciation: activeAssets.reduce((s, a) => s + a.accumulated_depreciation, 0),
        totalBookValue: activeAssets.reduce((s, a) => s + a.current_value, 0),
        totalMonthlyDepreciation: activeAssets
            .filter((a) => !a.isFullyDepreciated)
            .reduce((s, a) => s + Math.min(a.monthlyDepreciation, a.depreciableRemaining), 0)
    };
    // COA & Business Unit references for Asset Forms
    const businessUnits = database_1.query.all('SELECT * FROM business_units WHERE is_active = 1 ORDER BY code ASC');
    const allCoa = database_1.query.all('SELECT * FROM chart_of_accounts WHERE is_active = 1 ORDER BY account_code ASC');
    const assetAccounts = allCoa.filter((c) => c.account_type === 'aset' && c.normal_balance === 'debit' && (c.account_code.startsWith('1.2') || c.account_code.startsWith('1.3')));
    const accumulatedAccounts = allCoa.filter((c) => c.account_type === 'aset' && c.normal_balance === 'credit' && (c.account_code.startsWith('1.2.02') || c.account_name.toLowerCase().includes('penyusutan')));
    const expenseAccounts = allCoa.filter((c) => c.account_type === 'beban' && (c.account_code.startsWith('5.4') || c.account_name.toLowerCase().includes('penyusutan')));
    const allExpenseFallback = expenseAccounts.length > 0 ? expenseAccounts : allCoa.filter((c) => c.account_type === 'beban');
    const fundingAccounts = allCoa.filter((c) => c.account_type === 'ekuitas' ||
        c.account_type === 'kewajiban' ||
        (c.account_type === 'aset' && c.account_code.startsWith('1.1.01')));
    res.json({
        assets,
        summary,
        references: {
            businessUnits,
            assetAccounts,
            accumulatedAccounts,
            expenseAccounts: allExpenseFallback,
            fundingAccounts
        }
    });
});
// 2. Get Single Asset Detail & Depreciation History
router.get('/:id/history', auth_middleware_1.authMiddleware, (req, res) => {
    const { id } = req.params;
    const asset = database_1.query.get(`
    SELECT a.*,
           bu.name as businessUnitName,
           ca_ast.account_code as assetAccountCode, ca_ast.account_name as assetAccountName,
           ca_acc.account_code as accumulatedAccountCode, ca_acc.account_name as accumulatedAccountName,
           ca_exp.account_code as expenseAccountCode, ca_exp.account_name as expenseAccountName,
           je.journal_number as acquisitionJournalNumber, je.journal_date as acquisitionJournalDate, je.status as acquisitionJournalStatus
    FROM assets a
    LEFT JOIN business_units bu ON bu.id = a.business_unit_id
    LEFT JOIN chart_of_accounts ca_ast ON ca_ast.id = a.asset_account_id
    LEFT JOIN chart_of_accounts ca_acc ON ca_acc.id = a.accumulated_account_id
    LEFT JOIN chart_of_accounts ca_exp ON ca_exp.id = a.expense_account_id
    LEFT JOIN journal_entries je ON je.id = a.acquisition_journal_id
    WHERE a.id = ?
  `, [id]);
    if (!asset) {
        return res.status(404).json({ error: 'Data aset tidak ditemukan' });
    }
    const depreciations = database_1.query.all(`
    SELECT ad.*,
           je.journal_number as journalNumber,
           je.status as journalStatus,
           je_rev.journal_number as reversalJournalNumber
    FROM asset_depreciations ad
    LEFT JOIN journal_entries je ON je.id = ad.journal_entry_id
    LEFT JOIN journal_entries je_rev ON je_rev.id = ad.reversal_journal_id
    WHERE ad.asset_id = ?
    ORDER BY ad.period_ym DESC, ad.created_at DESC
  `, [id]);
    res.json({ asset, depreciations });
});
// 3. Create Fixed Asset (with optional automatic double-entry journal posting)
router.post('/', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { business_unit_id, asset_code, name, category, acquisition_date, acquisition_cost, useful_life_months, salvage_value, depreciation_method, acquisition_source, asset_account_id, accumulated_account_id, expense_account_id, funding_account_id, initial_accumulated_depreciation, location, condition, notes } = req.body;
    if (!business_unit_id || !name || !category || !acquisition_date) {
        return res.status(400).json({ error: 'Unit usaha, nama aset, kategori, dan tanggal perolehan wajib diisi' });
    }
    const cost = Number(acquisition_cost || 0);
    const salvage = Number(salvage_value || 0);
    const initAccum = Number(initial_accumulated_depreciation || 0);
    const lifeMonths = category === 'tanah' || depreciation_method === 'tanpa_penyusutan'
        ? 0
        : Math.max(0, Number(useful_life_months || 60));
    if (cost <= 0) {
        return res.status(400).json({ error: 'Harga perolehan aset harus lebih besar dari Rp 0' });
    }
    if (salvage < 0 || salvage >= cost) {
        return res.status(400).json({ error: 'Nilai residu harus >= 0 dan lebih kecil dari harga perolehan' });
    }
    if (initAccum < 0 || initAccum > cost) {
        return res.status(400).json({ error: 'Akumulasi penyusutan awal tidak valid (harus di antara 0 dan harga perolehan)' });
    }
    const finalMethod = category === 'tanah' ? 'tanpa_penyusutan' : (depreciation_method || 'garis_lurus');
    if (finalMethod === 'garis_lurus' && lifeMonths <= 0) {
        return res.status(400).json({ error: 'Umur ekonomis (bulan) harus lebih dari 0 untuk metode garis lurus' });
    }
    if (finalMethod === 'garis_lurus' && (!accumulated_account_id || !expense_account_id)) {
        return res.status(400).json({ error: 'Akun Akumulasi Penyusutan (1.2.02.xx) dan Beban Penyusutan (5.4.01.xx) wajib dipilih' });
    }
    const source = acquisition_source || 'pembelian_kas';
    const shouldPostJournal = source !== 'sudah_dijurnal';
    if (shouldPostJournal && (!asset_account_id || !funding_account_id)) {
        return res.status(400).json({ error: 'Akun Aset Tetap dan Akun Sumber Dana/Modal wajib dipilih untuk integrasi Jurnal Umum' });
    }
    if (shouldPostJournal && initAccum > 0 && !accumulated_account_id) {
        return res.status(400).json({ error: 'Akun Akumulasi Penyusutan wajib dipilih jika mengisi akumulasi penyusutan awal' });
    }
    const finalCode = asset_code && String(asset_code).trim() !== ''
        ? String(asset_code).trim().toUpperCase()
        : generateUniqueAssetCode();
    const existingCode = database_1.query.get('SELECT id FROM assets WHERE asset_code = ?', [finalCode]);
    if (existingCode) {
        return res.status(400).json({ error: `Kode aset ${finalCode} sudah digunakan. Silakan gunakan kode lain.` });
    }
    const org = database_1.query.get('SELECT id FROM organizations LIMIT 1');
    const activePeriodId = getActivePeriodId();
    if (shouldPostJournal && !activePeriodId) {
        return res.status(400).json({ error: 'Tidak ada periode akuntansi aktif untuk memposting jurnal perolehan aset' });
    }
    const assetId = (0, uuid_1.v4)();
    const bookValue = cost - initAccum;
    let journalId = null;
    let journalNumber = null;
    database_1.query.transaction(() => {
        if (shouldPostJournal) {
            journalId = (0, uuid_1.v4)();
            journalNumber = generateUniqueJournalNumber('JU', acquisition_date);
            const sourceLabel = source === 'saldo_awal'
                ? 'Saldo Awal Aset Tetap'
                : source === 'pembelian_kredit'
                    ? 'Pengadaan Kredit Aset Tetap'
                    : source === 'hibah'
                        ? 'Penerimaan Hibah / Bantuan Aset'
                        : 'Pengadaan / Pembelian Aset Tetap';
            const journalDesc = `${sourceLabel}: [${finalCode}] ${name.trim()}`;
            database_1.query.run(`
        INSERT INTO journal_entries (
          id, organization_id, business_unit_id, accounting_period_id, journal_number,
          journal_date, description, status, source_type, source_id, created_by, posted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'posted', 'asset', ?, ?, datetime('now'))
      `, [
                journalId,
                org?.id || 'default-org',
                business_unit_id,
                activePeriodId,
                journalNumber,
                acquisition_date,
                journalDesc,
                assetId,
                req.user?.id || null
            ]);
            // Line Debit: Aset Tetap
            database_1.query.run(`
        INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
        VALUES (?, ?, ?, ?, ?, 0, ?)
      `, [(0, uuid_1.v4)(), journalId, asset_account_id, `Perolehan Aset [${finalCode}] ${name.trim()}`, cost, business_unit_id]);
            // Line Credit: Akumulasi Penyusutan Awal (jika ada)
            if (initAccum > 0 && accumulated_account_id) {
                database_1.query.run(`
          INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
          VALUES (?, ?, ?, ?, 0, ?, ?)
        `, [(0, uuid_1.v4)(), journalId, accumulated_account_id, `Akumulasi Penyusutan Awal [${finalCode}] ${name.trim()}`, initAccum, business_unit_id]);
            }
            // Line Credit: Sumber Dana / Kas / Bank / Utang / Modal / Laba Ditahan
            const remainingCredit = cost - initAccum;
            if (remainingCredit > 0) {
                database_1.query.run(`
          INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
          VALUES (?, ?, ?, ?, 0, ?, ?)
        `, [(0, uuid_1.v4)(), journalId, funding_account_id, journalDesc, remainingCredit, business_unit_id]);
            }
        }
        database_1.query.run(`
      INSERT INTO assets (
        id, organization_id, business_unit_id, asset_code, name, category,
        acquisition_date, acquisition_cost, useful_life_months, accumulated_depreciation, current_value,
        location, condition, notes, asset_account_id, accumulated_account_id, expense_account_id,
        salvage_value, depreciation_method, acquisition_source, funding_account_id, acquisition_journal_id,
        status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'aktif', datetime('now'), datetime('now'))
    `, [
            assetId,
            org?.id || 'default-org',
            business_unit_id,
            finalCode,
            name.trim(),
            category,
            acquisition_date,
            cost,
            lifeMonths,
            initAccum,
            bookValue,
            location || null,
            condition || 'baik',
            notes || null,
            asset_account_id || null,
            accumulated_account_id || null,
            expense_account_id || null,
            salvage,
            finalMethod,
            source,
            funding_account_id || null,
            journalId
        ]);
    });
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'CREATE_ASSET', 'assets', assetId, `Menambahkan aset tetap [${finalCode}] ${name.trim()} senilai Rp ${cost.toLocaleString('id-ID')}${journalNumber ? ` (Jurnal: ${journalNumber})` : ' (Tanpa Jurnal Baru)'}`);
    res.json({
        message: journalNumber
            ? `Aset ${finalCode} berhasil ditambahkan & diposting otomatis ke Jurnal ${journalNumber}`
            : `Aset ${finalCode} berhasil dicatat ke daftar inventaris aset tetap`,
        id: assetId,
        assetCode: finalCode,
        journalNumber
    });
});
// 4. Update Fixed Asset Metadata
router.put('/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id } = req.params;
    const existing = database_1.query.get('SELECT * FROM assets WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Aset tidak ditemukan' });
    }
    const { name, category, business_unit_id, useful_life_months, salvage_value, depreciation_method, accumulated_account_id, expense_account_id, location, condition, notes, status } = req.body;
    if (!name || String(name).trim() === '') {
        return res.status(400).json({ error: 'Nama aset wajib diisi' });
    }
    const nextCategory = category || existing.category;
    const nextMethod = nextCategory === 'tanah' ? 'tanpa_penyusutan' : (depreciation_method || existing.depreciation_method || 'garis_lurus');
    const nextLife = nextMethod === 'tanpa_penyusutan' ? 0 : Math.max(0, Number(useful_life_months ?? existing.useful_life_months));
    const nextSalvage = Math.max(0, Number(salvage_value ?? existing.salvage_value ?? 0));
    if (nextSalvage >= Number(existing.acquisition_cost)) {
        return res.status(400).json({ error: 'Nilai residu harus lebih kecil dari harga perolehan' });
    }
    database_1.query.run(`
    UPDATE assets
    SET name = ?,
        category = ?,
        business_unit_id = ?,
        useful_life_months = ?,
        salvage_value = ?,
        depreciation_method = ?,
        accumulated_account_id = ?,
        expense_account_id = ?,
        location = ?,
        condition = ?,
        notes = ?,
        status = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `, [
        name.trim(),
        nextCategory,
        business_unit_id || existing.business_unit_id,
        nextLife,
        nextSalvage,
        nextMethod,
        accumulated_account_id !== undefined ? accumulated_account_id : existing.accumulated_account_id,
        expense_account_id !== undefined ? expense_account_id : existing.expense_account_id,
        location !== undefined ? location : existing.location,
        condition || existing.condition || 'baik',
        notes !== undefined ? notes : existing.notes,
        status || existing.status || 'aktif',
        id
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'UPDATE_ASSET', 'assets', id, `Memperbarui data aset [${existing.asset_code}] ${name.trim()}`);
    res.json({ message: `Data aset ${existing.asset_code} berhasil diperbarui` });
});
// 5. Post Monthly Depreciation (Single Asset or Batch All Eligible Assets)
router.post('/depreciate', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { asset_id, period_ym, depreciation_date, notes } = req.body;
    const targetYm = period_ym && /^\d{4}-\d{2}$/.test(period_ym)
        ? period_ym
        : new Date().toISOString().slice(0, 7);
    const [yStr, mStr] = targetYm.split('-');
    const lastDay = new Date(Number(yStr), Number(mStr), 0).getDate();
    const postDate = depreciation_date || `${targetYm}-${String(lastDay).padStart(2, '0')}`;
    const org = database_1.query.get('SELECT id FROM organizations LIMIT 1');
    const activePeriodId = getActivePeriodId();
    if (!activePeriodId) {
        return res.status(400).json({ error: 'Tidak ada periode akuntansi aktif yang terbuka untuk memposting penyusutan' });
    }
    let sql = `
    SELECT * FROM assets
    WHERE COALESCE(status, 'aktif') = 'aktif'
      AND COALESCE(depreciation_method, 'garis_lurus') = 'garis_lurus'
      AND category != 'tanah'
      AND useful_life_months > 0
      AND acquisition_date <= ?
      AND current_value > COALESCE(salvage_value, 0)
      AND accumulated_account_id IS NOT NULL
      AND expense_account_id IS NOT NULL
  `;
    const params = [postDate];
    if (asset_id) {
        sql += ' AND id = ?';
        params.push(asset_id);
    }
    const candidates = database_1.query.all(sql, params);
    const eligible = [];
    for (const a of candidates) {
        const already = database_1.query.get("SELECT id FROM asset_depreciations WHERE asset_id = ? AND period_ym = ? AND status = 'posted'", [a.id, targetYm]);
        if (already)
            continue;
        const cost = Number(a.acquisition_cost || 0);
        const salvage = Number(a.salvage_value || 0);
        const current = Number(a.current_value ?? (cost - Number(a.accumulated_depreciation || 0)));
        const life = Number(a.useful_life_months || 0);
        const monthlyRaw = Math.round((cost - salvage) / life);
        const remaining = Math.max(0, current - salvage);
        const amount = Math.min(monthlyRaw, remaining);
        if (amount > 0) {
            const nextAccum = Number(a.accumulated_depreciation || 0) + amount;
            const nextBook = Math.max(salvage, current - amount);
            eligible.push({ asset: a, amount, nextAccum, nextBook });
        }
    }
    if (eligible.length === 0) {
        return res.status(400).json({
            error: asset_id
                ? `Aset ini tidak memenuhi syarat atau sudah disusutkan untuk periode ${targetYm}`
                : `Tidak ada aset aktif yang belum disusutkan pada periode ${targetYm}`
        });
    }
    const createdJournals = [];
    let totalDepreciated = 0;
    database_1.query.transaction(() => {
        for (const item of eligible) {
            const { asset, amount, nextAccum, nextBook } = item;
            const journalId = (0, uuid_1.v4)();
            const journalNumber = generateUniqueJournalNumber('JU', postDate);
            const desc = `Penyusutan Aset Periode ${targetYm}: [${asset.asset_code}] ${asset.name}`;
            database_1.query.run(`
        INSERT INTO journal_entries (
          id, organization_id, business_unit_id, accounting_period_id, journal_number,
          journal_date, description, status, source_type, source_id, created_by, posted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'posted', 'asset_depreciation', ?, ?, datetime('now'))
      `, [
                journalId,
                org?.id || 'default-org',
                asset.business_unit_id,
                activePeriodId,
                journalNumber,
                postDate,
                desc,
                asset.id,
                req.user?.id || null
            ]);
            // Debit: Beban Penyusutan (5.4.01.xx)
            database_1.query.run(`
        INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
        VALUES (?, ?, ?, ?, ?, 0, ?)
      `, [(0, uuid_1.v4)(), journalId, asset.expense_account_id, desc, amount, asset.business_unit_id]);
            // Credit: Akumulasi Penyusutan (1.2.02.xx)
            database_1.query.run(`
        INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
        VALUES (?, ?, ?, ?, 0, ?, ?)
      `, [(0, uuid_1.v4)(), journalId, asset.accumulated_account_id, desc, amount, asset.business_unit_id]);
            database_1.query.run(`
        UPDATE assets
        SET accumulated_depreciation = ?,
            current_value = ?,
            last_depreciated_period = ?,
            updated_at = datetime('now')
        WHERE id = ?
      `, [nextAccum, nextBook, targetYm, asset.id]);
            database_1.query.run(`
        INSERT INTO asset_depreciations (
          id, asset_id, period_ym, depreciation_date, amount,
          accumulated_after, book_value_after, journal_entry_id, status, notes, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'posted', ?, ?)
      `, [
                (0, uuid_1.v4)(),
                asset.id,
                targetYm,
                postDate,
                amount,
                nextAccum,
                nextBook,
                journalId,
                notes || `Penyusutan otomatis periode ${targetYm}`,
                req.user?.id || null
            ]);
            createdJournals.push(journalNumber);
            totalDepreciated += amount;
        }
    });
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'POST_ASSET_DEPRECIATION', 'asset_depreciations', asset_id || targetYm, `Posting penyusutan ${eligible.length} aset periode ${targetYm} total Rp ${totalDepreciated.toLocaleString('id-ID')} (${createdJournals.join(', ')})`);
    res.json({
        message: `Berhasil memposting penyusutan ${eligible.length} aset untuk periode ${targetYm} (Total Rp ${totalDepreciated.toLocaleString('id-ID')})`,
        count: eligible.length,
        totalAmount: totalDepreciated,
        journalNumbers: createdJournals
    });
});
// 6. Reverse a Posted Depreciation Entry
router.post('/depreciations/:depId/reverse', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { depId } = req.params;
    const { reason } = req.body;
    const dep = database_1.query.get('SELECT * FROM asset_depreciations WHERE id = ?', [depId]);
    if (!dep) {
        return res.status(404).json({ error: 'Riwayat penyusutan tidak ditemukan' });
    }
    if (dep.status !== 'posted') {
        return res.status(400).json({ error: 'Penyusutan ini sudah pernah dibalik/dibatalkan' });
    }
    const asset = database_1.query.get('SELECT * FROM assets WHERE id = ?', [dep.asset_id]);
    if (!asset) {
        return res.status(404).json({ error: 'Aset terkait tidak ditemukan' });
    }
    let revNumber = null;
    let revJournalId = null;
    database_1.query.transaction(() => {
        if (dep.journal_entry_id) {
            const origJournal = database_1.query.get('SELECT * FROM journal_entries WHERE id = ?', [dep.journal_entry_id]);
            if (origJournal && origJournal.status === 'posted') {
                const lines = database_1.query.all('SELECT * FROM journal_lines WHERE journal_entry_id = ?', [origJournal.id]);
                revJournalId = (0, uuid_1.v4)();
                revNumber = generateUniqueJournalNumber('JU-REV', new Date().toISOString().slice(0, 10));
                database_1.query.run(`
          INSERT INTO journal_entries (
            id, organization_id, business_unit_id, accounting_period_id, journal_number,
            journal_date, description, status, source_type, source_id, created_by, posted_at
          ) VALUES (?, ?, ?, ?, ?, date('now'), ?, 'posted', 'reversal', ?, ?, datetime('now'))
        `, [
                    revJournalId,
                    origJournal.organization_id,
                    origJournal.business_unit_id,
                    origJournal.accounting_period_id,
                    revNumber,
                    `Pembalik Penyusutan ${origJournal.journal_number}: ${reason || 'Koreksi penyusutan aset'}`,
                    origJournal.id,
                    req.user?.id || null
                ]);
                for (const l of lines) {
                    database_1.query.run(`
            INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `, [(0, uuid_1.v4)(), revJournalId, l.account_id, `Pembalik: ${l.description}`, Number(l.credit || 0), Number(l.debit || 0), l.business_unit_id]);
                }
                database_1.query.run("UPDATE journal_entries SET status = 'reversed', reversed_by_id = ? WHERE id = ?", [revJournalId, origJournal.id]);
            }
        }
        database_1.query.run("UPDATE asset_depreciations SET status = 'reversed', reversal_journal_id = ? WHERE id = ?", [revJournalId, depId]);
        const nextAccum = Math.max(0, Number(asset.accumulated_depreciation || 0) - Number(dep.amount || 0));
        const nextBook = Math.min(Number(asset.acquisition_cost || 0), Number(asset.current_value || 0) + Number(dep.amount || 0));
        const latestPosted = database_1.query.get("SELECT period_ym FROM asset_depreciations WHERE asset_id = ? AND status = 'posted' ORDER BY period_ym DESC LIMIT 1", [asset.id]);
        database_1.query.run(`
      UPDATE assets
      SET accumulated_depreciation = ?,
          current_value = ?,
          last_depreciated_period = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `, [nextAccum, nextBook, latestPosted?.period_ym || null, asset.id]);
    });
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'REVERSE_ASSET_DEPRECIATION', 'asset_depreciations', depId, `Membalik penyusutan periode ${dep.period_ym} aset [${asset.asset_code}] Rp ${Number(dep.amount).toLocaleString('id-ID')}${revNumber ? ` (${revNumber})` : ''}`);
    res.json({
        message: revNumber
            ? `Penyusutan periode ${dep.period_ym} dibalik melalui Jurnal Pembalik ${revNumber}`
            : `Penyusutan periode ${dep.period_ym} berhasil dibatalkan`,
        reversalNumber: revNumber
    });
});
// 7. Delete / Cancel Asset (auto-reverses acquisition journal if no active depreciations)
router.delete('/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id } = req.params;
    const existing = database_1.query.get('SELECT * FROM assets WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Data aset tidak ditemukan' });
    }
    const activeDeps = database_1.query.get("SELECT COUNT(*) as c FROM asset_depreciations WHERE asset_id = ? AND status = 'posted'", [id])?.c || 0;
    if (activeDeps > 0) {
        return res.status(400).json({
            error: `Aset ${existing.asset_code} sudah memiliki ${activeDeps} riwayat penyusutan aktif. Balik (Reverse) penyusutan di Riwayat Penyusutan terlebih dahulu sebelum menghapus aset.`
        });
    }
    let revNumber = null;
    database_1.query.transaction(() => {
        if (existing.acquisition_journal_id) {
            const origJournal = database_1.query.get('SELECT * FROM journal_entries WHERE id = ?', [existing.acquisition_journal_id]);
            if (origJournal && origJournal.status === 'posted') {
                const lines = database_1.query.all('SELECT * FROM journal_lines WHERE journal_entry_id = ?', [origJournal.id]);
                const revJournalId = (0, uuid_1.v4)();
                revNumber = generateUniqueJournalNumber('JU-REV', new Date().toISOString().slice(0, 10));
                database_1.query.run(`
          INSERT INTO journal_entries (
            id, organization_id, business_unit_id, accounting_period_id, journal_number,
            journal_date, description, status, source_type, source_id, created_by, posted_at
          ) VALUES (?, ?, ?, ?, ?, date('now'), ?, 'posted', 'reversal', ?, ?, datetime('now'))
        `, [
                    revJournalId,
                    origJournal.organization_id,
                    origJournal.business_unit_id,
                    origJournal.accounting_period_id,
                    revNumber,
                    `Pembalik Penghapusan Aset [${existing.asset_code}] ${existing.name}`,
                    origJournal.id,
                    req.user?.id || null
                ]);
                for (const l of lines) {
                    database_1.query.run(`
            INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `, [(0, uuid_1.v4)(), revJournalId, l.account_id, `Pembalik: ${l.description}`, Number(l.credit || 0), Number(l.debit || 0), l.business_unit_id]);
                }
                database_1.query.run("UPDATE journal_entries SET status = 'reversed', reversed_by_id = ? WHERE id = ?", [revJournalId, origJournal.id]);
            }
        }
        database_1.query.run('DELETE FROM assets WHERE id = ?', [id]);
    });
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'DELETE_ASSET', 'assets', id, `Menghapus aset [${existing.asset_code}] ${existing.name}${revNumber ? ` (Jurnal Pembalik: ${revNumber})` : ''}`);
    res.json({
        message: revNumber
            ? `Aset ${existing.asset_code} dihapus dan jurnal perolehannya dibalik otomatis (${revNumber})`
            : `Aset ${existing.asset_code} berhasil dihapus dari daftar`
    });
});
exports.default = router;
