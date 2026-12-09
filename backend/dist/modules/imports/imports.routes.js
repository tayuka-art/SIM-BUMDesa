"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const uuid_1 = require("uuid");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
// 1. Download Sample Templates
router.get('/templates/:type', auth_middleware_1.authMiddleware, (req, res) => {
    const { type } = req.params;
    if (type === 'merchants') {
        const csv = `nama_lengkap,nik,telepon,alamat,jenis_usaha\nBpk. H. Sukirno,3302191203840001,081234567890,"RT 01/RW 02 Sukamaju",sembako\nIbu Siti Aminah,3302195607900002,081398765432,"RT 03/RW 01 Sukamaju",sayur_mayur\nBpk. Taufik Hidayat,3302192109880003,085712349876,"RT 02/RW 04 Sukamaju",kuliner`;
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="template_pedagang_bumdesa.csv"');
        return res.send(csv);
    }
    else if (type === 'units') {
        const csv = `kode_unit,zona,tipe,luas_m2,tarif_bulanan,tarif_harian\nK-041,ZONA-A,kios,12,350000,15000\nL-061,ZONA-B,los,8,200000,10000\nLP-071,ZONA-D,lapak,4,100000,5000`;
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="template_tempat_usaha.csv"');
        return res.send(csv);
    }
    return res.status(400).json({ error: 'Tipe template tidak dikenali' });
});
// 2. Validate and Preview CSV Data (Checks for duplicates and format errors)
router.post('/preview', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'petugas_pasar', 'pengelola_pangan'), (req, res) => {
    const { type, rows } = req.body;
    if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(400).json({ error: 'Tidak ada baris data yang dikirim untuk divalidasi' });
    }
    const validatedRows = [];
    let validCount = 0;
    let duplicateCount = 0;
    let errorCount = 0;
    if (type === 'merchants') {
        const existingNiks = new Set(database_1.query.all('SELECT nik FROM merchants WHERE nik IS NOT NULL').map(m => m.nik));
        for (let i = 0; i < rows.length; i++) {
            const r = rows[i];
            const errors = [];
            let isDuplicate = false;
            if (!r.nama_lengkap || String(r.nama_lengkap).trim() === '') {
                errors.push('Nama lengkap wajib diisi');
            }
            if (r.nik) {
                const cleanNik = String(r.nik).trim();
                if (existingNiks.has(cleanNik)) {
                    isDuplicate = true;
                    errors.push(`NIK ${cleanNik} sudah terdaftar di database (duplikasi)`);
                }
            }
            if (errors.length > 0) {
                if (isDuplicate)
                    duplicateCount++;
                else
                    errorCount++;
            }
            else {
                validCount++;
            }
            validatedRows.push({
                rowNumber: i + 1,
                data: r,
                isValid: errors.length === 0,
                isDuplicate,
                errors
            });
        }
    }
    else if (type === 'units') {
        const existingCodes = new Set(database_1.query.all('SELECT unit_code FROM market_units').map(u => u.unit_code));
        for (let i = 0; i < rows.length; i++) {
            const r = rows[i];
            const errors = [];
            let isDuplicate = false;
            if (!r.kode_unit)
                errors.push('Kode unit wajib diisi');
            else if (existingCodes.has(String(r.kode_unit).trim())) {
                isDuplicate = true;
                errors.push(`Kode unit ${r.kode_unit} sudah ada di database`);
            }
            if (errors.length > 0) {
                if (isDuplicate)
                    duplicateCount++;
                else
                    errorCount++;
            }
            else {
                validCount++;
            }
            validatedRows.push({
                rowNumber: i + 1,
                data: r,
                isValid: errors.length === 0,
                isDuplicate,
                errors
            });
        }
    }
    res.json({
        summary: {
            totalRows: rows.length,
            validCount,
            duplicateCount,
            errorCount
        },
        rows: validatedRows
    });
});
// 3. Commit Validated Rows
router.post('/commit', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'petugas_pasar'), (req, res) => {
    const { type, validRows } = req.body;
    if (!Array.isArray(validRows) || validRows.length === 0) {
        return res.status(400).json({ error: 'Tidak ada baris valid yang siap disimpan' });
    }
    const org = database_1.query.get('SELECT id FROM organizations LIMIT 1');
    let inserted = 0;
    database_1.query.transaction(() => {
        if (type === 'merchants') {
            const count = database_1.query.get('SELECT COUNT(*) as c FROM merchants')?.c || 0;
            for (let i = 0; i < validRows.length; i++) {
                const r = validRows[i];
                const mCode = `PED-${(count + i + 1).toString().padStart(4, '0')}`;
                database_1.query.run(`
          INSERT INTO merchants (id, organization_id, merchant_code, full_name, nik, phone, address, business_type, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'aktif')
        `, [(0, uuid_1.v4)(), org.id, mCode, r.nama_lengkap, r.nik || null, r.telepon || null, r.alamat || null, r.jenis_usaha || 'umum']);
                inserted++;
            }
        }
    });
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'IMPORT_DATA', type, null, `Berhasil mengimpor ${inserted} baris data ${type} ke sistem`);
    res.json({
        message: `Berhasil mengimpor ${inserted} data ${type}`,
        insertedCount: inserted
    });
});
exports.default = router;
