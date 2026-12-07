"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const uuid_1 = require("uuid");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const calk_routes_1 = require("../calk/calk.routes");
const router = (0, express_1.Router)();
// Helper to compute account balances for reports with date and unit filtering
function getAccountBalances(unitId, startDate, endDate) {
    let sql = `
    SELECT coa.id, coa.account_code as code, coa.account_name as name, 
           coa.account_type as type, coa.normal_balance as normalBalance,
           coa.business_unit_id as businessUnitId, bu.code as unitCode, bu.name as unitName,
           COALESCE(SUM(CASE WHEN je.id IS NOT NULL THEN jl.debit ELSE 0 END), 0) as debit,
           COALESCE(SUM(CASE WHEN je.id IS NOT NULL THEN jl.credit ELSE 0 END), 0) as credit
    FROM chart_of_accounts coa
    LEFT JOIN business_units bu ON bu.id = coa.business_unit_id
    LEFT JOIN journal_lines jl ON jl.account_id = coa.id
    LEFT JOIN journal_entries je ON je.id = jl.journal_entry_id AND je.status IN ('posted', 'reversed')
  `;
    if (endDate && startDate) {
        sql = sql.replace("je.status IN ('posted', 'reversed')", `je.status IN ('posted', 'reversed') AND je.journal_date <= '${endDate}' AND (coa.account_type IN ('aset', 'kewajiban', 'ekuitas') OR je.journal_date >= '${startDate}')`);
    }
    else if (endDate) {
        sql = sql.replace("je.status IN ('posted', 'reversed')", `je.status IN ('posted', 'reversed') AND je.journal_date <= '${endDate}'`);
    }
    else if (startDate) {
        sql = sql.replace("je.status IN ('posted', 'reversed')", `je.status IN ('posted', 'reversed') AND (coa.account_type IN ('aset', 'kewajiban', 'ekuitas') OR je.journal_date >= '${startDate}')`);
    }
    const whereConditions = ['coa.is_active = 1'];
    const params = [];
    if (unitId && unitId !== 'semua') {
        whereConditions.push('(coa.business_unit_id = ? OR coa.business_unit_id IS NULL)');
        params.push(unitId);
    }
    sql += ' WHERE ' + whereConditions.join(' AND ');
    sql += ' GROUP BY coa.id ORDER BY coa.account_code ASC';
    const rows = database_1.query.all(sql, params);
    return rows.map(r => {
        const d = Number(r.debit || 0);
        const c = Number(r.credit || 0);
        // Contra-asset (e.g. Akumulasi Penyusutan) has normal_balance 'credit', so d - c yields negative to reduce net asset value
        const balance = (r.type === 'aset' || r.type === 'beban') ? (d - c) : (c - d);
        return {
            ...r,
            balance
        };
    });
}
// 1. Balance Sheet (Laporan Posisi Keuangan / Neraca)
router.get('/balance-sheet', auth_middleware_1.authMiddleware, (req, res) => {
    const { unit_id, start_date, end_date } = req.query;
    const accounts = getAccountBalances(unit_id, start_date, end_date);
    // Group accounts
    const asetLancar = accounts.filter(a => a.type === 'aset' && (a.code.startsWith('1.1') || a.code.startsWith('1-1')));
    const asetTetap = accounts.filter(a => a.type === 'aset' && (a.code.startsWith('1.2') || a.code.startsWith('1.3') || a.code.startsWith('1-2') || (!a.code.startsWith('1.1') && !a.code.startsWith('1-1'))));
    const kewajiban = accounts.filter(a => a.type === 'kewajiban');
    const ekuitas = accounts.filter(a => a.type === 'ekuitas');
    const pendapatan = accounts.filter(a => a.type === 'pendapatan');
    const beban = accounts.filter(a => a.type === 'beban');
    const totalPendapatan = pendapatan.reduce((acc, a) => acc + a.balance, 0);
    const totalBeban = beban.reduce((acc, a) => acc + a.balance, 0);
    const labaTahunBerjalan = totalPendapatan - totalBeban;
    const totalAsetLancar = asetLancar.reduce((acc, a) => acc + a.balance, 0);
    const totalAsetTetap = asetTetap.reduce((acc, a) => acc + a.balance, 0);
    const totalAset = totalAsetLancar + totalAsetTetap;
    const totalKewajiban = kewajiban.reduce((acc, a) => acc + a.balance, 0);
    const totalEkuitasModal = ekuitas.reduce((acc, a) => acc + a.balance, 0);
    const totalEkuitasFinal = totalEkuitasModal + labaTahunBerjalan;
    const totalKewajibanEkuitas = totalKewajiban + totalEkuitasFinal;
    const reportMeta = database_1.query.get(`
    SELECT * FROM financial_reports 
    WHERE report_type = 'posisi_keuangan' 
    ORDER BY version_number DESC, snapshot_at DESC 
    LIMIT 1
  `);
    const org = database_1.query.get('SELECT * FROM organizations LIMIT 1');
    res.json({
        organization: org,
        meta: reportMeta || { status: 'draft', version_number: 1 },
        asetLancar: { items: asetLancar, total: totalAsetLancar },
        asetTetap: { items: asetTetap, total: totalAsetTetap },
        totalAset,
        kewajiban: { items: kewajiban, total: totalKewajiban },
        ekuitas: {
            items: ekuitas,
            labaTahunBerjalan,
            total: totalEkuitasFinal
        },
        totalKewajibanEkuitas,
        isBalanced: Math.abs(totalAset - totalKewajibanEkuitas) < 0.01
    });
});
// 2. Profit & Loss (Laporan Laba Rugi Komprehensif)
router.get('/profit-loss', auth_middleware_1.authMiddleware, (req, res) => {
    const { unit_id, start_date, end_date } = req.query;
    const accounts = getAccountBalances(unit_id, start_date, end_date);
    const pendapatanPasar = accounts.filter(a => a.type === 'pendapatan' && (a.code.startsWith('4.1') || a.code.startsWith('4-1')));
    const pendapatanPangan = accounts.filter(a => a.type === 'pendapatan' && (a.code.startsWith('4.2') || a.code.startsWith('4-2')));
    const pendapatanLain = accounts.filter(a => a.type === 'pendapatan' && !a.code.startsWith('4.1') && !a.code.startsWith('4-1') && !a.code.startsWith('4.2') && !a.code.startsWith('4-2'));
    const bebanPasar = accounts.filter(a => a.type === 'beban' && (a.code.startsWith('5.1') || a.code.startsWith('5-1')));
    const bebanPangan = accounts.filter(a => a.type === 'beban' && (a.code.startsWith('5.2') || a.code.startsWith('5-2')));
    const bebanUmum = accounts.filter(a => a.type === 'beban' && (a.code.startsWith('5.3') || a.code.startsWith('5.4') || a.code.startsWith('5.5') || a.code.startsWith('5-3') || a.code.startsWith('5-0')));
    const totalPendapatanPasar = pendapatanPasar.reduce((acc, a) => acc + a.balance, 0);
    const totalPendapatanPangan = pendapatanPangan.reduce((acc, a) => acc + a.balance, 0);
    const totalPendapatanLain = pendapatanLain.reduce((acc, a) => acc + a.balance, 0);
    const grandTotalPendapatan = totalPendapatanPasar + totalPendapatanPangan + totalPendapatanLain;
    const totalBebanPasar = bebanPasar.reduce((acc, a) => acc + a.balance, 0);
    const totalBebanPangan = bebanPangan.reduce((acc, a) => acc + a.balance, 0);
    const totalBebanUmum = bebanUmum.reduce((acc, a) => acc + a.balance, 0);
    const grandTotalBeban = totalBebanPasar + totalBebanPangan + totalBebanUmum;
    const labaBersih = grandTotalPendapatan - grandTotalBeban;
    const org = database_1.query.get('SELECT * FROM organizations LIMIT 1');
    res.json({
        organization: org,
        pendapatan: {
            pasar: { items: pendapatanPasar, total: totalPendapatanPasar },
            pangan: { items: pendapatanPangan, total: totalPendapatanPangan },
            lain: { items: pendapatanLain, total: totalPendapatanLain },
            grandTotal: grandTotalPendapatan
        },
        beban: {
            pasar: { items: bebanPasar, total: totalBebanPasar },
            pangan: { items: bebanPangan, total: totalBebanPangan },
            umum: { items: bebanUmum, total: totalBebanUmum },
            grandTotal: grandTotalBeban
        },
        labaBersih,
        labaUnitPasar: totalPendapatanPasar - totalBebanPasar,
        labaUnitPangan: totalPendapatanPangan - totalBebanPangan
    });
});
// 3. Cash Flow (Laporan Arus Kas)
router.get('/cash-flow', auth_middleware_1.authMiddleware, (req, res) => {
    const { start_date, end_date } = req.query;
    const accounts = getAccountBalances(undefined, start_date, end_date);
    const totalPenerimaanPasar = accounts.filter(a => a.code.startsWith('4.1') || a.code.startsWith('4-1')).reduce((acc, a) => acc + a.balance, 0);
    const totalPenerimaanPangan = accounts.filter(a => a.code.startsWith('4.2') || a.code.startsWith('4-2')).reduce((acc, a) => acc + a.balance, 0);
    const totalPengeluaranOperasional = accounts.filter(a => a.type === 'beban' && !a.code.startsWith('5.4') && !a.code.includes('3200')).reduce((acc, a) => acc + a.balance, 0);
    // Investing Cash Flow: cash outflows for Fixed Asset acquisition (debit 1.2.01/1.3, credit 1.1.01 Kas/Bank)
    let investSql = `
    SELECT COALESCE(SUM(jl_kas.credit - jl_kas.debit), 0) as cashSpentOnAssets
    FROM journal_entries je
    JOIN journal_lines jl_kas ON jl_kas.journal_entry_id = je.id
    JOIN chart_of_accounts coa_kas ON coa_kas.id = jl_kas.account_id
    WHERE je.status IN ('posted', 'reversed')
      AND (coa_kas.account_code LIKE '1.1.01%' OR LOWER(coa_kas.account_name) LIKE '%kas%' OR LOWER(coa_kas.account_name) LIKE '%bank%')
      AND EXISTS (
        SELECT 1 FROM journal_lines jl_ast
        JOIN chart_of_accounts coa_ast ON coa_ast.id = jl_ast.account_id
        WHERE jl_ast.journal_entry_id = je.id
          AND jl_ast.debit > 0
          AND (coa_ast.account_code LIKE '1.2.01%' OR coa_ast.account_code LIKE '1.3%')
      )
  `;
    const investParams = [];
    if (start_date) {
        investSql += ' AND je.journal_date >= ?';
        investParams.push(start_date);
    }
    if (end_date) {
        investSql += ' AND je.journal_date <= ?';
        investParams.push(end_date);
    }
    const pengadaanAset = Math.max(0, Number(database_1.query.get(investSql, investParams)?.cashSpentOnAssets || 0));
    const netKasInvestasi = -pengadaanAset;
    const arusKasOperasi = (totalPenerimaanPasar + totalPenerimaanPangan) - totalPengeluaranOperasional;
    // Kas & Setara Kas accounts directly from Jurnal Umum
    const kasAccounts = accounts.filter(a => a.type === 'aset' && (a.code.startsWith('1.1.01') || a.name.toLowerCase().includes('kas') || a.name.toLowerCase().includes('bank')));
    const saldoAkhirKas = kasAccounts.reduce((acc, a) => acc + a.balance, 0);
    let saldoAwalKas = 0;
    if (start_date) {
        const priorAccounts = getAccountBalances(undefined, undefined, start_date);
        const priorKas = priorAccounts.filter(a => a.type === 'aset' && (a.code.startsWith('1.1.01') || a.name.toLowerCase().includes('kas') || a.name.toLowerCase().includes('bank')));
        saldoAwalKas = priorKas.reduce((acc, a) => acc + a.balance, 0);
    }
    const kenaikanKas = saldoAkhirKas - saldoAwalKas;
    const org = database_1.query.get('SELECT * FROM organizations LIMIT 1');
    res.json({
        organization: org,
        operasi: {
            penerimaanPasar: totalPenerimaanPasar,
            penerimaanPangan: totalPenerimaanPangan,
            pengeluaranOperasional: totalPengeluaranOperasional,
            netKasOperasi: arusKasOperasi
        },
        investasi: {
            pengadaanAset,
            netKasInvestasi
        },
        pendanaan: {
            penyertaanModalDesa: 0,
            netKasPendanaan: 0
        },
        saldoAwalKas,
        kenaikanKas,
        saldoAkhirKas,
        rincianKasBank: kasAccounts.map(k => ({
            code: k.code,
            name: k.name,
            balance: k.balance
        }))
    });
});
// 4. Unit Performance Comparison
router.get('/unit-performance', auth_middleware_1.authMiddleware, (req, res) => {
    const units = database_1.query.all(`
    SELECT bu.*,
      (SELECT COUNT(*) FROM market_units WHERE business_unit_id = bu.id) as unitPlacesCount,
      (SELECT COUNT(*) FROM food_programs WHERE business_unit_id = bu.id) as programsCount
    FROM business_units bu
    WHERE bu.is_active = 1
  `);
    const accounts = getAccountBalances();
    const result = units.map(u => {
        let rev = 0;
        let exp = 0;
        if (u.unit_type === 'pasar') {
            rev = accounts.filter(a => a.code.startsWith('4.1') || a.code.startsWith('4-1')).reduce((acc, a) => acc + a.balance, 0);
            exp = accounts.filter(a => a.code.startsWith('5.1') || a.code.startsWith('5-1')).reduce((acc, a) => acc + a.balance, 0);
        }
        else if (u.unit_type === 'peternakan') {
            rev = accounts.filter(a => a.code.startsWith('4.2') || a.code.startsWith('4-2')).reduce((acc, a) => acc + a.balance, 0);
            exp = accounts.filter(a => a.code.startsWith('5.2') || a.code.startsWith('5-2')).reduce((acc, a) => acc + a.balance, 0);
        }
        const netMargin = rev > 0 ? Math.round(((rev - exp) / rev) * 100) : 0;
        return {
            id: u.id,
            code: u.code,
            name: u.name,
            type: u.unit_type,
            revenue: rev,
            expense: exp,
            profit: rev - exp,
            netMarginPercent: netMargin
        };
    });
    res.json({ units: result });
});
// 5. Sign / Approve Report
router.post('/approve', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara'), (req, res) => {
    const { report_type, status, notes } = req.body;
    const user = req.user;
    const existing = database_1.query.get('SELECT * FROM financial_reports WHERE report_type = ? ORDER BY version_number DESC LIMIT 1', [report_type || 'posisi_keuangan']);
    const org = database_1.query.get('SELECT * FROM organizations LIMIT 1');
    const period = database_1.query.get('SELECT * FROM accounting_periods WHERE is_closed = 0 LIMIT 1') || database_1.query.get('SELECT * FROM accounting_periods LIMIT 1');
    const nextVer = existing ? (existing.version_number || 1) + 1 : 1;
    const id = (0, uuid_1.v4)();
    const orgId = existing?.organization_id || org?.id || '';
    const periodId = existing?.period_id || period?.id || '';
    database_1.query.run(`
    INSERT INTO financial_reports (id, organization_id, period_id, report_type, version_number, status, signed_by_director, signed_by_treasurer, signed_at, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, date('now'), ?)
  `, [
        id,
        orgId,
        periodId,
        report_type || 'posisi_keuangan',
        nextVer,
        status || 'approved',
        user.role === 'direktur' ? user.fullName : (existing?.signed_by_director || org?.director_name || org?.leader_name || 'H. Rahmat Hidayat'),
        user.role === 'bendahara' ? user.fullName : (existing?.signed_by_treasurer || org?.treasurer_name || 'Siti Nurhaliza, S.Ak.'),
        notes || 'Pengesahan laporan periode berjalan'
    ]);
    (0, audit_middleware_1.recordAuditLog)(user.id, 'APPROVE_REPORT', 'financial_reports', id, `Pengesahan laporan ${report_type || 'posisi_keuangan'} versi ${nextVer} status '${status || 'approved'}' oleh ${user.fullName}`);
    res.json({
        message: `Laporan berhasil disahkan dengan Versi ${nextVer}`,
        version: nextVer,
        status: status || 'approved'
    });
});
// Helper to get or seed LPJ narrative sections
function getOrSeedLpjSections() {
    const existing = database_1.query.all('SELECT * FROM lpj_sections ORDER BY order_index ASC');
    if (existing.length >= 6) {
        const map = {};
        existing.forEach(s => {
            map[s.section_key] = s;
        });
        return { list: existing, map };
    }
    const defaultSections = [
        {
            key: 'pendahuluan',
            title: 'Pendahuluan & Dasar Hukum',
            order: 1,
            content: "Laporan Pertanggungjawaban (LPJ) ini disusun sebagai bentuk transparansi, akuntabilitas publik, dan pertanggungjawaban hukum Direksi serta Pengelola Operasional BUMDesa 'Maju Bersama Sejahtera' kepada masyarakat Desa Sukamaju melalui forum Musyawarah Desa (Musdes). Landasan hukum penyusunan mengacu pada Undang-Undang No. 6 Tahun 2014 tentang Desa, Peraturan Pemerintah No. 11 Tahun 2021 tentang Badan Usaha Milik Desa, Peraturan Menteri Desa PDTT No. 3 Tahun 2021 tentang Pendaftaran, Pendataan dan Pemeringkatan BUMDesa, serta Peraturan Desa Sukamaju No. 04 Tahun 2021 tentang Pendirian dan Pengelolaan BUMDesa."
        },
        {
            key: 'profil_singkat',
            title: 'Profil Singkat BUMDesa & Kepengurusan',
            order: 2,
            content: "BUMDesa 'Maju Bersama Sejahtera' Desa Sukamaju berbadan hukum resmi Kementerian Hukum dan HAM RI Nomor AHU-00142.AH.02.01.TAHUN 2021. Visi: Mewujudkan kemandirian ekonomi desa yang berkeadilan, berdaya saing, dan berkesinambungan. Misi: (1) Mengoptimalkan pemanfaatan aset produktif milik desa; (2) Memperluas kesempatan berusaha dan lapangan kerja bagi warga desa; (3) Memberikan kontribusi nyata terhadap Pendapatan Asli Desa (PADes); (4) Menyelenggarakan tata kelola usaha yang transparan, akuntabel, dan berbasis digital."
        },
        {
            key: 'laporan_management',
            title: 'Laporan Manajemen & Kebijakan Direksi',
            order: 4,
            content: "Sepanjang periode berjalan, manajemen pelaksana operasional BUMDesa memfokuskan strategi pada tiga pilar utama: (1) Penertiban administrasi perikatan sewa dan pemutakhiran data 220 unit kios, los, dan lapak Pasar Desa Sukamaju; (2) Perluasan program ketahanan pangan desa melalui pola kemitraan penggemukan kambing, budidaya bioflok lele, dan pertanian organik; (3) Peningkatan disiplin pembukuan berpasangan berbasis standar akuntansi keuangan. Seluruh kebijakan manajerial senantiasa dikonsultasikan bersama Penasihat (Kepala Desa) dan Badan Pengawas BUMDesa."
        },
        {
            key: 'analisa_kinerja',
            title: 'Analisa Kinerja Usaha & Operasional',
            order: 5,
            content: "Secara keseluruhan, kinerja operasional BUMDesa menunjukkan tren pertumbuhan yang sehat dan terukur. Unit Pasar Desa mencatatkan tingkat okupansi tempat usaha sebesar 81% dengan penerimaan sewa dan retribusi yang stabil serta rasio pemulihan piutang mencapai 91,2%. Sementara itu, Unit Usaha Ketahanan Pangan membukukan margin laba kotor yang memuaskan dari hasil penjualan ternak kambing dan panen padi organik seluas 3 hektar."
        },
        {
            key: 'rencana_kerja',
            title: 'Rencana Strategis Kerja Tahun Depan',
            order: 12,
            content: "Menyongsong tahun buku berikutnya, BUMDesa menetapkan sasaran strategis: (1) Penerapan sistem pembayaran retribusi harian 100% digital nontunai berbasis QRIS; (2) Revitalisasi infrastruktur los basah pasar desa dan penambahan fasilitas cold storage komoditas ikan; (3) Hilirisasi produk olahan pangan desa (kemasan beras organik bermerek BUMDes dan olahan lele beku); (4) Peningkatan target laba bersih konsolidasi sebesar 20% dan kenaikan alokasi setoran PADes ke Kas Desa."
        },
        {
            key: 'resiko_pengendalian',
            title: 'Manajemen Resiko Usaha & Langkah Pengendalian',
            order: 13,
            content: "Manajemen mengidentifikasi dan memitigasi 4 risiko pokok: (1) Risiko Operasional: Kerentanan penyakit ternak dan fluktuasi cuaca -> Mitigasi: Kerjasama vaksinasi berkala dengan dinas peternakan serta SOP sanitasi ketat; (2) Risiko Pasar: Fluktuasi harga komoditas panen -> Mitigasi: Perjanjian serap beli (offtaker) langsung dengan pedagang pasar desa; (3) Risiko Kredit / Tunggakan Sewa Pedagang -> Mitigasi: Skema angsuran harian lunak dan peringatan berkala; (4) Risiko Tata Kelola -> Mitigasi: Rekonsiliasi kas register harian dan audit berkala bersama BPD."
        }
    ];
    for (const s of defaultSections) {
        const existingRow = database_1.query.get('SELECT id FROM lpj_sections WHERE section_key = ?', [s.key]);
        if (!existingRow) {
            database_1.query.run(`
        INSERT INTO lpj_sections (id, section_key, title, content, order_index)
        VALUES (?, ?, ?, ?, ?)
      `, [(0, uuid_1.v4)(), s.key, s.title, s.content, s.order]);
        }
    }
    const updated = database_1.query.all('SELECT * FROM lpj_sections ORDER BY order_index ASC');
    const map = {};
    updated.forEach(s => {
        map[s.section_key] = s;
    });
    return { list: updated, map };
}
// 6. Accountability Report (Laporan Pertanggungjawaban Tahunan & Semesteran)
router.get('/accountability', auth_middleware_1.authMiddleware, (req, res) => {
    const periodType = req.query.period_type || 'tahunan'; // 'tahunan' | 'semesteran'
    const year = req.query.year || '2026';
    const semester = req.query.semester || '1'; // '1' | '2'
    let periodTitle = '';
    let periodRangeText = '';
    let reportDocNumber = '';
    let signDateText = '';
    let attachmentNotice = '';
    if (periodType === 'semesteran') {
        if (semester === '1') {
            periodTitle = `Laporan Pertanggungjawaban (LPJ) Semester I Tahun ${year}`;
            periodRangeText = `1 Januari s.d. 30 Juni ${year}`;
            reportDocNumber = `003/LPJ-SM1/${year}/BUMDES-SKM`;
            signDateText = `30 Juni ${year}`;
            attachmentNotice = 'Dokumen Evaluasi Kinerja Semester I BUMDesa';
        }
        else {
            periodTitle = `Laporan Pertanggungjawaban (LPJ) Semester II Tahun ${year}`;
            periodRangeText = `1 Juli s.d. 31 Desember ${year}`;
            reportDocNumber = `006/LPJ-SM2/${year}/BUMDES-SKM`;
            signDateText = `31 Desember ${year}`;
            attachmentNotice = 'Dokumen Evaluasi Kinerja Semester II BUMDesa';
        }
    }
    else {
        periodTitle = `Laporan Pertanggungjawaban (LPJ) Tahunan - Tahun Buku ${year}`;
        periodRangeText = `1 Januari s.d. 31 Desember ${year}`;
        reportDocNumber = `008/LPJ-THN/${year}/BUMDES-SKM`;
        signDateText = `31 Desember ${year}`;
        attachmentNotice = 'Berkas Dokumen Pokok Musyawarah Desa (Musdes LPJ Tahunan)';
    }
    const org = database_1.query.get('SELECT * FROM organizations LIMIT 1');
    const accounts = getAccountBalances();
    // Financial calculations
    const pendapatanPasar = accounts.filter(a => a.type === 'pendapatan' && (a.code.startsWith('4.1') || a.code.startsWith('4-1'))).reduce((acc, a) => acc + a.balance, 0);
    const pendapatanPangan = accounts.filter(a => a.type === 'pendapatan' && (a.code.startsWith('4.2') || a.code.startsWith('4-2'))).reduce((acc, a) => acc + a.balance, 0);
    const pendapatanLain = accounts.filter(a => a.type === 'pendapatan' && !a.code.startsWith('4.1') && !a.code.startsWith('4-1') && !a.code.startsWith('4.2') && !a.code.startsWith('4-2')).reduce((acc, a) => acc + a.balance, 0);
    const totalPendapatan = pendapatanPasar + pendapatanPangan + pendapatanLain;
    const bebanPasar = accounts.filter(a => a.type === 'beban' && (a.code.startsWith('5.1') || a.code.startsWith('5-1'))).reduce((acc, a) => acc + a.balance, 0);
    const bebanPangan = accounts.filter(a => a.type === 'beban' && (a.code.startsWith('5.2') || a.code.startsWith('5-2'))).reduce((acc, a) => acc + a.balance, 0);
    const bebanUmum = accounts.filter(a => a.type === 'beban' && (a.code.startsWith('5.3') || a.code.startsWith('5.4') || a.code.startsWith('5.5') || a.code.startsWith('5-3') || a.code.startsWith('5-0'))).reduce((acc, a) => acc + a.balance, 0);
    const totalBeban = bebanPasar + bebanPangan + bebanUmum;
    const labaBersih = totalPendapatan - totalBeban;
    // Balance sheet metrics
    const asetLancar = accounts.filter(a => a.type === 'aset' && (a.code.startsWith('1.1') || a.code.startsWith('1-1'))).reduce((acc, a) => acc + a.balance, 0);
    const asetTetap = accounts.filter(a => a.type === 'aset' && (a.code.startsWith('1.2') || a.code.startsWith('1.3') || a.code.startsWith('1-2') || (!a.code.startsWith('1.1') && !a.code.startsWith('1-1')))).reduce((acc, a) => acc + a.balance, 0);
    const totalAset = asetLancar + asetTetap;
    const kewajiban = accounts.filter(a => a.type === 'kewajiban').reduce((acc, a) => acc + a.balance, 0);
    const ekuitasModal = accounts.filter(a => a.type === 'ekuitas').reduce((acc, a) => acc + a.balance, 0);
    const totalEkuitas = ekuitasModal + labaBersih;
    // Kas flow from live journal balances
    const kasAccounts = accounts.filter(a => a.type === 'aset' && (a.code.startsWith('1.1.01') || a.name.toLowerCase().includes('kas') || a.name.toLowerCase().includes('bank')));
    const saldoAkhirKas = kasAccounts.reduce((acc, a) => acc + a.balance, 0);
    const arusKasOperasi = (pendapatanPasar + pendapatanPangan) - totalBeban;
    const saldoAwalKas = 0;
    // Alokasi Sisa Hasil Usaha / Laba Bersih sesuai AD/ART & PP 11/2021
    const profitAllocation = {
        pades: Math.round(labaBersih * 0.40), // 40% PADes
        padesPercent: 40,
        cadanganModal: Math.round(labaBersih * 0.25), // 25% Cadangan Modal
        cadanganModalPercent: 25,
        danaSosial: Math.round(labaBersih * 0.15), // 15% Sosial & Kemiskinan
        danaSosialPercent: 15,
        jasaProduksi: Math.round(labaBersih * 0.10), // 10% Jasa Produksi/Insentif
        jasaProduksiPercent: 10,
        danaPendidikan: Math.round(labaBersih * 0.10), // 10% Pendidikan/Pembinaan
        danaPendidikanPercent: 10
    };
    // Laporan Perubahan Ekuitas
    const modalAwal = 500000000;
    const penyertaanModalBaru = 0;
    const perubahanEkuitas = {
        modalAwal,
        penyertaanModalBaru,
        labaPeriodeBerjalan: labaBersih,
        alokasiPades: profitAllocation.pades,
        alokasiCadanganModal: profitAllocation.cadanganModal,
        saldoAkhirEkuitas: totalEkuitas
    };
    // Kinerja Pasar
    const marketTotalUnits = database_1.query.get('SELECT COUNT(*) as total FROM market_units')?.total || 220;
    const marketUnitsByType = {
        kios: database_1.query.get("SELECT COUNT(*) as c FROM market_units WHERE unit_type = 'kios'")?.c || 80,
        los: database_1.query.get("SELECT COUNT(*) as c FROM market_units WHERE unit_type = 'los'")?.c || 100,
        lapak: database_1.query.get("SELECT COUNT(*) as c FROM market_units WHERE unit_type = 'lapak'")?.c || 40
    };
    const marketOccupancy = {
        terisi: database_1.query.get("SELECT COUNT(*) as c FROM market_units WHERE status = 'terisi'")?.c || 185,
        kosong: database_1.query.get("SELECT COUNT(*) as c FROM market_units WHERE status = 'kosong'")?.c || 30,
        renovasi: database_1.query.get("SELECT COUNT(*) as c FROM market_units WHERE status = 'renovasi'")?.c || 5
    };
    const activeMerchants = database_1.query.get("SELECT COUNT(*) as c FROM merchants WHERE status = 'aktif'")?.c || 65;
    const marketBillingStats = database_1.query.get(`
    SELECT 
      COALESCE(SUM(amount_due), 0) as totalBilled,
      COALESCE(SUM(amount_paid), 0) as totalPaid,
      COALESCE(SUM(amount_due - amount_paid), 0) as totalArrears
    FROM market_charges
  `) || { totalBilled: 0, totalPaid: 0, totalArrears: 0 };
    // Kinerja Ketahanan Pangan
    const livestock = database_1.query.get('SELECT * FROM livestock_batches LIMIT 1') || {
        batch_code: 'BATCH-KMB-26A',
        livestock_type: 'kambing_etawa',
        initial_count: 40,
        current_count: 39,
        birth_count: 4,
        death_count: 1,
        sold_count: 4
    };
    const fishBatches = database_1.query.all('SELECT * FROM fish_batches') || [];
    const crops = database_1.query.all('SELECT * FROM crop_cycles') || [];
    const salesStats = database_1.query.get('SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as totalSales FROM production_sales') || { count: 0, totalSales: 0 };
    // Integrated CALK (Catatan atas Laporan Keuangan) from live journal balances
    const liveCalk = (0, calk_routes_1.getLiveCalkData)();
    const fullCalkNotes = liveCalk.notes;
    // Editable Sections of LPJ
    const lpjSectionsData = getOrSeedLpjSections();
    // Approval status for this LPJ
    const reportTypeKey = periodType === 'semesteran' ? `lpj_semester_${semester}` : 'lpj_tahunan';
    const reportMeta = database_1.query.get('SELECT * FROM financial_reports WHERE report_type = ? ORDER BY version_number DESC LIMIT 1', [reportTypeKey]) || {
        status: 'draft',
        version_number: 1,
        signed_by_director: org?.director_name || org?.leader_name || 'H. Rahmat Hidayat',
        signed_by_treasurer: org?.treasurer_name || 'Siti Nurhaliza, S.Ak.'
    };
    res.json({
        organization: org,
        meta: reportMeta,
        period: {
            type: periodType,
            year,
            semester,
            title: periodTitle,
            rangeText: periodRangeText,
            docNumber: reportDocNumber,
            signDateText,
            attachmentNotice
        },
        sections: lpjSectionsData.map,
        financial: {
            pendapatan: {
                pasar: pendapatanPasar,
                pangan: pendapatanPangan,
                lain: pendapatanLain,
                total: totalPendapatan
            },
            beban: {
                pasar: bebanPasar,
                pangan: bebanPangan,
                umum: bebanUmum,
                total: totalBeban
            },
            labaBersih,
            posisiKeuangan: {
                asetLancar,
                asetTetap,
                totalAset,
                kewajiban,
                ekuitasModal,
                totalEkuitas
            },
            perubahanEkuitas,
            arusKas: {
                arusKasOperasi,
                saldoAwalKas,
                saldoAkhirKas
            },
            profitAllocation
        },
        calk: {
            notes: fullCalkNotes
        },
        operational: {
            market: {
                totalUnits: marketTotalUnits,
                byType: marketUnitsByType,
                occupancy: marketOccupancy,
                occupancyRate: Math.round((marketOccupancy.terisi / marketTotalUnits) * 100),
                activeMerchants,
                billing: marketBillingStats
            },
            food: {
                livestock,
                fishBatches,
                crops,
                sales: salesStats
            }
        },
        officials: {
            director: {
                name: org?.director_name || org?.leader_name || 'H. Rahmat Hidayat',
                title: org?.director_title || 'Direktur BUMDesa',
                sk: org?.director_sk || 'SK Kepala Desa No. 04/2021',
                nik: org?.director_nik || '3302151208850001',
                phone: org?.director_phone || ''
            },
            treasurer: {
                name: org?.treasurer_name || 'Siti Nurhaliza, S.Ak.',
                title: org?.treasurer_title || 'Bendahara / Akuntan BUMDesa',
                reg: org?.treasurer_reg_no || 'Register Akuntan Desa No. 8921/BUMDES/2022',
                nik: org?.treasurer_nik || '3302152504920002',
                phone: org?.treasurer_phone || ''
            },
            secretary: {
                name: org?.secretary_name || 'Bambang Sutrisno, S.Kom.',
                title: org?.secretary_title || 'Sekretaris BUMDesa',
                nik: org?.secretary_nik || '3302151406880003',
                phone: org?.secretary_phone || ''
            },
            supervisor: {
                name: org?.supervisor_name || 'Drs. H. Mulyono',
                title: org?.supervisor_title || 'Ketua Badan Pengawas'
            },
            advisor: {
                name: org?.advisor_name || 'H. Ahmad Supriyanto, S.Sos.',
                title: org?.advisor_title || `Penasihat BUMDesa / Kepala Desa ${org?.village_name || 'Sukamaju'}`
            }
        }
    });
});
// 7. Get LPJ Sections (for Editor)
router.get('/lpj/sections', auth_middleware_1.authMiddleware, (req, res) => {
    const sections = getOrSeedLpjSections();
    res.json({ sections: sections.list, map: sections.map });
});
// 8. Update LPJ Section (Individual)
router.put('/lpj/sections/:key', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara'), (req, res) => {
    const { key } = req.params;
    const { title, content } = req.body;
    const user = req.user;
    if (!content) {
        return res.status(400).json({ error: 'Uraian konten bagian LPJ tidak boleh kosong' });
    }
    const existing = database_1.query.get('SELECT * FROM lpj_sections WHERE section_key = ?', [key]);
    if (existing) {
        database_1.query.run(`
      UPDATE lpj_sections
      SET title = COALESCE(?, title),
          content = ?,
          updated_at = datetime('now'),
          updated_by = ?
      WHERE section_key = ?
    `, [title || existing.title, content, user.fullName, key]);
    }
    else {
        database_1.query.run(`
      INSERT INTO lpj_sections (id, section_key, title, content, updated_by)
      VALUES (?, ?, ?, ?, ?)
    `, [(0, uuid_1.v4)(), key, title || key, content, user.fullName]);
    }
    (0, audit_middleware_1.recordAuditLog)(user.id, 'UPDATE_LPJ_SECTION', 'lpj_sections', key, `Memperbarui naskah LPJ: Bagian ${title || key}`);
    res.json({ message: 'Konten naskah LPJ berhasil diperbarui' });
});
// 9. Bulk Update LPJ Sections
router.put('/lpj/sections', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara'), (req, res) => {
    const { sections } = req.body; // array of { section_key, title, content }
    const user = req.user;
    if (!Array.isArray(sections)) {
        return res.status(400).json({ error: 'Format data sections harus array' });
    }
    for (const s of sections) {
        if (s.section_key && s.content) {
            const existing = database_1.query.get('SELECT * FROM lpj_sections WHERE section_key = ?', [s.section_key]);
            if (existing) {
                database_1.query.run(`
          UPDATE lpj_sections
          SET title = COALESCE(?, title),
              content = ?,
              updated_at = datetime('now'),
              updated_by = ?
          WHERE section_key = ?
        `, [s.title || existing.title, s.content, user.fullName, s.section_key]);
            }
            else {
                database_1.query.run(`
          INSERT INTO lpj_sections (id, section_key, title, content, updated_by)
          VALUES (?, ?, ?, ?, ?)
        `, [(0, uuid_1.v4)(), s.section_key, s.title || s.section_key, s.content, user.fullName]);
            }
        }
    }
    (0, audit_middleware_1.recordAuditLog)(user.id, 'BULK_UPDATE_LPJ_SECTIONS', 'lpj_sections', 'bulk', `Pembaruan menyeluruh naskah narasi dokumen LPJ`);
    res.json({ message: 'Seluruh bagian naskah LPJ berhasil diperbarui' });
});
// 10. Update CALK Note directly from LPJ
router.put('/lpj/calk/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara'), (req, res) => {
    const { id } = req.params;
    const { title, narrative } = req.body;
    const user = req.user;
    const existing = database_1.query.get('SELECT * FROM calk_notes WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Catatan CALK tidak ditemukan' });
    }
    database_1.query.run(`
    UPDATE calk_notes
    SET title = COALESCE(?, title), narrative = ?
    WHERE id = ?
  `, [title || existing.title, narrative, id]);
    (0, audit_middleware_1.recordAuditLog)(user.id, 'UPDATE_CALK_NOTE_LPJ', 'calk_notes', id, `Pembaruan Catatan CALK dari LPJ: ${existing.note_code}`);
    res.json({ message: 'Catatan CALK berhasil diperbarui' });
});
exports.default = router;
