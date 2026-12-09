"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const uuid_1 = require("uuid");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const reportUtils_1 = require("../reports/reportUtils");
const router = (0, express_1.Router)();
// 1. Accounting Overview Statistics
router.get('/stats', auth_middleware_1.authMiddleware, (req, res) => {
    const { unit_id, period_id } = req.query;
    // Total Debit and Credit across accounts
    const trial = database_1.query.all(`
    SELECT 
      coa.account_type as accountType,
      coa.normal_balance as normalBalance,
      SUM(jl.debit) as totalDebit,
      SUM(jl.credit) as totalCredit
    FROM journal_lines jl
    JOIN journal_entries je ON je.id = jl.journal_entry_id
    JOIN chart_of_accounts coa ON coa.id = jl.account_id
    WHERE je.status IN ('posted', 'reversed')
    GROUP BY coa.account_type, coa.normal_balance
  `);
    let totalAset = 0;
    let totalKewajiban = 0;
    let totalEkuitas = 0;
    let totalPendapatan = 0;
    let totalBeban = 0;
    for (const row of trial) {
        const debit = Number(row.totalDebit || 0);
        const credit = Number(row.totalCredit || 0);
        const net = row.normalBalance === 'debit' ? (debit - credit) : (credit - debit);
        if (row.accountType === 'aset')
            totalAset += (debit - credit);
        else if (row.accountType === 'kewajiban')
            totalKewajiban += net;
        else if (row.accountType === 'ekuitas')
            totalEkuitas += net;
        else if (row.accountType === 'pendapatan')
            totalPendapatan += net;
        else if (row.accountType === 'beban')
            totalBeban += net;
    }
    const labaBersih = totalPendapatan - totalBeban;
    // Ekuitas akhir = Ekuitas awal + Laba Bersih
    const totalEkuitasFinal = totalEkuitas + labaBersih;
    const totalJournals = database_1.query.get("SELECT COUNT(*) as c FROM journal_entries WHERE status IN ('posted', 'reversed')")?.c || 0;
    res.json({
        totalAset,
        totalKewajiban,
        totalEkuitas: totalEkuitasFinal,
        totalPendapatan,
        totalBeban,
        labaBersih,
        totalJournals,
        isBalanced: Math.abs(totalAset - (totalKewajiban + totalEkuitasFinal)) < 0.01
    });
});
// 2. Chart of Accounts (COA)
router.get('/coa', auth_middleware_1.authMiddleware, (req, res) => {
    const { unit_id, include_inactive } = req.query;
    let sql = `
    SELECT coa.*, bu.name as businessUnitName,
      (SELECT SUM(debit) FROM journal_lines jl JOIN journal_entries je ON je.id = jl.journal_entry_id WHERE jl.account_id = coa.id AND je.status IN ('posted', 'reversed')) as totalDebit,
      (SELECT SUM(credit) FROM journal_lines jl JOIN journal_entries je ON je.id = jl.journal_entry_id WHERE jl.account_id = coa.id AND je.status IN ('posted', 'reversed')) as totalCredit
    FROM chart_of_accounts coa
    LEFT JOIN business_units bu ON bu.id = coa.business_unit_id
    WHERE 1=1
  `;
    const params = [];
    if (include_inactive !== 'true') {
        sql += ' AND coa.is_active = 1';
    }
    if (unit_id) {
        sql += ' AND (coa.business_unit_id = ? OR coa.business_unit_id IS NULL)';
        params.push(unit_id);
    }
    sql += ' ORDER BY coa.account_code ASC';
    const accounts = database_1.query.all(sql, params).map(a => {
        const debit = Number(a.totalDebit || 0);
        const credit = Number(a.totalCredit || 0);
        const balance = a.normal_balance === 'debit' ? (debit - credit) : (credit - debit);
        return {
            ...a,
            currentBalance: balance
        };
    });
    res.json({ accounts });
});
// Create Account
router.post('/coa', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara'), (req, res) => {
    const { account_code, account_name, account_type, normal_balance, business_unit_id } = req.body;
    if (!account_code || !account_name || !account_type || !normal_balance) {
        return res.status(400).json({ error: 'Kode, nama, jenis akun, dan saldo normal wajib diisi' });
    }
    const org = database_1.query.get('SELECT id FROM organizations LIMIT 1');
    const existing = database_1.query.get('SELECT id FROM chart_of_accounts WHERE account_code = ?', [account_code.trim()]);
    if (existing) {
        return res.status(400).json({ error: `Kode akun ${account_code} sudah digunakan` });
    }
    const id = (0, uuid_1.v4)();
    database_1.query.run(`
    INSERT INTO chart_of_accounts (id, organization_id, business_unit_id, account_code, account_name, account_type, normal_balance)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [id, org.id, business_unit_id || null, account_code.trim(), account_name.trim(), account_type, normal_balance]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'CREATE_COA', 'chart_of_accounts', id, `Menambahkan akun baru ${account_code} - ${account_name}`);
    res.json({ message: 'Akun bagan berhasil ditambahkan', id });
});
// Update / Edit Account
router.put('/coa/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara'), (req, res) => {
    const { id } = req.params;
    const { account_code, account_name, account_type, normal_balance, business_unit_id, is_active } = req.body;
    const existing = database_1.query.get('SELECT * FROM chart_of_accounts WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Akun COA tidak ditemukan' });
    }
    if (!account_code || !account_name || !account_type || !normal_balance) {
        return res.status(400).json({ error: 'Kode akun, nama akun, jenis akun, dan saldo normal wajib diisi' });
    }
    // Check unique code if code is changed
    if (account_code.trim() !== existing.account_code) {
        const codeConflict = database_1.query.get('SELECT id FROM chart_of_accounts WHERE account_code = ? AND id != ?', [account_code.trim(), id]);
        if (codeConflict) {
            return res.status(400).json({ error: `Kode akun ${account_code} sudah digunakan oleh akun lain` });
        }
    }
    const activeStatus = is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active;
    database_1.query.run(`
    UPDATE chart_of_accounts
    SET account_code = ?,
        account_name = ?,
        account_type = ?,
        normal_balance = ?,
        business_unit_id = ?,
        is_active = ?
    WHERE id = ?
  `, [
        account_code.trim(),
        account_name.trim(),
        account_type,
        normal_balance,
        business_unit_id || null,
        activeStatus,
        id
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'UPDATE_COA', 'chart_of_accounts', id, `Mengubah akun COA ${existing.account_code} -> ${account_code} (${account_name})`);
    res.json({ message: `Akun ${account_code} - ${account_name} berhasil diperbarui` });
});
// Delete Account (Safe deletion with journal integrity check)
router.delete('/coa/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara'), (req, res) => {
    const { id } = req.params;
    const existing = database_1.query.get('SELECT * FROM chart_of_accounts WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Akun COA tidak ditemukan' });
    }
    // Check if account is used in journal lines
    const used = database_1.query.get('SELECT COUNT(*) as c FROM journal_lines WHERE account_id = ?', [id]);
    if (used && used.c > 0) {
        return res.status(400).json({
            error: `Akun tidak dapat dihapus karena sudah memiliki ${used.c} baris transaksi jurnal. Anda dapat menonaktifkan status akun jika tidak ingin digunakan lagi.`
        });
    }
    database_1.query.run('DELETE FROM chart_of_accounts WHERE id = ?', [id]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'DELETE_COA', 'chart_of_accounts', id, `Menghapus akun COA ${existing.account_code} - ${existing.account_name}`);
    res.json({ message: `Akun ${existing.account_code} berhasil dihapus` });
});
// 3. Journal Entries List (Return all matching entries; frontend paginates 50 per page)
router.get('/journals', auth_middleware_1.authMiddleware, (req, res) => {
    const { status, unit_id, start_date, end_date } = req.query;
    let sql = `
    SELECT je.*, bu.name as businessUnitName, u.full_name as createdByName, ap.name as periodName
    FROM journal_entries je
    JOIN business_units bu ON bu.id = je.business_unit_id
    JOIN accounting_periods ap ON ap.id = je.accounting_period_id
    LEFT JOIN users u ON u.id = je.created_by
    WHERE 1=1
  `;
    const params = [];
    if (status) {
        sql += ' AND je.status = ?';
        params.push(status);
    }
    if (unit_id) {
        sql += ' AND je.business_unit_id = ?';
        params.push(unit_id);
    }
    if (start_date) {
        sql += ' AND je.journal_date >= ?';
        params.push(start_date);
    }
    if (end_date) {
        sql += ' AND je.journal_date <= ?';
        params.push(end_date);
    }
    sql += ' ORDER BY je.journal_date DESC, je.created_at DESC';
    const entries = database_1.query.all(sql, params);
    if (entries.length === 0) {
        return res.json({ entries: [], total: 0 });
    }
    // Bulk-fetch all lines in one query for performance across hundreds/thousands of entries
    const allLines = database_1.query.all(`
    SELECT jl.*, coa.account_code as accountCode, coa.account_name as accountName, coa.account_type as accountType
    FROM journal_lines jl
    JOIN chart_of_accounts coa ON coa.id = jl.account_id
    ORDER BY jl.debit DESC
  `);
    const linesByEntry = new Map();
    for (const l of allLines) {
        const arr = linesByEntry.get(l.journal_entry_id);
        if (arr)
            arr.push(l);
        else
            linesByEntry.set(l.journal_entry_id, [l]);
    }
    // Jumlah bukti transaksi (struk/kuitansi) per jurnal — untuk lencana di daftar.
    const attCounts = database_1.query.all('SELECT journal_entry_id, COUNT(*) as c FROM journal_attachments GROUP BY journal_entry_id');
    const attCountByEntry = new Map();
    for (const r of attCounts)
        attCountByEntry.set(r.journal_entry_id, Number(r.c));
    const fullEntries = entries.map(e => {
        const lines = linesByEntry.get(e.id) || [];
        const totalDebit = lines.reduce((acc, l) => acc + Number(l.debit || 0), 0);
        const totalCredit = lines.reduce((acc, l) => acc + Number(l.credit || 0), 0);
        return {
            ...e,
            totalDebit,
            totalCredit,
            isBalanced: Math.abs(totalDebit - totalCredit) < 0.01,
            attachmentCount: attCountByEntry.get(e.id) || 0,
            lines
        };
    });
    res.json({ entries: fullEntries, total: fullEntries.length });
});
// 4. Create New Journal Entry (With strict double-entry balance check and idempotency)
router.post('/journals', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { business_unit_id, journal_date, description, lines, idempotency_key, source_type, source_id } = req.body;
    if (!business_unit_id || !journal_date || !description || !Array.isArray(lines) || lines.length < 2) {
        return res.status(400).json({ error: 'Data jurnal tidak lengkap: minimal 2 baris akun debit dan kredit diperlukan' });
    }
    // Idempotency check
    if (idempotency_key) {
        const existing = database_1.query.get('SELECT response_body, status_code FROM idempotency_keys WHERE key = ?', [idempotency_key]);
        if (existing) {
            return res.status(existing.status_code).json(JSON.parse(existing.response_body));
        }
    }
    // Double-Entry Balance Verification
    let totalDebit = 0;
    let totalCredit = 0;
    for (const l of lines) {
        const d = Number(l.debit || 0);
        const c = Number(l.credit || 0);
        if (d < 0 || c < 0) {
            return res.status(400).json({ error: 'Nilai debit dan kredit tidak boleh bernilai negatif' });
        }
        if (d > 0 && c > 0) {
            return res.status(400).json({ error: 'Satu baris jurnal tidak boleh memiliki debit dan kredit sekaligus bernilai positif' });
        }
        if (d === 0 && c === 0) {
            return res.status(400).json({ error: 'Setiap baris jurnal harus memiliki nilai debit atau kredit positif' });
        }
        totalDebit += d;
        totalCredit += c;
    }
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
        return res.status(400).json({
            error: `Jurnal tidak seimbang! Total Debit (Rp ${totalDebit.toLocaleString('id-ID')}) harus sama dengan Total Kredit (Rp ${totalCredit.toLocaleString('id-ID')})`
        });
    }
    const org = database_1.query.get('SELECT id FROM organizations LIMIT 1');
    const activePeriod = database_1.query.get("SELECT id FROM accounting_periods WHERE is_closed = 0 ORDER BY start_date DESC LIMIT 1");
    if (!activePeriod) {
        return res.status(400).json({ error: 'Tidak ada periode akuntansi aktif yang terbuka untuk pembukuan' });
    }
    const journalId = (0, uuid_1.v4)();
    const count = database_1.query.get('SELECT COUNT(*) as c FROM journal_entries')?.c || 0;
    const journalNumber = `JU-${new Date().getFullYear()}-${(count + 1).toString().padStart(4, '0')}`;
    let responseData;
    database_1.query.transaction(() => {
        database_1.query.run(`
      INSERT INTO journal_entries (id, organization_id, business_unit_id, accounting_period_id, journal_number, journal_date, description, status, source_type, source_id, created_by, posted_at, idempotency_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'posted', ?, ?, ?, datetime('now'), ?)
    `, [journalId, org.id, business_unit_id, activePeriod.id, journalNumber, journal_date, description, source_type || 'manual', source_id || null, req.user?.id || null, idempotency_key || null]);
        for (const l of lines) {
            database_1.query.run(`
        INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [(0, uuid_1.v4)(), journalId, l.account_id, l.description || description, Number(l.debit || 0), Number(l.credit || 0), l.business_unit_id || business_unit_id]);
        }
        responseData = {
            message: 'Jurnal berhasil diposting secara seimbang',
            journalId,
            journalNumber,
            totalDebit,
            totalCredit
        };
        if (idempotency_key) {
            database_1.query.run(`
        INSERT INTO idempotency_keys (key, route, response_body, status_code)
        VALUES (?, '/api/accounting/journals', ?, 200)
      `, [idempotency_key, JSON.stringify(responseData)]);
        }
    });
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'POST_JOURNAL', 'journal_entries', journalId, `Posting Jurnal ${journalNumber} Rp ${totalDebit.toLocaleString('id-ID')}: ${description}`);
    return res.json(responseData);
});
// 5. Reverse a Journal Entry (Koreksi melalui Jurnal Pembalik, Blueprint Rule: tidak boleh edit/hapus langsung jurnal posted!)
router.post('/journals/:id/reverse', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;
    const original = database_1.query.get('SELECT * FROM journal_entries WHERE id = ?', [id]);
    if (!original) {
        return res.status(404).json({ error: 'Jurnal tidak ditemukan' });
    }
    if (original.status !== 'posted') {
        return res.status(400).json({ error: `Jurnal dengan status '${original.status}' tidak dapat dibalik` });
    }
    const lines = database_1.query.all('SELECT * FROM journal_lines WHERE journal_entry_id = ?', [id]);
    const reversalId = (0, uuid_1.v4)();
    const revNumber = `JU-REV-${original.journal_number.replace('JU-', '')}`;
    database_1.query.transaction(() => {
        // 1. Catat jurnal pembalik
        database_1.query.run(`
      INSERT INTO journal_entries (id, organization_id, business_unit_id, accounting_period_id, journal_number, journal_date, description, status, source_type, source_id, created_by, posted_at)
      VALUES (?, ?, ?, ?, ?, date('now'), ?, 'posted', 'reversal', ?, ?, datetime('now'))
    `, [reversalId, original.organization_id, original.business_unit_id, original.accounting_period_id, revNumber, `Pembalik/Koreksi ${original.journal_number}: ${reason || 'Koreksi pembukuan'}`, original.id, req.user?.id || null]);
        // Balik baris: debit jadi kredit, kredit jadi debit
        for (const l of lines) {
            database_1.query.run(`
        INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [(0, uuid_1.v4)(), reversalId, l.account_id, `Pembalik: ${l.description}`, Number(l.credit || 0), Number(l.debit || 0), l.business_unit_id]);
        }
        // Tandai status original sebagai 'reversed'
        database_1.query.run(`
      UPDATE journal_entries
      SET status = 'reversed', reversed_by_id = ?
      WHERE id = ?
    `, [reversalId, original.id]);
    });
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'REVERSE_JOURNAL', 'journal_entries', reversalId, `Pembalik jurnal ${original.journal_number} dengan nomor ${revNumber}. Alasan: ${reason}`);
    res.json({
        message: `Jurnal ${original.journal_number} berhasil dibalik dengan Jurnal Pembalik ${revNumber}`,
        reversalId,
        reversalNumber: revNumber
    });
});
// 5b. Bukti Transaksi — struk / kuitansi per jurnal (v1.4.3).
//      File disimpan sebagai BLOB di database (ikut backup & restore).
//      Batas: JPG/PNG/WebP/PDF, maks 5 MB per file, maks 5 file per jurnal.
const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
const ATTACHMENT_MAX_PER_JOURNAL = 5;
const ATTACHMENT_ALLOWED_MIME = new Set([
    'image/jpeg', 'image/png', 'image/webp', 'application/pdf'
]);
function parseAttachmentData(fileData) {
    if (typeof fileData !== 'string' || !fileData)
        return null;
    let mime = '';
    let b64 = fileData;
    const m = fileData.match(/^data:([^;]+);base64,(.*)$/s);
    if (m) {
        mime = m[1].toLowerCase();
        b64 = m[2];
    }
    b64 = b64.replace(/\s/g, '');
    if (!/^[A-Za-z0-9+/=]+$/.test(b64))
        return null;
    try {
        const buf = Buffer.from(b64, 'base64');
        if (buf.length === 0)
            return null;
        return { mime, buf };
    }
    catch (_) {
        return null;
    }
}
// Daftar bukti (metadata saja, tanpa isi file).
router.get('/journals/:id/attachments', auth_middleware_1.authMiddleware, (req, res) => {
    const { id } = req.params;
    const journal = database_1.query.get('SELECT id, journal_number FROM journal_entries WHERE id = ?', [id]);
    if (!journal)
        return res.status(404).json({ error: 'Jurnal tidak ditemukan' });
    const rows = database_1.query.all(`SELECT id, journal_entry_id, file_name, mime_type, file_size, description, uploaded_by, created_at
     FROM journal_attachments WHERE journal_entry_id = ? ORDER BY created_at ASC`, [id]);
    res.json({ journalNumber: journal.journal_number, attachments: rows });
});
// Unggah satu bukti (body JSON berisi fileData base64, seperti unggah logo).
router.post('/journals/:id/attachments', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id } = req.params;
    const { fileName, mimeType, fileData, description } = req.body || {};
    const journal = database_1.query.get('SELECT id, journal_number FROM journal_entries WHERE id = ?', [id]);
    if (!journal)
        return res.status(404).json({ error: 'Jurnal tidak ditemukan' });
    const count = database_1.query.get('SELECT COUNT(*) as c FROM journal_attachments WHERE journal_entry_id = ?', [id])?.c || 0;
    if (count >= ATTACHMENT_MAX_PER_JOURNAL) {
        return res.status(400).json({ error: `Maksimal ${ATTACHMENT_MAX_PER_JOURNAL} bukti per jurnal.` });
    }
    const parsed = parseAttachmentData(fileData);
    if (!parsed)
        return res.status(400).json({ error: 'Data file tidak valid. Pilih lagi file struk/kuitansinya.' });
    const mime = (typeof mimeType === 'string' && mimeType ? mimeType : parsed.mime).toLowerCase();
    if (!ATTACHMENT_ALLOWED_MIME.has(mime)) {
        return res.status(400).json({ error: 'Jenis file harus JPG, PNG, WebP, atau PDF.' });
    }
    if (parsed.buf.length > ATTACHMENT_MAX_BYTES) {
        return res.status(400).json({ error: 'Ukuran file maksimal 5 MB.' });
    }
    const cleanName = String(fileName || 'bukti').replace(/[/\\:*?"<>|]/g, '_').slice(0, 120) || 'bukti';
    const cleanDesc = typeof description === 'string' ? description.trim().slice(0, 200) : '';
    const attId = (0, uuid_1.v4)();
    database_1.query.run(`INSERT INTO journal_attachments (id, journal_entry_id, file_name, mime_type, file_size, file_data, description, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [attId, id, cleanName, mime, parsed.buf.length, parsed.buf, cleanDesc || null, req.user?.fullName || null]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'UPLOAD_JOURNAL_ATTACHMENT', 'journal_attachments', attId, `Bukti transaksi "${cleanName}" diunggah ke jurnal ${journal.journal_number} oleh ${req.user?.fullName || ''}`);
    res.status(201).json({
        message: 'Bukti transaksi berhasil diunggah.',
        attachment: {
            id: attId, journal_entry_id: id, file_name: cleanName, mime_type: mime,
            file_size: parsed.buf.length, description: cleanDesc || null,
            uploaded_by: req.user?.fullName || null
        }
    });
});
// Unduh / lihat satu bukti (stream byte, bukan JSON).
router.get('/journals/:id/attachments/:attId', auth_middleware_1.authMiddleware, (req, res) => {
    const { id, attId } = req.params;
    const row = database_1.query.get('SELECT file_name, mime_type, file_size, file_data FROM journal_attachments WHERE id = ? AND journal_entry_id = ?', [attId, id]);
    if (!row)
        return res.status(404).json({ error: 'Bukti transaksi tidak ditemukan' });
    const safeName = String(row.file_name).replace(/[^a-zA-Z0-9._-]/g, '_');
    res.setHeader('Content-Type', row.mime_type);
    res.setHeader('Content-Length', String(row.file_size));
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    // node:sqlite mengembalikan BLOB sebagai Uint8Array (bukan Buffer);
    // Express hanya mengirim byte mentah bila berupa Buffer.
    res.send(Buffer.from(row.file_data));
});
// Hapus satu bukti.
router.delete('/journals/:id/attachments/:attId', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id, attId } = req.params;
    const row = database_1.query.get('SELECT id, file_name FROM journal_attachments WHERE id = ? AND journal_entry_id = ?', [attId, id]);
    if (!row)
        return res.status(404).json({ error: 'Bukti transaksi tidak ditemukan' });
    database_1.query.run('DELETE FROM journal_attachments WHERE id = ?', [attId]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'DELETE_JOURNAL_ATTACHMENT', 'journal_attachments', attId, `Bukti transaksi "${row.file_name}" dihapus dari jurnal oleh ${req.user?.fullName || ''}`);
    res.json({ message: 'Bukti transaksi berhasil dihapus.' });
});
// 6. General Ledger (Buku Besar) with running balance and period opening balance
router.get('/general-ledger', auth_middleware_1.authMiddleware, (req, res) => {
    const { account_id, unit_id, start_date, end_date } = req.query;
    let accountsSql = `
    SELECT id, account_code, account_name, account_type, normal_balance, business_unit_id
    FROM chart_of_accounts
    WHERE is_active = 1
  `;
    const accountsParams = [];
    if (account_id) {
        accountsSql += ' AND id = ?';
        accountsParams.push(account_id);
    }
    if (unit_id) {
        accountsSql += ' AND (business_unit_id = ? OR business_unit_id IS NULL)';
        accountsParams.push(unit_id);
    }
    accountsSql += ' ORDER BY account_code ASC';
    const accounts = database_1.query.all(accountsSql, accountsParams);
    const result = accounts.map(acc => {
        // 1. Calculate opening balance before start_date if start_date is specified
        let openingBalance = 0;
        if (start_date) {
            let prevSql = `
        SELECT SUM(jl.debit) as prevDebit, SUM(jl.credit) as prevCredit
        FROM journal_lines jl
        JOIN journal_entries je ON je.id = jl.journal_entry_id
        WHERE jl.account_id = ? AND je.status IN ('posted', 'reversed') AND je.journal_date < ?
      `;
            const prevParams = [acc.id, start_date];
            if (unit_id) {
                prevSql += ' AND je.business_unit_id = ?';
                prevParams.push(unit_id);
            }
            const prevRow = database_1.query.get(prevSql, prevParams);
            const prevDebit = Number(prevRow?.prevDebit || 0);
            const prevCredit = Number(prevRow?.prevCredit || 0);
            if (acc.normal_balance === 'debit') {
                openingBalance = prevDebit - prevCredit;
            }
            else {
                openingBalance = prevCredit - prevDebit;
            }
        }
        // 2. Query period lines
        let linesSql = `
      SELECT jl.*, je.journal_number as journalNumber, je.journal_date as journalDate, je.description as journalDescription, je.status as journalStatus, je.source_type as sourceType
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      WHERE jl.account_id = ? AND je.status IN ('posted', 'reversed')
    `;
        const params = [acc.id];
        if (start_date) {
            linesSql += ' AND je.journal_date >= ?';
            params.push(start_date);
        }
        if (end_date) {
            linesSql += ' AND je.journal_date <= ?';
            params.push(end_date);
        }
        if (unit_id) {
            linesSql += ' AND je.business_unit_id = ?';
            params.push(unit_id);
        }
        linesSql += ' ORDER BY je.journal_date ASC, je.created_at ASC';
        const lines = database_1.query.all(linesSql, params);
        let runningBalance = openingBalance;
        const computedLines = lines.map(line => {
            const debit = Number(line.debit || 0);
            const credit = Number(line.credit || 0);
            if (acc.normal_balance === 'debit') {
                runningBalance += (debit - credit);
            }
            else {
                runningBalance += (credit - debit);
            }
            return {
                ...line,
                runningBalance
            };
        });
        const totalDebit = lines.reduce((a, b) => a + Number(b.debit || 0), 0);
        const totalCredit = lines.reduce((a, b) => a + Number(b.credit || 0), 0);
        return {
            account: acc,
            openingBalance,
            totalDebit,
            totalCredit,
            endingBalance: runningBalance,
            lines: computedLines
        };
    }).filter(r => r.lines.length > 0 || r.openingBalance !== 0 || account_id); // tampilkan akun bermutasi atau memiliki saldo awal
    const org = database_1.query.get('SELECT * FROM organizations LIMIT 1');
    res.json({ ledger: result, organization: (0, reportUtils_1.sanitizeOrgForRole)(org, req.user?.role) }); // v1.4.5: logo + NIK/HP disensor untuk peran rendah
});
// 7. Trial Balance (Neraca Saldo) with period and unit filtering
router.get('/trial-balance', auth_middleware_1.authMiddleware, (req, res) => {
    const { unit_id, start_date, end_date } = req.query;
    let accountsSql = `
    SELECT coa.id, coa.account_code as accountCode, coa.account_name as accountName, 
           coa.account_type as accountType, coa.normal_balance as normalBalance,
           coa.business_unit_id as businessUnitId
    FROM chart_of_accounts coa
    WHERE coa.is_active = 1
  `;
    const accountsParams = [];
    if (unit_id) {
        accountsSql += ' AND (coa.business_unit_id = ? OR coa.business_unit_id IS NULL)';
        accountsParams.push(unit_id);
    }
    accountsSql += ' ORDER BY coa.account_code ASC';
    const accounts = database_1.query.all(accountsSql, accountsParams);
    let grandDebit = 0;
    let grandCredit = 0;
    let grandPeriodDebit = 0;
    let grandPeriodCredit = 0;
    const rows = accounts.map(a => {
        // 1. Calculate cumulative up to end_date (or all time if no end_date)
        let cumSql = `
      SELECT SUM(jl.debit) as cumDebit, SUM(jl.credit) as cumCredit
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      WHERE jl.account_id = ? AND je.status IN ('posted', 'reversed')
    `;
        const cumParams = [a.id];
        if (end_date) {
            cumSql += ' AND je.journal_date <= ?';
            cumParams.push(end_date);
        }
        if (unit_id) {
            cumSql += ' AND je.business_unit_id = ?';
            cumParams.push(unit_id);
        }
        const cumRow = database_1.query.get(cumSql, cumParams);
        const d = Number(cumRow?.cumDebit || 0);
        const c = Number(cumRow?.cumCredit || 0);
        // 2. Calculate period mutations if start_date is given
        let periodDebit = 0;
        let periodCredit = 0;
        if (start_date) {
            let perSql = `
        SELECT SUM(jl.debit) as perDebit, SUM(jl.credit) as perCredit
        FROM journal_lines jl
        JOIN journal_entries je ON je.id = jl.journal_entry_id
        WHERE jl.account_id = ? AND je.status IN ('posted', 'reversed') AND je.journal_date >= ?
      `;
            const perParams = [a.id, start_date];
            if (end_date) {
                perSql += ' AND je.journal_date <= ?';
                perParams.push(end_date);
            }
            if (unit_id) {
                perSql += ' AND je.business_unit_id = ?';
                perParams.push(unit_id);
            }
            const perRow = database_1.query.get(perSql, perParams);
            periodDebit = Number(perRow?.perDebit || 0);
            periodCredit = Number(perRow?.perCredit || 0);
        }
        else {
            periodDebit = d;
            periodCredit = c;
        }
        let debitBalance = 0;
        let creditBalance = 0;
        if (a.normalBalance === 'debit') {
            const net = d - c;
            if (net >= 0)
                debitBalance = net;
            else
                creditBalance = Math.abs(net);
        }
        else {
            const net = c - d;
            if (net >= 0)
                creditBalance = net;
            else
                debitBalance = Math.abs(net);
        }
        grandDebit += debitBalance;
        grandCredit += creditBalance;
        grandPeriodDebit += periodDebit;
        grandPeriodCredit += periodCredit;
        return {
            ...a,
            totalDebit: d,
            totalCredit: c,
            periodDebit,
            periodCredit,
            debitBalance,
            creditBalance
        };
    }).filter(r => r.debitBalance > 0 || r.creditBalance > 0 || r.periodDebit > 0 || r.periodCredit > 0);
    const org = database_1.query.get('SELECT * FROM organizations LIMIT 1');
    res.json({
        organization: (0, reportUtils_1.sanitizeOrgForRole)(org, req.user?.role), // v1.4.5: logo + NIK/HP disensor untuk peran rendah
        rows,
        grandDebit,
        grandCredit,
        grandPeriodDebit,
        grandPeriodCredit,
        isBalanced: Math.abs(grandDebit - grandCredit) < 0.01
    });
});
// 8. Cash & Bank Accounts
function ensureDefaultCashAccounts() {
    try {
        const existingAccounts = database_1.query.all('SELECT account_id FROM cash_accounts');
        const existingSet = new Set(existingAccounts.map((a) => a.account_id));
        const pasarUnit = database_1.query.get("SELECT id FROM business_units WHERE code = 'PASAR-01'");
        const panganUnit = database_1.query.get("SELECT id FROM business_units WHERE code = 'PANGAN-01'");
        const dagangUnit = database_1.query.get("SELECT id FROM business_units WHERE code = 'DAGANG-01'");
        // Check all COA cash & bank accounts (1.1.01.xx)
        const coaCashBank = database_1.query.all(`
      SELECT id, account_code, account_name, business_unit_id 
      FROM chart_of_accounts 
      WHERE account_code LIKE '1.1.01%' AND is_active = 1
    `);
        for (const coa of coaCashBank) {
            if (!existingSet.has(coa.id)) {
                let buId = coa.business_unit_id;
                let acctNumber = '';
                let bankName = '';
                let initialBalance = 0;
                if (coa.account_code === '1.1.01.01') {
                    buId = buId || pasarUnit?.id;
                    acctNumber = 'KAS-PSR-01';
                    bankName = 'Kas Kasir Kantor Pasar';
                    initialBalance = 94000000;
                }
                else if (coa.account_code === '1.1.01.02') {
                    buId = buId || panganUnit?.id;
                    acctNumber = 'KAS-PNG-01';
                    bankName = 'Kas Operasional Lapangan Pangan';
                    initialBalance = 8800000;
                }
                else if (coa.account_code === '1.1.01.03') {
                    buId = buId || null;
                    acctNumber = 'KAS-SEKR-01';
                    bankName = 'Brankas Tunai Kantor BUMDesa';
                    initialBalance = 0;
                }
                else if (coa.account_code === '1.1.01.04') {
                    buId = buId || pasarUnit?.id;
                    acctNumber = '102-938-4721';
                    bankName = 'Bank Pembangunan Daerah Jateng';
                    initialBalance = 250000000;
                }
                else if (coa.account_code === '1.1.01.05') {
                    buId = buId || panganUnit?.id;
                    acctNumber = '304-201-9876';
                    bankName = 'Bank Rakyat Indonesia (Persero) Tbk';
                    initialBalance = 0;
                }
                else if (coa.account_code === '1.1.01.06') {
                    buId = buId || dagangUnit?.id || null;
                    acctNumber = '501-882-1049';
                    bankName = 'PT BPR Bank Wonosobo (Perseroda)';
                    initialBalance = 300000;
                }
                else {
                    const isBank = coa.account_name.toLowerCase().includes('bank') || coa.account_name.toLowerCase().includes('giro');
                    acctNumber = isBank ? 'REK-' + Math.floor(100000 + Math.random() * 900000) : 'KAS-' + coa.account_code.replace(/\./g, '');
                    bankName = isBank ? coa.account_name : 'Kas Fisik Kantor';
                }
                database_1.query.run(`
          INSERT INTO cash_accounts (id, business_unit_id, account_id, name, account_number, bank_name, current_balance)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [(0, uuid_1.v4)(), buId || pasarUnit?.id, coa.id, coa.account_name, acctNumber, bankName, initialBalance]);
            }
        }
    }
    catch (err) {
        console.error('ensureDefaultCashAccounts error:', err);
    }
}
router.get('/cash-bank', auth_middleware_1.authMiddleware, (req, res) => {
    ensureDefaultCashAccounts();
    const accounts = database_1.query.all(`
    SELECT 
      ca.id,
      ca.business_unit_id,
      ca.account_id,
      ca.name,
      ca.account_number,
      ca.bank_name,
      ca.current_balance as registered_balance,
      coa.account_code as accountCode,
      coa.account_name as accountName,
      COALESCE(bu.name, 'BUMDesa Induk / Kantor Sekretariat') as businessUnitName,
      COALESCE(bu.code, 'BUMDES') as businessUnitCode,
      CASE 
        WHEN LOWER(coa.account_name) LIKE '%bank%' 
          OR LOWER(COALESCE(ca.bank_name, '')) LIKE '%bank%' 
          OR LOWER(COALESCE(ca.name, '')) LIKE '%bank%' 
          OR LOWER(COALESCE(ca.name, '')) LIKE '%giro%'
          OR coa.account_code LIKE '%.04'
          OR coa.account_code LIKE '%.05'
          OR coa.account_code LIKE '%.06'
        THEN 'bank' 
        ELSE 'kas' 
      END as account_category,
      (
        SELECT COALESCE(SUM(jl.debit - jl.credit), 0)
        FROM journal_lines jl
        JOIN journal_entries je ON je.id = jl.journal_entry_id
        WHERE jl.account_id = ca.account_id AND je.status IN ('posted', 'reversed')
      ) as journal_balance,
      (
        SELECT COUNT(jl.id)
        FROM journal_lines jl
        JOIN journal_entries je ON je.id = jl.journal_entry_id
        WHERE jl.account_id = ca.account_id AND je.status IN ('posted', 'reversed')
      ) as transaction_count,
      (
        SELECT MAX(je.journal_date)
        FROM journal_lines jl
        JOIN journal_entries je ON je.id = jl.journal_entry_id
        WHERE jl.account_id = ca.account_id AND je.status IN ('posted', 'reversed')
      ) as last_transaction_date
    FROM cash_accounts ca
    JOIN chart_of_accounts coa ON coa.id = ca.account_id
    LEFT JOIN business_units bu ON bu.id = ca.business_unit_id
    ORDER BY coa.account_code ASC
  `);
    const processed = accounts.map((acc) => {
        const journalBal = Number(acc.journal_balance || 0);
        const regBal = Number(acc.registered_balance || 0);
        const balance = journalBal !== 0 ? journalBal : regBal;
        return {
            ...acc,
            current_balance: balance
        };
    });
    const availableCoa = database_1.query.all(`
    SELECT id, account_code as accountCode, account_name as accountName, account_type as accountType
    FROM chart_of_accounts
    WHERE account_code LIKE '1.1.01%' AND is_active = 1
    ORDER BY account_code ASC
  `);
    const businessUnits = database_1.query.all(`
    SELECT id, code, name FROM business_units ORDER BY code ASC
  `);
    res.json({ accounts: processed, availableCoa, businessUnits });
});
router.get('/cash-bank/:id/mutations', auth_middleware_1.authMiddleware, (req, res) => {
    const { id } = req.params;
    const ca = database_1.query.get(`
    SELECT ca.*, coa.account_code as accountCode, coa.account_name as accountName, bu.name as businessUnitName
    FROM cash_accounts ca
    JOIN chart_of_accounts coa ON coa.id = ca.account_id
    LEFT JOIN business_units bu ON bu.id = ca.business_unit_id
    WHERE ca.id = ?
  `, [id]);
    if (!ca) {
        return res.status(404).json({ message: 'Akun kas/bank tidak ditemukan' });
    }
    const lines = database_1.query.all(`
    SELECT jl.*, je.journal_number as journalNumber, je.journal_date as journalDate, je.description as journalDescription, je.status as journalStatus, je.source_type as sourceType
    FROM journal_lines jl
    JOIN journal_entries je ON je.id = jl.journal_entry_id
    WHERE jl.account_id = ? AND je.status IN ('posted', 'reversed')
    ORDER BY je.journal_date ASC, je.created_at ASC
  `, [ca.account_id]);
    let runningBalance = 0;
    const mutations = lines.map((l) => {
        const debit = Number(l.debit || 0);
        const credit = Number(l.credit || 0);
        runningBalance += (debit - credit);
        return {
            ...l,
            runningBalance
        };
    });
    res.json({
        account: ca,
        mutations,
        totalDebit: lines.reduce((acc, l) => acc + Number(l.debit || 0), 0),
        totalCredit: lines.reduce((acc, l) => acc + Number(l.credit || 0), 0),
        endingBalance: runningBalance
    });
});
router.post('/cash-bank', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { account_id, name, account_number, bank_name, business_unit_id, current_balance } = req.body;
    if (!account_id || !name) {
        return res.status(400).json({ message: 'Akun COA dan nama kas/bank wajib diisi' });
    }
    const existing = database_1.query.get('SELECT id FROM cash_accounts WHERE account_id = ?', [account_id]);
    if (existing) {
        return res.status(400).json({ message: 'Akun kas/bank untuk akun COA ini sudah terdaftar' });
    }
    const newId = (0, uuid_1.v4)();
    database_1.query.run(`
    INSERT INTO cash_accounts (id, business_unit_id, account_id, name, account_number, bank_name, current_balance)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [newId, business_unit_id || null, account_id, name, account_number || '', bank_name || '', Number(current_balance || 0)]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || 'system', 'CREATE_CASH_ACCOUNT', 'cash_accounts', newId, `Menambahkan akun kas/bank baru: ${name}`);
    res.json({ message: 'Akun kas/bank berhasil ditambahkan', id: newId });
});
router.put('/cash-bank/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id } = req.params;
    const { name, account_number, bank_name, business_unit_id, current_balance } = req.body;
    const existing = database_1.query.get('SELECT id, name FROM cash_accounts WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ message: 'Akun kas/bank tidak ditemukan' });
    }
    database_1.query.run(`
    UPDATE cash_accounts 
    SET name = COALESCE(?, name),
        account_number = COALESCE(?, account_number),
        bank_name = COALESCE(?, bank_name),
        business_unit_id = COALESCE(?, business_unit_id),
        current_balance = COALESCE(?, current_balance)
    WHERE id = ?
  `, [name, account_number, bank_name, business_unit_id, current_balance !== undefined ? Number(current_balance) : null, id]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || 'system', 'UPDATE_CASH_ACCOUNT', 'cash_accounts', id, `Mengubah data akun kas/bank: ${name || existing.name}`);
    res.json({ message: 'Data akun kas/bank berhasil diperbarui' });
});
router.delete('/cash-bank/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara'), (req, res) => {
    const { id } = req.params;
    const existing = database_1.query.get('SELECT id, name FROM cash_accounts WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ message: 'Akun kas/bank tidak ditemukan' });
    }
    database_1.query.run('DELETE FROM cash_accounts WHERE id = ?', [id]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || 'system', 'DELETE_CASH_ACCOUNT', 'cash_accounts', id, `Menghapus pendaftaran kas/bank: ${existing.name}`);
    res.json({ message: 'Akun kas/bank berhasil dihapus dari register' });
});
// Helper to seed standard default journal templates if empty
function ensureDefaultJournalTemplates() {
    try {
        const count = database_1.query.get('SELECT COUNT(*) as c FROM journal_templates')?.c || 0;
        if (count > 0)
            return;
        const org = database_1.query.get('SELECT id FROM organizations LIMIT 1');
        if (!org)
            return;
        const pasarUnit = database_1.query.get("SELECT id FROM business_units WHERE code = 'PASAR-01'");
        const panganUnit = database_1.query.get("SELECT id FROM business_units WHERE code = 'PANGAN-01'");
        const findAccount = (code) => database_1.query.get('SELECT id FROM chart_of_accounts WHERE account_code = ?', [code])?.id;
        const kasPasar = findAccount('1.1.01.01');
        const kasPangan = findAccount('1.1.01.02');
        const bankBpd = findAccount('1.1.01.04');
        const pendSewa = findAccount('4.1.01.01');
        const pendRetribusi = findAccount('4.1.01.03');
        const bebanPakan = findAccount('5.2.01.01');
        const bebanListrikPasar = findAccount('5.1.01.02');
        const defaults = [
            {
                name: 'Penerimaan Retribusi Harian Lapak Pasar',
                unit_id: pasarUnit?.id || null,
                desc: 'Penerimaan retribusi harian karcis pedagang lapak pasar desa',
                lines: [
                    { account_id: kasPasar, description: 'Penerimaan kas retribusi pasar', debit: 0, credit: 0 },
                    { account_id: pendRetribusi, description: 'Pendapatan retribusi karcis harian', debit: 0, credit: 0 }
                ]
            },
            {
                name: 'Penerimaan Pembayaran Sewa Kios / Los Pasar',
                unit_id: pasarUnit?.id || null,
                desc: 'Penerimaan pembayaran sewa kios/los pasar desa periode berjalan',
                lines: [
                    { account_id: kasPasar, description: 'Kas penerimaan sewa kios', debit: 0, credit: 0 },
                    { account_id: pendSewa, description: 'Pendapatan sewa kios/los pasar', debit: 0, credit: 0 }
                ]
            },
            {
                name: 'Pembelian Pakan Konsentrat Kambing Etawa',
                unit_id: panganUnit?.id || null,
                desc: 'Pembelian konsentrat pakan dan suplemen ternak kambing etawa',
                lines: [
                    { account_id: bebanPakan, description: 'Beban pembelian pakan konsentrat', debit: 0, credit: 0 },
                    { account_id: kasPangan, description: 'Pengeluaran kas operasional pangan', debit: 0, credit: 0 }
                ]
            },
            {
                name: 'Setoran Kas Tunai Pasar ke Bank BPD Jateng',
                unit_id: pasarUnit?.id || null,
                desc: 'Penyetoran uang kas hasil pasar desa ke rekening giro Bank BPD',
                lines: [
                    { account_id: bankBpd, description: 'Setoran giro Bank BPD Jateng', debit: 0, credit: 0 },
                    { account_id: kasPasar, description: 'Pengeluaran kas kasir pasar desa', debit: 0, credit: 0 }
                ]
            },
            {
                name: 'Beban Listrik & Air Operasional Pasar Desa',
                unit_id: pasarUnit?.id || null,
                desc: 'Pembayaran tagihan listrik PLN dan air operasional pasar',
                lines: [
                    { account_id: bebanListrikPasar, description: 'Beban penerangan listrik dan air', debit: 0, credit: 0 },
                    { account_id: kasPasar, description: 'Pembayaran kas kasir pasar', debit: 0, credit: 0 }
                ]
            }
        ];
        for (const d of defaults) {
            if (d.lines.some(l => !l.account_id))
                continue;
            database_1.query.run(`
        INSERT INTO journal_templates (id, organization_id, business_unit_id, name, description, lines)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [(0, uuid_1.v4)(), org.id, d.unit_id, d.name, d.desc, JSON.stringify(d.lines)]);
        }
    }
    catch (err) {
        console.error('[JournalTemplates] Seed error:', err);
    }
}
// 9. Transaction Templates for General Journal
router.get('/templates', auth_middleware_1.authMiddleware, (req, res) => {
    ensureDefaultJournalTemplates();
    const { unit_id } = req.query;
    let sql = `
    SELECT jt.*, bu.name as businessUnitName, bu.code as businessUnitCode
    FROM journal_templates jt
    LEFT JOIN business_units bu ON bu.id = jt.business_unit_id
    WHERE 1=1
  `;
    const params = [];
    if (unit_id) {
        sql += ' AND (jt.business_unit_id = ? OR jt.business_unit_id IS NULL)';
        params.push(unit_id);
    }
    sql += ' ORDER BY jt.name ASC';
    const rows = database_1.query.all(sql, params);
    const coaMap = new Map();
    database_1.query.all('SELECT id, account_code, account_name FROM chart_of_accounts').forEach(a => {
        coaMap.set(a.id, a);
    });
    const templates = rows.map(r => {
        let parsedLines = [];
        try {
            parsedLines = JSON.parse(r.lines || '[]');
        }
        catch (_) {
            parsedLines = [];
        }
        const enrichedLines = parsedLines.map((l) => {
            const acc = coaMap.get(l.account_id);
            return {
                ...l,
                accountCode: acc?.account_code || '',
                accountName: acc?.account_name || ''
            };
        });
        return {
            ...r,
            lines: enrichedLines
        };
    });
    res.json({ templates });
});
// Get Single Template by ID
router.get('/templates/:id', auth_middleware_1.authMiddleware, (req, res) => {
    const { id } = req.params;
    const tpl = database_1.query.get(`
    SELECT jt.*, bu.name as businessUnitName, bu.code as businessUnitCode
    FROM journal_templates jt
    LEFT JOIN business_units bu ON bu.id = jt.business_unit_id
    WHERE jt.id = ?
  `, [id]);
    if (!tpl) {
        return res.status(404).json({ error: 'Template transaksi tidak ditemukan' });
    }
    const coaMap = new Map();
    database_1.query.all('SELECT id, account_code, account_name FROM chart_of_accounts').forEach(a => {
        coaMap.set(a.id, a);
    });
    let parsedLines = [];
    try {
        parsedLines = JSON.parse(tpl.lines || '[]');
    }
    catch (_) {
        parsedLines = [];
    }
    const enrichedLines = parsedLines.map((l) => {
        const acc = coaMap.get(l.account_id);
        return {
            ...l,
            accountCode: acc?.account_code || '',
            accountName: acc?.account_name || ''
        };
    });
    res.json({
        template: {
            ...tpl,
            lines: enrichedLines
        }
    });
});
router.post('/templates', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { name, business_unit_id, description, lines } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ error: 'Nama template transaksi wajib diisi' });
    }
    if (!Array.isArray(lines) || lines.length < 2) {
        return res.status(400).json({ error: 'Template harus memiliki minimal 2 baris akun' });
    }
    for (const l of lines) {
        if (!l.account_id) {
            return res.status(400).json({ error: 'Setiap baris template harus memiliki akun yang dipilih' });
        }
    }
    const org = database_1.query.get('SELECT id FROM organizations LIMIT 1');
    const templateId = (0, uuid_1.v4)();
    const cleanedLines = lines.map(l => ({
        account_id: l.account_id,
        description: l.description || '',
        debit: Number(l.debit || 0),
        credit: Number(l.credit || 0)
    }));
    database_1.query.run(`
    INSERT INTO journal_templates (id, organization_id, business_unit_id, name, description, lines, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [
        templateId,
        org?.id || 'org-default',
        business_unit_id || null,
        name.trim(),
        description?.trim() || '',
        JSON.stringify(cleanedLines),
        req.user?.id || null
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'CREATE_JOURNAL_TEMPLATE', 'journal_templates', templateId, `Menyimpan template transaksi jurnal: "${name.trim()}"`);
    const created = database_1.query.get(`
    SELECT jt.*, bu.name as businessUnitName, bu.code as businessUnitCode
    FROM journal_templates jt
    LEFT JOIN business_units bu ON bu.id = jt.business_unit_id
    WHERE jt.id = ?
  `, [templateId]);
    res.json({
        message: `Template transaksi "${name.trim()}" berhasil disimpan`,
        template: {
            ...created,
            lines: cleanedLines
        }
    });
});
// Update Template by ID
router.put('/templates/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id } = req.params;
    const { name, business_unit_id, description, lines } = req.body;
    const existing = database_1.query.get('SELECT * FROM journal_templates WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Template transaksi tidak ditemukan' });
    }
    if (!name || typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ error: 'Nama template transaksi wajib diisi' });
    }
    let finalLinesJson = existing.lines;
    let cleanedLines = [];
    if (lines !== undefined) {
        if (!Array.isArray(lines) || lines.length < 2) {
            return res.status(400).json({ error: 'Template harus memiliki minimal 2 baris akun' });
        }
        for (const l of lines) {
            if (!l.account_id) {
                return res.status(400).json({ error: 'Setiap baris template harus memiliki akun yang dipilih' });
            }
        }
        cleanedLines = lines.map((l) => ({
            account_id: l.account_id,
            description: l.description || '',
            debit: Number(l.debit || 0),
            credit: Number(l.credit || 0)
        }));
        finalLinesJson = JSON.stringify(cleanedLines);
    }
    else {
        try {
            cleanedLines = JSON.parse(existing.lines || '[]');
        }
        catch (_) {
            cleanedLines = [];
        }
    }
    database_1.query.run(`
    UPDATE journal_templates
    SET name = ?,
        business_unit_id = ?,
        description = ?,
        lines = ?
    WHERE id = ?
  `, [
        name.trim(),
        business_unit_id || null,
        description?.trim() || '',
        finalLinesJson,
        id
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'UPDATE_JOURNAL_TEMPLATE', 'journal_templates', id, `Memperbarui template transaksi jurnal: "${name.trim()}"`);
    const updated = database_1.query.get(`
    SELECT jt.*, bu.name as businessUnitName, bu.code as businessUnitCode
    FROM journal_templates jt
    LEFT JOIN business_units bu ON bu.id = jt.business_unit_id
    WHERE jt.id = ?
  `, [id]);
    res.json({
        message: `Template transaksi "${name.trim()}" berhasil diperbarui`,
        template: {
            ...updated,
            lines: cleanedLines
        }
    });
});
router.delete('/templates/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id } = req.params;
    const existing = database_1.query.get('SELECT * FROM journal_templates WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Template transaksi tidak ditemukan' });
    }
    database_1.query.run('DELETE FROM journal_templates WHERE id = ?', [id]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'DELETE_JOURNAL_TEMPLATE', 'journal_templates', id, `Menghapus template transaksi jurnal: "${existing.name}"`);
    res.json({ message: `Template transaksi "${existing.name}" berhasil dihapus` });
});
// ==========================================
// BUSINESS UNITS MANAGEMENT (CRUD)
// ==========================================
// Get All Business Units
router.get('/business-units', auth_middleware_1.authMiddleware, (req, res) => {
    const { search, unit_type, status } = req.query;
    const org = database_1.query.get('SELECT id FROM organizations LIMIT 1');
    const orgId = org?.id || '';
    let sql = `
    SELECT bu.*,
      (SELECT COUNT(*) FROM market_units WHERE business_unit_id = bu.id) as totalMarketUnits,
      (SELECT COUNT(*) FROM food_programs WHERE business_unit_id = bu.id) as totalFoodPrograms,
      (SELECT COUNT(*) FROM cash_accounts WHERE business_unit_id = bu.id) as totalCashAccounts,
      (SELECT COUNT(*) FROM journal_entries WHERE business_unit_id = bu.id) as totalJournals,
      (SELECT COUNT(*) FROM budgets WHERE business_unit_id = bu.id) as totalBudgets,
      (SELECT COUNT(*) FROM assets WHERE business_unit_id = bu.id) as totalAssets,
      (SELECT COUNT(*) FROM legal_documents WHERE business_unit_id = bu.id) as totalDocuments
    FROM business_units bu
    WHERE bu.organization_id = ?
  `;
    const params = [orgId];
    if (search && typeof search === 'string' && search.trim()) {
        const term = `%${search.trim().toLowerCase()}%`;
        sql += ' AND (LOWER(bu.name) LIKE ? OR LOWER(bu.code) LIKE ? OR LOWER(COALESCE(bu.manager_name, "")) LIKE ? OR LOWER(COALESCE(bu.description, "")) LIKE ?)';
        params.push(term, term, term, term);
    }
    if (unit_type && typeof unit_type === 'string' && unit_type !== 'all') {
        sql += ' AND bu.unit_type = ?';
        params.push(unit_type);
    }
    if (status === 'active') {
        sql += ' AND bu.is_active = 1';
    }
    else if (status === 'inactive') {
        sql += ' AND bu.is_active = 0';
    }
    sql += ' ORDER BY bu.code ASC';
    const units = database_1.query.all(sql, params);
    res.json({ units });
});
// Get Single Business Unit by ID
router.get('/business-units/:id', auth_middleware_1.authMiddleware, (req, res) => {
    const { id } = req.params;
    const unit = database_1.query.get(`
    SELECT bu.*,
      (SELECT COUNT(*) FROM market_units WHERE business_unit_id = bu.id) as totalMarketUnits,
      (SELECT COUNT(*) FROM food_programs WHERE business_unit_id = bu.id) as totalFoodPrograms,
      (SELECT COUNT(*) FROM cash_accounts WHERE business_unit_id = bu.id) as totalCashAccounts,
      (SELECT COUNT(*) FROM journal_entries WHERE business_unit_id = bu.id) as totalJournals,
      (SELECT COUNT(*) FROM budgets WHERE business_unit_id = bu.id) as totalBudgets,
      (SELECT COUNT(*) FROM assets WHERE business_unit_id = bu.id) as totalAssets,
      (SELECT COUNT(*) FROM legal_documents WHERE business_unit_id = bu.id) as totalDocuments
    FROM business_units bu
    WHERE bu.id = ?
  `, [id]);
    if (!unit) {
        return res.status(404).json({ error: 'Unit usaha tidak ditemukan' });
    }
    res.json({ unit });
});
// Create Business Unit
router.post('/business-units', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { code, name, unit_type, description, manager_name, phone, email, is_active } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ error: 'Nama unit usaha wajib diisi' });
    }
    if (!unit_type || typeof unit_type !== 'string' || !unit_type.trim()) {
        return res.status(400).json({ error: 'Jenis/sektor unit usaha wajib dipilih' });
    }
    const org = database_1.query.get('SELECT id FROM organizations LIMIT 1');
    const orgId = org?.id || '';
    // Generate code if empty
    let finalCode = (code || '').trim().toUpperCase();
    if (!finalCode) {
        const prefix = unit_type.slice(0, 4).toUpperCase();
        const countRow = database_1.query.get('SELECT COUNT(*) as count FROM business_units WHERE organization_id = ?', [orgId]);
        const num = String((countRow?.count || 0) + 1).padStart(2, '0');
        finalCode = `${prefix}-${num}`;
    }
    // Check duplicate code
    const existingCode = database_1.query.get('SELECT id FROM business_units WHERE organization_id = ? AND UPPER(code) = ?', [orgId, finalCode]);
    if (existingCode) {
        return res.status(400).json({ error: `Kode unit usaha "${finalCode}" sudah digunakan. Silakan gunakan kode unik lain.` });
    }
    const id = (0, uuid_1.v4)();
    const activeStatus = is_active !== undefined ? (is_active ? 1 : 0) : 1;
    database_1.query.run(`
    INSERT INTO business_units (
      id, organization_id, code, name, unit_type, description, 
      manager_name, phone, email, is_active, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `, [
        id,
        orgId,
        finalCode,
        name.trim(),
        unit_type.trim(),
        description?.trim() || null,
        manager_name?.trim() || null,
        phone?.trim() || null,
        email?.trim() || null,
        activeStatus
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'CREATE_BUSINESS_UNIT', 'business_units', id, `Menambahkan unit usaha baru: ${finalCode} - ${name.trim()}`);
    const created = database_1.query.get('SELECT * FROM business_units WHERE id = ?', [id]);
    res.status(201).json({
        message: `Unit usaha "${name.trim()}" (${finalCode}) berhasil ditambahkan`,
        unit: created
    });
});
// Update Business Unit
router.put('/business-units/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id } = req.params;
    const { code, name, unit_type, description, manager_name, phone, email, is_active } = req.body;
    const existing = database_1.query.get('SELECT * FROM business_units WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Unit usaha tidak ditemukan' });
    }
    if (!name || typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ error: 'Nama unit usaha wajib diisi' });
    }
    if (!unit_type || typeof unit_type !== 'string' || !unit_type.trim()) {
        return res.status(400).json({ error: 'Jenis/sektor unit usaha wajib dipilih' });
    }
    const finalCode = (code || existing.code).trim().toUpperCase();
    // Check duplicate code on other units
    const duplicate = database_1.query.get('SELECT id FROM business_units WHERE organization_id = ? AND UPPER(code) = ? AND id != ?', [existing.organization_id, finalCode, id]);
    if (duplicate) {
        return res.status(400).json({ error: `Kode unit usaha "${finalCode}" sudah digunakan oleh unit lain.` });
    }
    const activeStatus = is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active;
    database_1.query.run(`
    UPDATE business_units
    SET code = ?,
        name = ?,
        unit_type = ?,
        description = ?,
        manager_name = ?,
        phone = ?,
        email = ?,
        is_active = ?
    WHERE id = ?
  `, [
        finalCode,
        name.trim(),
        unit_type.trim(),
        description !== undefined ? (description?.trim() || null) : existing.description,
        manager_name !== undefined ? (manager_name?.trim() || null) : existing.manager_name,
        phone !== undefined ? (phone?.trim() || null) : existing.phone,
        email !== undefined ? (email?.trim() || null) : existing.email,
        activeStatus,
        id
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'UPDATE_BUSINESS_UNIT', 'business_units', id, `Memperbarui unit usaha: ${finalCode} - ${name.trim()}`);
    const updated = database_1.query.get('SELECT * FROM business_units WHERE id = ?', [id]);
    res.json({
        message: `Unit usaha "${name.trim()}" (${finalCode}) berhasil diperbarui`,
        unit: updated
    });
});
// Toggle Status Business Unit
router.patch('/business-units/:id/status', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id } = req.params;
    const existing = database_1.query.get('SELECT * FROM business_units WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Unit usaha tidak ditemukan' });
    }
    const newStatus = existing.is_active === 1 ? 0 : 1;
    database_1.query.run('UPDATE business_units SET is_active = ? WHERE id = ?', [newStatus, id]);
    const label = newStatus === 1 ? 'diaktifkan' : 'dinonaktifkan';
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'TOGGLE_STATUS_BUSINESS_UNIT', 'business_units', id, `Status unit usaha ${existing.code} - ${existing.name} diubah menjadi ${label}`);
    res.json({
        message: `Unit usaha "${existing.name}" berhasil ${label}`,
        is_active: newStatus
    });
});
// Delete Business Unit
router.delete('/business-units/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id } = req.params;
    const existing = database_1.query.get('SELECT * FROM business_units WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Unit usaha tidak ditemukan' });
    }
    // Check dependencies
    const marketUnits = database_1.query.get('SELECT COUNT(*) as count FROM market_units WHERE business_unit_id = ?', [id])?.count || 0;
    const foodPrograms = database_1.query.get('SELECT COUNT(*) as count FROM food_programs WHERE business_unit_id = ?', [id])?.count || 0;
    const cashAccounts = database_1.query.get('SELECT COUNT(*) as count FROM cash_accounts WHERE business_unit_id = ?', [id])?.count || 0;
    const journals = database_1.query.get('SELECT COUNT(*) as count FROM journal_entries WHERE business_unit_id = ?', [id])?.count || 0;
    const payments = database_1.query.get('SELECT COUNT(*) as count FROM payments WHERE business_unit_id = ?', [id])?.count || 0;
    const assets = database_1.query.get('SELECT COUNT(*) as count FROM assets WHERE business_unit_id = ?', [id])?.count || 0;
    const budgets = database_1.query.get('SELECT COUNT(*) as count FROM budgets WHERE business_unit_id = ?', [id])?.count || 0;
    const documents = database_1.query.get('SELECT COUNT(*) as count FROM legal_documents WHERE business_unit_id = ?', [id])?.count || 0;
    const inventory = database_1.query.get('SELECT COUNT(*) as count FROM inventory_items WHERE business_unit_id = ?', [id])?.count || 0;
    const totalDeps = marketUnits + foodPrograms + cashAccounts + journals + payments + assets + budgets + documents + inventory;
    if (totalDeps > 0) {
        const depList = [];
        if (marketUnits > 0)
            depList.push(`${marketUnits} unit/lapak pasar`);
        if (foodPrograms > 0)
            depList.push(`${foodPrograms} program ketahanan pangan`);
        if (cashAccounts > 0)
            depList.push(`${cashAccounts} akun kas/bank`);
        if (journals > 0)
            depList.push(`${journals} transaksi jurnal`);
        if (payments > 0)
            depList.push(`${payments} transaksi pembayaran`);
        if (assets > 0)
            depList.push(`${assets} aset terdaftar`);
        if (budgets > 0)
            depList.push(`${budgets} anggaran`);
        if (documents > 0)
            depList.push(`${documents} dokumen/surat`);
        if (inventory > 0)
            depList.push(`${inventory} item persediaan`);
        return res.status(400).json({
            error: `Unit usaha "${existing.name}" tidak dapat dihapus karena masih memiliki data terkait: ${depList.join(', ')}. Silakan nonaktifkan (status Non-Aktif) unit usaha ini agar tidak dapat digunakan dalam transaksi baru.`,
            hasDependencies: true,
            dependencies: {
                marketUnits,
                foodPrograms,
                cashAccounts,
                journals,
                payments,
                assets,
                budgets,
                documents,
                inventory
            }
        });
    }
    // Safe to delete
    database_1.query.run('DELETE FROM business_units WHERE id = ?', [id]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'DELETE_BUSINESS_UNIT', 'business_units', id, `Menghapus unit usaha: ${existing.code} - ${existing.name}`);
    res.json({
        message: `Unit usaha "${existing.name}" (${existing.code}) berhasil dihapus permanen`
    });
});
exports.default = router;
