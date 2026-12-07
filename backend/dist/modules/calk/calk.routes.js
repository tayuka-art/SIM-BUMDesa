"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureCalkInitialized = ensureCalkInitialized;
exports.getLiveJournalBalances = getLiveJournalBalances;
exports.getLiveCalkData = getLiveCalkData;
const express_1 = require("express");
const uuid_1 = require("uuid");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
// Ensure Default Financial Report and CALK Notes exist
function ensureCalkInitialized() {
    const org = database_1.query.get('SELECT * FROM organizations LIMIT 1');
    const period = database_1.query.get('SELECT * FROM accounting_periods WHERE is_closed = 0 LIMIT 1')
        || database_1.query.get('SELECT * FROM accounting_periods LIMIT 1');
    let report = database_1.query.get(`
    SELECT * FROM financial_reports 
    WHERE report_type = 'posisi_keuangan' 
    ORDER BY version_number DESC, snapshot_at DESC 
    LIMIT 1
  `);
    if (!report) {
        const newReportId = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO financial_reports (
        id, organization_id, period_id, report_type, version_number, status, 
        signed_by_director, signed_by_treasurer, signed_at, notes
      ) VALUES (?, ?, ?, 'posisi_keuangan', 1, 'approved', ?, ?, date('now'), 'Laporan Keuangan & Pengungkapan CALK Terpadu')
    `, [
            newReportId,
            org?.id || 'default-org',
            period?.id || 'default-period',
            org?.director_name || org?.leader_name || 'H. Rahmat Hidayat',
            org?.treasurer_name || 'Siti Nurhaliza, S.Ak.'
        ]);
        report = database_1.query.get('SELECT * FROM financial_reports WHERE id = ?', [newReportId]);
    }
    // Seed default 10 CALK notes if none exist
    const count = database_1.query.get('SELECT COUNT(*) as c FROM calk_notes')?.c || 0;
    if (count === 0 && report) {
        const defaultNotes = [
            {
                code: 'CALK-01',
                category: 'profil_entitas',
                title: 'Gambaran Umum dan Profil Entitas BUMDesa',
                narrative: `Badan Usaha Milik Desa (BUMDesa) "${org?.name || 'Cipta Karya Mandiri'}" Desa ${org?.village_name || 'Blederan'}, Kecamatan ${org?.district_name || 'Mojotengah'}, Kabupaten ${org?.regency_name || 'Wonosobo'} didirikan sebagai badan hukum berdasarkan Peraturan Pemerintah No. 11 Tahun 2021 dan Peraturan Desa. BUMDesa berkedudukan di Kompleks Kantor Desa ${org?.village_name || 'Blederan'} dengan legalitas Kemenkumham RI No. ${org?.legal_identity_number || 'AHU-00142.AH.02.01.TAHUN 2021'}. Saat ini mengoperasikan Unit Usaha Pengelolaan Pasar Desa, Ketahanan Pangan, serta Unit Jasa & Perdagangan Umum.`,
                order: 1
            },
            {
                code: 'CALK-02',
                category: 'kebijakan_akuntansi',
                title: 'Dasar Penyusunan Laporan Keuangan & Kebijakan Akuntansi Signifikan',
                narrative: 'Laporan Keuangan disusun sesuai Standar Akuntansi Keuangan Entitas Privat (SAK EP) dan pedoman teknis penatausahaan keuangan BUMDesa Kemendesa PDTT. Basis penyusunan menggunakan asas akrual dan asas kelangsungan usaha (going concern). Pendapatan operasional diakui pada saat timbul hak penerimaan kas/retribusi. Beban diakui secara proporsional sesuai periode terjadinya mutasi pada buku jurnal umum.',
                order: 2
            },
            {
                code: 'CALK-03',
                category: 'aset_lancar',
                title: 'Kas dan Setara Kas (Kas Register & Rekening Bank)',
                narrative: 'Kas dan setara kas mencakup uang kas tunai operasional kasir/bendahara BUMDesa serta saldo simpanan giro/tabungan di rekening bank pemerintah daerah yang tidak dibatasi penggunaannya. Posisi saldo kas dan bank berikut tersinkronisasi 100% dengan mutasi kas masuk dan keluar pada buku jurnal umum.',
                order: 3
            },
            {
                code: 'CALK-04',
                category: 'piutang',
                title: 'Piutang Usaha & Piutang Retribusi Pasar',
                narrative: 'Piutang usaha mencerminkan tagihan retribusi pemakaian kios, los, dan lapak harian pedagang pasar desa serta piutang kemitraan hasil panen. Seluruh piutang diakui berdasarkan dokumen penagihan sah dan dinyatakan sebesar nilai realisasi bersih tanpa indikasi kerugian piutang tak tertagih yang material.',
                order: 4
            },
            {
                code: 'CALK-05',
                category: 'aset_tetap',
                title: 'Aset Tetap, Inventaris Usaha & Sarana Prasarana',
                narrative: 'Aset tetap dinyatakan sebesar biaya perolehan historis. Aset tetap mencakup bangunan fisik kios pasar desa, instalasi sarana air bersih, kandang ternak, kolam bioflok, serta peralatan kantor penunjang operasional BUMDesa.',
                order: 5
            },
            {
                code: 'CALK-06',
                category: 'kewajiban',
                title: 'Kewajiban Lancar & Hutang Bagi Hasil Usaha',
                narrative: 'Kewajiban lancar mencakup saldo hutang bagi hasil yang menjadi hak Pemerintah Desa atas pembagian hasil usaha pasar, alokasi jasa operasional pengurus/pengawas, serta kewajiban jangka pendek operasional yang tersinkronisasi dengan jurnal umum.',
                order: 6
            },
            {
                code: 'CALK-07',
                category: 'ekuitas',
                title: 'Ekuitas & Struktur Permodalan BUMDesa',
                narrative: 'Ekuitas BUMDesa terdiri dari penyertaan modal desa awal yang disahkan melalui Peraturan Desa (Perdes), akumulasi cadangan modal, serta saldo laba/hasil usaha periode berjalan yang dihitung dari selisih pendapatan dan beban pada buku jurnal umum.',
                order: 7
            },
            {
                code: 'CALK-08',
                category: 'pendapatan',
                title: 'Pendapatan Usaha Operasional Unit-Unit BUMDesa',
                narrative: 'Pendapatan operasional diperoleh dari retribusi harian karcis pasar, sewa kios/los pedagang pasar desa, retribusi parkir terpadu, penjualan hasil panen peternakan & perikanan, serta pendapatan jasa lainnya yang tercatat pada jurnal penerimaan kas.',
                order: 8
            },
            {
                code: 'CALK-09',
                category: 'beban',
                title: 'Beban Operasional, Pemeliharaan & Administrasi Umum',
                narrative: 'Beban operasional terdiri atas beban kebersihan sampah pasar, penerangan listrik PLN, keamanan & ketertiban lingkungan, pemeliharaan fisik sarana, air PDAM, serta beban administrasi dan umum kesekretariatan yang dibukukan secara akrual pada jurnal umum.',
                order: 9
            },
            {
                code: 'CALK-10',
                category: 'alokasi_shu',
                title: 'Alokasi Sisa Hasil Usaha (SHU) / Laba Bersih Berjalan',
                narrative: 'Sisa Hasil Usaha (SHU) / Laba Bersih yang dibukukan pada jurnal umum dialokasikan sesuai Anggaran Dasar/Anggaran Rumah Tangga (AD/ART) BUMDesa dan keputusan Musyawarah Desa: Pendapatan Asli Desa (PADes) 35%, Cadangan Modal 20%, Jasa Pengurus/Karyawan 25%, Dana Pendidikan 10%, dan Dana Sosial Masyarakat 10%.',
                order: 10
            }
        ];
        defaultNotes.forEach(n => {
            database_1.query.run(`
        INSERT INTO calk_notes (id, report_id, note_code, category, title, narrative, order_index)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [(0, uuid_1.v4)(), report.id, n.code, n.category, n.title, n.narrative, n.order]);
        });
    }
    return report;
}
// Helper to get live account balances from posted journal entries
function getLiveJournalBalances() {
    const sql = `
    SELECT coa.id, coa.account_code as code, coa.account_name as name, 
           coa.account_type as type, coa.normal_balance as normalBalance,
           COALESCE(SUM(jl.debit), 0) as debit,
           COALESCE(SUM(jl.credit), 0) as credit
    FROM chart_of_accounts coa
    JOIN journal_lines jl ON jl.account_id = coa.id
    JOIN journal_entries je ON je.id = jl.journal_entry_id AND je.status IN ('posted', 'reversed')
    WHERE coa.is_active = 1
    GROUP BY coa.id
    ORDER BY coa.account_code ASC
  `;
    const rows = database_1.query.all(sql);
    return rows.map(r => {
        const d = Number(r.debit || 0);
        const c = Number(r.credit || 0);
        // Contra-asset (normalBalance credit on aset) reduces total asset value
        const balance = (r.type === 'aset' || r.type === 'beban') ? (d - c) : (c - d);
        return { ...r, debit: d, credit: c, balance };
    });
}
// Function to construct complete live CALK notes linked to General Journal
function getLiveCalkData() {
    const report = ensureCalkInitialized();
    const org = database_1.query.get('SELECT * FROM organizations LIMIT 1');
    const notes = database_1.query.all(`
    SELECT * FROM calk_notes 
    ORDER BY order_index ASC
  `);
    // Live account balances computed directly from posted general journal entries
    const liveAccounts = getLiveJournalBalances();
    const kasBankAccounts = liveAccounts.filter(a => a.type === 'aset' && (a.code.startsWith('1.1.01') || a.name.toLowerCase().includes('bank') || a.name.toLowerCase().includes('kas')));
    const piutangAccounts = liveAccounts.filter(a => a.type === 'aset' && a.code.startsWith('1.1.02'));
    const asetTetapAccounts = liveAccounts.filter(a => a.type === 'aset' && (a.code.startsWith('1.2') || a.code.startsWith('1.3')));
    const kewajibanAccounts = liveAccounts.filter(a => a.type === 'kewajiban');
    const ekuitasAccounts = liveAccounts.filter(a => a.type === 'ekuitas');
    const pendapatanAccounts = liveAccounts.filter(a => a.type === 'pendapatan');
    const bebanAccounts = liveAccounts.filter(a => a.type === 'beban');
    const totalPendapatan = pendapatanAccounts.reduce((s, p) => s + p.balance, 0);
    const totalBeban = bebanAccounts.reduce((s, b) => s + b.balance, 0);
    const labaBersih = totalPendapatan - totalBeban;
    const fullNotes = notes.map(n => {
        // Check if custom values were explicitly added for this note in database
        const dbValues = database_1.query.all(`
      SELECT * FROM calk_note_values 
      WHERE note_id = ? 
      ORDER BY id ASC
    `, [n.id]);
        let dynamicValues = [];
        // Dynamically generate real-time account breakdown from Jurnal Umum
        if (n.category === 'aset_lancar' || n.note_code === 'CALK-03') {
            dynamicValues = kasBankAccounts.map(a => ({
                id: a.id,
                label: `${a.code} - ${a.name}`,
                current_period_val: a.balance,
                prev_period_val: 0,
                notes: a.debit > 0 ? `Mutasi Debit Rp ${a.debit.toLocaleString('id-ID')} / Kredit Rp ${a.credit.toLocaleString('id-ID')}` : 'Saldo normal'
            }));
            if (dynamicValues.length > 0) {
                dynamicValues.push({
                    id: 'total-kas-bank',
                    label: 'TOTAL KAS DAN SETARA KAS',
                    current_period_val: kasBankAccounts.reduce((s, a) => s + a.balance, 0),
                    prev_period_val: 0,
                    notes: 'Tersambung langsung ke Buku Kas, Bank & Neraca'
                });
            }
        }
        else if (n.category === 'piutang' || n.note_code === 'CALK-04') {
            dynamicValues = piutangAccounts.map(a => ({
                id: a.id,
                label: `${a.code} - ${a.name}`,
                current_period_val: a.balance,
                prev_period_val: 0,
                notes: 'Tagihan aktif retribusi pasar terverifikasi'
            }));
            if (dynamicValues.length > 0) {
                dynamicValues.push({
                    id: 'total-piutang',
                    label: 'TOTAL PIUTANG USAHA & RETRIBUSI',
                    current_period_val: piutangAccounts.reduce((s, a) => s + a.balance, 0),
                    prev_period_val: 0,
                    notes: 'Tersambung Neraca Saldo'
                });
            }
        }
        else if (n.category === 'aset_tetap' || n.note_code === 'CALK-05') {
            const totalAsetTetapNeto = asetTetapAccounts.reduce((s, a) => s + a.balance, 0);
            const registeredAssetsCount = database_1.query.get("SELECT COUNT(*) as c FROM assets WHERE status = 'aktif'")?.c || 0;
            dynamicValues = asetTetapAccounts.map(a => ({
                id: a.id,
                label: `${a.code} - ${a.name}`,
                current_period_val: a.balance,
                prev_period_val: 0,
                notes: a.normalBalance === 'credit'
                    ? 'Akumulasi penyusutan (pengurang nilai buku aset tetap)'
                    : 'Biaya perolehan aset tetap & sarana usaha'
            }));
            if (dynamicValues.length > 0) {
                dynamicValues.push({
                    id: 'total-aset-tetap-neto',
                    label: 'TOTAL NILAI BUKU ASET TETAP (NETO)',
                    current_period_val: totalAsetTetapNeto,
                    prev_period_val: 0,
                    notes: registeredAssetsCount > 0
                        ? `Tersinkronisasi dengan ${registeredAssetsCount} unit inventaris Aset Tetap & Neraca`
                        : 'Tersambung langsung ke Neraca'
                });
            }
            else {
                dynamicValues = [
                    { id: 'at-1', label: '1.2.01.01 - Bangunan Kios & Los Pasar Desa', current_period_val: 0, prev_period_val: 0, notes: 'Aset desa dikelola BUMDesa' },
                    { id: 'at-2', label: '1.2.01.02 - Fasilitas Sarana Ternak Kambing & Bioflok', current_period_val: 0, prev_period_val: 0, notes: 'Aset produktif unit pangan' }
                ];
            }
        }
        else if (n.category === 'kewajiban' || n.note_code === 'CALK-06') {
            dynamicValues = kewajibanAccounts.map(a => ({
                id: a.id,
                label: `${a.code} - ${a.name}`,
                current_period_val: a.balance,
                prev_period_val: 0,
                notes: 'Kewajiban jangka pendek operasional'
            }));
            if (dynamicValues.length > 0) {
                dynamicValues.push({
                    id: 'total-kewajiban',
                    label: 'TOTAL KEWAJIBAN LANCAR',
                    current_period_val: kewajibanAccounts.reduce((s, a) => s + a.balance, 0),
                    prev_period_val: 0,
                    notes: 'Tersambung ke Neraca'
                });
            }
        }
        else if (n.category === 'ekuitas' || n.note_code === 'CALK-07') {
            const modalAwal = ekuitasAccounts.reduce((s, a) => s + a.balance, 0);
            dynamicValues = [
                { id: 'eq-1', label: 'Modal Awal Disetor / Penyertaan Modal Desa', current_period_val: modalAwal, prev_period_val: 0, notes: 'Perdes Pendirian BUMDesa' },
                { id: 'eq-2', label: 'Laba Bersih / Hasil Usaha Berjalan dari Jurnal', current_period_val: labaBersih, prev_period_val: 0, notes: 'Hasil pendapatan dikurangi beban jurnal' },
                { id: 'eq-3', label: 'TOTAL EKUITAS AKHIR', current_period_val: modalAwal + labaBersih, prev_period_val: 0, notes: 'Seimbang dengan Posisi Keuangan' }
            ];
        }
        else if (n.category === 'pendapatan' || n.note_code === 'CALK-08') {
            dynamicValues = pendapatanAccounts.map(a => ({
                id: a.id,
                label: `${a.code} - ${a.name}`,
                current_period_val: a.balance,
                prev_period_val: 0,
                notes: `Total penerimaan tercatat Rp ${a.balance.toLocaleString('id-ID')}`
            }));
            if (dynamicValues.length > 0) {
                dynamicValues.push({
                    id: 'total-pendapatan',
                    label: 'GRAND TOTAL PENDAPATAN OPERASIONAL',
                    current_period_val: totalPendapatan,
                    prev_period_val: 0,
                    notes: 'Tersambung ke Laporan Laba Rugi'
                });
            }
        }
        else if (n.category === 'beban' || n.note_code === 'CALK-09') {
            dynamicValues = bebanAccounts.map(a => ({
                id: a.id,
                label: `${a.code} - ${a.name}`,
                current_period_val: a.balance,
                prev_period_val: 0,
                notes: `Pengeluaran operasional Rp ${a.balance.toLocaleString('id-ID')}`
            }));
            if (dynamicValues.length > 0) {
                dynamicValues.push({
                    id: 'total-beban',
                    label: 'GRAND TOTAL BEBAN OPERASIONAL',
                    current_period_val: totalBeban,
                    prev_period_val: 0,
                    notes: 'Tersambung ke Laporan Laba Rugi'
                });
            }
        }
        else if (n.category === 'alokasi_shu' || n.note_code === 'CALK-10') {
            const pades = Math.round(labaBersih * 0.35);
            const cadangan = Math.round(labaBersih * 0.20);
            const pengurus = Math.round(labaBersih * 0.25);
            const pendidikan = Math.round(labaBersih * 0.10);
            const sosial = Math.round(labaBersih * 0.10);
            dynamicValues = [
                { id: 'shu-1', label: 'Sisa Hasil Usaha (Laba Bersih) dari Jurnal', current_period_val: labaBersih, prev_period_val: 0, notes: 'Dasar pembagian hasil usaha' },
                { id: 'shu-2', label: '1. Pendapatan Asli Desa / PADes (35%)', current_period_val: pades, prev_period_val: 0, notes: 'Setoran ke kas desa' },
                { id: 'shu-3', label: '2. Cadangan Modal BUMDesa (20%)', current_period_val: cadangan, prev_period_val: 0, notes: 'Pengembangan modal usaha' },
                { id: 'shu-4', label: '3. Jasa Pengurus, Penasihat & Pengawas (25%)', current_period_val: pengurus, prev_period_val: 0, notes: 'Apresiasi kinerja pelaksana' },
                { id: 'shu-5', label: '4. Dana Pendidikan & Pelatihan (10%)', current_period_val: pendidikan, prev_period_val: 0, notes: 'Peningkatan kapasitas SDM' },
                { id: 'shu-6', label: '5. Dana Sosial Kemasyarakatan (10%)', current_period_val: sosial, prev_period_val: 0, notes: 'Bantuan sosial warga desa' }
            ];
        }
        const mergedValues = dbValues.length > 0 ? dbValues : dynamicValues;
        return {
            ...n,
            values: mergedValues
        };
    });
    return {
        report,
        organization: org,
        notes: fullNotes,
        summary: {
            totalKasBank: kasBankAccounts.reduce((s, a) => s + a.balance, 0),
            totalPiutang: piutangAccounts.reduce((s, a) => s + a.balance, 0),
            totalPendapatan,
            totalBeban,
            labaBersih
        }
    };
}
// 1. Get Complete CALK Document
router.get('/', auth_middleware_1.authMiddleware, (req, res) => {
    const data = getLiveCalkData();
    res.json(data);
});
// 2. Update a CALK Note Narrative
router.put('/notes/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara', 'direktur'), (req, res) => {
    const { id } = req.params;
    const { title, narrative } = req.body;
    const note = database_1.query.get('SELECT * FROM calk_notes WHERE id = ?', [id]);
    if (!note)
        return res.status(404).json({ error: 'Catatan CALK tidak ditemukan' });
    database_1.query.run(`
    UPDATE calk_notes
    SET title = ?, narrative = ?
    WHERE id = ?
  `, [title || note.title, narrative || note.narrative, id]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'UPDATE_CALK_NOTE', 'calk_notes', id, `Pembaruan Catatan CALK: ${note.title}`);
    res.json({ message: 'Catatan pengungkapan CALK berhasil diperbarui' });
});
// 3. Add Custom Note to CALK
router.post('/notes', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'bendahara'), (req, res) => {
    const { report_id, note_code, category, title, narrative } = req.body;
    if (!title || !narrative) {
        return res.status(400).json({ error: 'Judul dan uraian pengungkapan wajib diisi' });
    }
    const report = ensureCalkInitialized();
    const rId = report_id || report?.id;
    const id = (0, uuid_1.v4)();
    const count = database_1.query.get('SELECT COUNT(*) as c FROM calk_notes')?.c || 0;
    database_1.query.run(`
    INSERT INTO calk_notes (id, report_id, note_code, category, title, narrative, order_index)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [id, rId, note_code || `CALK-${(count + 1).toString().padStart(2, '0')}`, category || 'pengungkapan_lain', title, narrative, count + 1]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'CREATE_CALK_NOTE', 'calk_notes', id, `Menambahkan Catatan CALK baru: ${title}`);
    res.json({ message: 'Catatan CALK baru berhasil ditambahkan', id });
});
exports.default = router;
