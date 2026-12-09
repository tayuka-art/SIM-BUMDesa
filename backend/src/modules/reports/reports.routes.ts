import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../db/database';
import { authMiddleware, requireRole } from '../../middleware/auth.middleware';
import { recordAuditLog } from '../../middleware/audit.middleware';
import { getLiveCalkData } from '../calk/calk.routes';
import {
  getAccountBalances,
  computeCashFlow,
  documentHash,
  stripOrgLogos,
  sanitizeOrgForRole,
  isValidDateString,
  yearRange,
  semesterRange,
  prevDay,
  availableYears,
  defaultReportYear,
  indonesianLongDate
} from './reportUtils';
import { allocateSHU, getSHUAllocation, saveSHUAllocation, validateSHUAllocation, SHU_LABELS } from './shuAllocation';
import {
  getLpjOverrides, saveLpjOverrides, validateLpjOverrides,
  defaultRencanaCards, defaultRisikoRows, ovNum, ovText
} from './lpjOverrides';

const router = Router();

function periodInfo(year: string) {
  const { startDate, endDate } = yearRange(year);
  return {
    year,
    startDate,
    endDate,
    label: `Per ${indonesianLongDate(endDate)}`,
    rangeLabel: `Untuk Periode 1 Januari s.d. ${indonesianLongDate(endDate)}`,
    availableYears: availableYears()
  };
}

function parseYear(req: Request, res: Response): string | null {
  const year = ((req.query.year as string) || defaultReportYear()).trim();
  if (!/^\d{4}$/.test(year)) {
    res.status(400).json({ error: `Tahun tidak valid: ${year}` });
    return null;
  }
  return year;
}

/** Kode catatan CALK untuk tiap baris Neraca (kolom "Catatan" tidak lagi kosong). */
function calkNoteFor(code: string): string {
  if (code.startsWith('1.1.02')) return 'CALK-04';
  if (code.startsWith('1.1')) return 'CALK-03'; // kas/bank, persediaan, aset biologis, uang muka, dsb.
  if (code.startsWith('1.2') || code.startsWith('1.3')) return 'CALK-05';
  if (code.startsWith('2')) return 'CALK-06';
  if (code.startsWith('3')) return 'CALK-07';
  return '';
}

function withCalkNote<T extends { code: string }>(items: T[]) {
  return items.map((a) => ({ ...a, note: calkNoteFor(a.code) }));
}

// 0. Pengaturan Alokasi SHU (v1.4.1) — dibaca laporan LPJ & CALK.
//    GET: semua peran yang sudah login. PUT: hanya admin/direktur.
router.get('/shu-allocation', authMiddleware, (req: Request, res: Response) => {
  const allocation = getSHUAllocation();
  const row = query.get<any>('SELECT updated_at, updated_by FROM shu_allocation_settings WHERE id = ? LIMIT 1', ['default']);
  res.json({
    allocation,
    labels: SHU_LABELS,
    updatedAt: row?.updated_at || null,
    updatedBy: row?.updated_by || null
  });
});

router.put('/shu-allocation', authMiddleware, requireRole('admin', 'direktur'), (req: Request, res: Response) => {
  const err = validateSHUAllocation(req.body);
  if (err) return res.status(400).json({ error: err });

  const saved = saveSHUAllocation(req.body, req.user!.id);
  recordAuditLog(
    req.user!.id,
    'UPDATE_SHU_ALLOCATION',
    'shu_allocation_settings',
    'default',
    `Pengaturan alokasi SHU diubah menjadi PADes ${saved.pades}% / Cadangan ${saved.cadangan}% / Pengurus ${saved.pengurus}% / Pendidikan ${saved.pendidikan}% / Sosial ${saved.sosial}% oleh ${req.user!.fullName}`
  );
  res.json({
    message: 'Pengaturan alokasi SHU berhasil disimpan dan berlaku untuk LPJ serta CALK.',
    allocation: saved
  });
});

// 1. Balance Sheet (Laporan Posisi Keuangan / Neraca)
router.get('/balance-sheet', authMiddleware, (req: Request, res: Response) => {
  const year = parseYear(req, res);
  if (!year) return;
  const { startDate: start_date, endDate: end_date } = yearRange(year);
  const { unit_id } = req.query;
  let accounts;
  try {
    accounts = getAccountBalances(unit_id as string, start_date, end_date);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }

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

  const reportMeta = query.get<any>(`
    SELECT * FROM financial_reports 
    WHERE report_type = 'posisi_keuangan' 
    ORDER BY version_number DESC, snapshot_at DESC 
    LIMIT 1
  `);

  const org = query.get<any>('SELECT * FROM organizations LIMIT 1');

  res.json({
    organization: sanitizeOrgForRole(org, req.user?.role),
    meta: reportMeta || { status: 'draft', version_number: 1 },
    period: periodInfo(year),
    documentHash: documentHash({ type: 'posisi_keuangan', year, totalAset, totalKewajiban, totalEkuitas: totalEkuitasFinal, labaTahunBerjalan }),
    asetLancar: { items: withCalkNote(asetLancar), total: totalAsetLancar },
    asetTetap: { items: withCalkNote(asetTetap), total: totalAsetTetap },
    totalAset,
    kewajiban: { items: withCalkNote(kewajiban), total: totalKewajiban },
    ekuitas: { 
      items: withCalkNote(ekuitas), 
      labaTahunBerjalan,
      total: totalEkuitasFinal 
    },
    totalKewajibanEkuitas,
    isBalanced: Math.abs(totalAset - totalKewajibanEkuitas) < 0.01
  });
});

// 2. Profit & Loss (Laporan Laba Rugi Komprehensif)
router.get('/profit-loss', authMiddleware, (req: Request, res: Response) => {
  const year = parseYear(req, res);
  if (!year) return;
  const { startDate: start_date, endDate: end_date } = yearRange(year);
  const { unit_id } = req.query;
  let accounts;
  try {
    accounts = getAccountBalances(unit_id as string, start_date, end_date);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }

  const pendapatanPasar = accounts.filter(a => a.type === 'pendapatan' && (a.code.startsWith('4.1') || a.code.startsWith('4-1')));
  const pendapatanPangan = accounts.filter(a => a.type === 'pendapatan' && (a.code.startsWith('4.2') || a.code.startsWith('4-2')));
  const pendapatanLain = accounts.filter(a => a.type === 'pendapatan' && !a.code.startsWith('4.1') && !a.code.startsWith('4-1') && !a.code.startsWith('4.2') && !a.code.startsWith('4-2'));

  const bebanPasar = accounts.filter(a => a.type === 'beban' && (a.code.startsWith('5.1') || a.code.startsWith('5-1')));
  const bebanPangan = accounts.filter(a => a.type === 'beban' && (a.code.startsWith('5.2') || a.code.startsWith('5-2')));
  // Beban umum = SEMUA beban di luar 5.1/5.2 (catch-all). Sebelumnya hanya
  // 5.3/5.4/5.5 sehingga beban di luar prefix itu hilang dari laporan.
  const bebanUmum = accounts.filter(a => a.type === 'beban' && !a.code.startsWith('5.1') && !a.code.startsWith('5-1') && !a.code.startsWith('5.2') && !a.code.startsWith('5-2'));

  const totalPendapatanPasar = pendapatanPasar.reduce((acc, a) => acc + a.balance, 0);
  const totalPendapatanPangan = pendapatanPangan.reduce((acc, a) => acc + a.balance, 0);
  const totalPendapatanLain = pendapatanLain.reduce((acc, a) => acc + a.balance, 0);
  const grandTotalPendapatan = totalPendapatanPasar + totalPendapatanPangan + totalPendapatanLain;

  const totalBebanPasar = bebanPasar.reduce((acc, a) => acc + a.balance, 0);
  const totalBebanPangan = bebanPangan.reduce((acc, a) => acc + a.balance, 0);
  const totalBebanUmum = bebanUmum.reduce((acc, a) => acc + a.balance, 0);
  const grandTotalBeban = totalBebanPasar + totalBebanPangan + totalBebanUmum;

  const labaBersih = grandTotalPendapatan - grandTotalBeban;
  const org = query.get<any>('SELECT * FROM organizations LIMIT 1');
  const reportMeta = query.get<any>(`
    SELECT * FROM financial_reports 
    WHERE report_type = 'laba_rugi' 
    ORDER BY version_number DESC, snapshot_at DESC 
    LIMIT 1
  `);

  res.json({
    organization: sanitizeOrgForRole(org, req.user?.role),
    meta: reportMeta || { status: 'draft', version_number: 1 },
    period: periodInfo(year),
    documentHash: documentHash({ type: 'laba_rugi', year, grandTotalPendapatan, grandTotalBeban, labaBersih }),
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

// 3. Cash Flow (Laporan Arus Kas) — metode langsung dari jurnal kas.
router.get('/cash-flow', authMiddleware, (req: Request, res: Response) => {
  const year = parseYear(req, res);
  if (!year) return;
  const { startDate: start_date, endDate: end_date } = yearRange(year);
  let cf;
  try {
    cf = computeCashFlow(start_date, end_date);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
  const org = query.get<any>('SELECT * FROM organizations LIMIT 1');
  const reportMeta = query.get<any>(`
    SELECT * FROM financial_reports 
    WHERE report_type = 'arus_kas' 
    ORDER BY version_number DESC, snapshot_at DESC 
    LIMIT 1
  `);

  res.json({
    organization: sanitizeOrgForRole(org, req.user?.role),
    meta: reportMeta || { status: 'draft', version_number: 1 },
    period: periodInfo(year),
    documentHash: documentHash({ type: 'arus_kas', year, ...cf.operasi, ...cf.investasi, ...cf.pendanaan, saldoAwalKas: cf.saldoAwalKas, saldoAkhirKas: cf.saldoAkhirKas }),
    ...cf
  });
});

// 4. Unit Performance Comparison
router.get('/unit-performance', authMiddleware, (req: Request, res: Response) => {
  const { start_date, end_date } = req.query;
  if ((start_date && !isValidDateString(start_date)) || (end_date && !isValidDateString(end_date))) {
    return res.status(400).json({ error: 'Rentang tanggal tidak valid' });
  }
  const units = query.all<any>(`
    SELECT bu.*,
      (SELECT COUNT(*) FROM market_units WHERE business_unit_id = bu.id) as unitPlacesCount,
      (SELECT COUNT(*) FROM food_programs WHERE business_unit_id = bu.id) as programsCount
    FROM business_units bu
    WHERE bu.is_active = 1
  `);

  const accounts = getAccountBalances(undefined, start_date as string, end_date as string);

  const result = units.map(u => {
    let rev = 0;
    let exp = 0;

    if (u.unit_type === 'pasar') {
      rev = accounts.filter(a => a.code.startsWith('4.1') || a.code.startsWith('4-1')).reduce((acc, a) => acc + a.balance, 0);
      exp = accounts.filter(a => a.code.startsWith('5.1') || a.code.startsWith('5-1')).reduce((acc, a) => acc + a.balance, 0);
    } else if (u.unit_type === 'peternakan') {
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
const VALID_REPORT_STATUSES = ['draft', 'review', 'approved', 'finalized'];
router.post('/approve', authMiddleware, requireRole('admin', 'direktur', 'bendahara'), (req: Request, res: Response) => {
  const { report_type, status, notes, document_hash } = req.body;
  const user = req.user!;

  const finalStatus = status || 'approved';
  if (!VALID_REPORT_STATUSES.includes(finalStatus)) {
    return res.status(400).json({ error: `Status pengesahan tidak dikenal: ${status}. Pilihan: ${VALID_REPORT_STATUSES.join(', ')}` });
  }
  const type = report_type || 'posisi_keuangan';

  const existing = query.get<any>('SELECT * FROM financial_reports WHERE report_type = ? ORDER BY version_number DESC LIMIT 1', [type]);

  // Idempotensi: mengesahkan ulang data yang sama (hash sama) tidak membuat
  // versi baru. Versi baru hanya dibuat bila isi laporan berubah.
  if (
    finalStatus === 'approved' &&
    existing?.status === 'approved' &&
    document_hash &&
    (existing as any).document_hash &&
    (existing as any).document_hash === document_hash
  ) {
    return res.json({
      message: `Laporan sudah disahkan pada Versi ${existing.version_number} — tidak ada perubahan data sejak pengesahan terakhir`,
      version: existing.version_number,
      status: 'approved',
      alreadyApproved: true
    });
  }
  
  const org = query.get<any>('SELECT * FROM organizations LIMIT 1');
  const period = query.get<any>('SELECT * FROM accounting_periods WHERE is_closed = 0 LIMIT 1') || query.get<any>('SELECT * FROM accounting_periods LIMIT 1');

  const nextVer = existing ? (existing.version_number || 1) + 1 : 1;
  const id = uuidv4();
  const orgId = existing?.organization_id || org?.id || '';
  const periodId = existing?.period_id || period?.id || '';

  query.run(`
    INSERT INTO financial_reports (id, organization_id, period_id, report_type, version_number, status, signed_by_director, signed_by_treasurer, signed_at, notes, document_hash)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, date('now'), ?, ?)
  `, [
    id, 
    orgId, 
    periodId, 
    type, 
    nextVer, 
    finalStatus, 
    // Penandatangan adalah pemegang jabatan menurut record organisasi —
    // BUKAN nama akun pengguna yang mengklik Sahkan. Akun pengguna (mis.
    // bendahara "Siti Nurhaliza") bisa berbeda dari pemegang jabatan di
    // record organisasi (bendahara "Dwi Zuliyanto"); memakai nama akun
    // membuat Neraca yang sudah disahkan menampilkan bendahara berbeda
    // dengan Laba Rugi/CALK yang masih draf. Siapa yang mengesahkan tetap
    // tercatat di audit log.
    existing?.signed_by_director || org?.director_name || org?.leader_name || '',
    existing?.signed_by_treasurer || org?.treasurer_name || '',
    notes || 'Pengesahan laporan periode berjalan',
    document_hash || null
  ]);

  recordAuditLog(user.id, 'APPROVE_REPORT', 'financial_reports', id, `Pengesahan laporan ${type} versi ${nextVer} status '${finalStatus}' oleh ${user.fullName}`);

  res.json({
    message: `Laporan berhasil disahkan dengan Versi ${nextVer}`,
    version: nextVer,
    status: finalStatus
  });
});

// Helper to get or seed LPJ narrative sections
function getOrSeedLpjSections() {
  const org = query.get<any>('SELECT * FROM organizations LIMIT 1');
  const orgName = org?.name || 'BUMDesa';
  const village = org?.village_name || '';
  const legalNo = org?.legal_identity_number || 'AHU-00142.AH.02.01.TAHUN 2021';

  const stored = query.all<any>('SELECT * FROM lpj_sections ORDER BY order_index ASC');
  if (stored.length > 0) {
    // Perbaiki narasi tersimpan yang masih memakai nama organisasi contoh
    // dari seed lama ("Maju Bersama Sejahtera" / "Sukamaju") — sekali jalan,
    // lalu tersimpan benar di database.
    for (const s of stored) {
      const content = String(s.content || '');
      let fixed = content
        .replaceAll('Maju Bersama Sejahtera', orgName)
        .replaceAll('Desa Sukamaju', village ? `Desa ${village}` : 'Desa')
        .replaceAll('Sukamaju', village || 'Desa');
      // Narasi analisa kinerja tersimpan masih berisi angka contoh seed lama
      // (okupansi 81%, pemulihan piutang 91,2%, panen 3 hektar) yang kini
      // bertentangan dengan tabel kinerja Bab V dari data nyata. Bila narasi
      // masih mengandung penanda contoh itu, ganti dengan narasi netral yang
      // merujuk ke tabel — sekali jalan, lalu tersimpan benar di database.
      // Narasi yang sudah diedit pengguna (tanpa penanda contoh) tidak diubah.
      if (s.section_key === 'analisa_kinerja' && /81%|91,2%|3 hektar/i.test(content)) {
        fixed = `Secara keseluruhan, kinerja operasional BUMDesa menunjukkan tren pertumbuhan yang sehat dan terukur. Rincian kinerja per unit — tingkat okupansi tempat usaha pasar, penerimaan sewa dan retribusi, serta hasil penjualan ternak dan panen — tersaji pada Bab V berdasarkan data operasional yang tercatat pada sistem. Narasi ini sengaja tidak mengutip angka ringkasan agar selalu konsisten dengan tabel kinerja di bawahnya.`;
      }
      if (fixed !== content) {
        query.run(`UPDATE lpj_sections SET content = ?, updated_at = datetime('now') WHERE id = ?`, [fixed, s.id]);
      }
    }
    const updated = query.all<any>('SELECT * FROM lpj_sections ORDER BY order_index ASC');
    const map: Record<string, any> = {};
    updated.forEach(s => {
      map[s.section_key] = s;
    });
    return { list: updated, map };
  }

  const defaultSections = [
    {
      key: 'pendahuluan',
      title: 'Pendahuluan & Dasar Hukum',
      order: 1,
      content: `Laporan Pertanggungjawaban (LPJ) ini disusun sebagai bentuk transparansi, akuntabilitas publik, dan pertanggungjawaban hukum Direksi serta Pengelola Operasional BUMDesa '${orgName}' kepada masyarakat Desa ${village} melalui forum Musyawarah Desa (Musdes). Landasan hukum penyusunan mengacu pada Undang-Undang No. 6 Tahun 2014 tentang Desa, Peraturan Pemerintah No. 11 Tahun 2021 tentang Badan Usaha Milik Desa, Peraturan Menteri Desa PDTT No. 3 Tahun 2021 tentang Pendaftaran, Pendataan dan Pemeringkatan BUMDesa, serta Peraturan Desa ${village} No. 04 Tahun 2021 tentang Pendirian dan Pengelolaan BUMDesa.`
    },
    {
      key: 'profil_singkat',
      title: 'Profil Singkat BUMDesa & Kepengurusan',
      order: 2,
      content: `BUMDesa '${orgName}' Desa ${village} berbadan hukum resmi Kementerian Hukum dan HAM RI Nomor ${legalNo}. Visi: Mewujudkan kemandirian ekonomi desa yang berkeadilan, berdaya saing, dan berkesinambungan. Misi: (1) Mengoptimalkan pemanfaatan aset produktif milik desa; (2) Memperluas kesempatan berusaha dan lapangan kerja bagi warga desa; (3) Memberikan kontribusi nyata terhadap Pendapatan Asli Desa (PADes); (4) Menyelenggarakan tata kelola usaha yang transparan, akuntabel, dan berbasis digital.`
    },
    {
      key: 'laporan_management',
      title: 'Laporan Manajemen & Kebijakan Direksi',
      order: 4,
      content: `Sepanjang periode berjalan, manajemen pelaksana operasional BUMDesa memfokuskan strategi pada tiga pilar utama: (1) Penertiban administrasi perikatan sewa dan pemutakhiran data unit kios, los, dan lapak Pasar Desa ${village}; (2) Perluasan program ketahanan pangan desa melalui pola kemitraan penggemukan kambing, budidaya bioflok lele, dan pertanian organik; (3) Peningkatan disiplin pembukuan berpasangan berbasis standar akuntansi keuangan. Seluruh kebijakan manajerial senantiasa dikonsultasikan bersama Penasihat (Kepala Desa) dan Badan Pengawas BUMDesa.`
    },
    {
      key: 'analisa_kinerja',
      title: 'Analisa Kinerja Usaha & Operasional',
      order: 5,
      content: `Secara keseluruhan, kinerja operasional BUMDesa menunjukkan tren pertumbuhan yang sehat dan terukur. Rincian kinerja per unit — tingkat okupansi tempat usaha pasar, penerimaan sewa dan retribusi, serta hasil penjualan ternak dan panen — tersaji pada Bab V berdasarkan data operasional yang tercatat pada sistem. Narasi ini sengaja tidak mengutip angka ringkasan agar selalu konsisten dengan tabel kinerja di bawahnya.`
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
    const existingRow = query.get<any>('SELECT id FROM lpj_sections WHERE section_key = ?', [s.key]);
    if (!existingRow) {
      query.run(`
        INSERT INTO lpj_sections (id, section_key, title, content, order_index)
        VALUES (?, ?, ?, ?, ?)
      `, [uuidv4(), s.key, s.title, s.content, s.order]);
    }
  }

  const updated = query.all<any>('SELECT * FROM lpj_sections ORDER BY order_index ASC');
  const map: Record<string, any> = {};
  updated.forEach(s => {
    map[s.section_key] = s;
  });
  return { list: updated, map };
}

// 6. Accountability Report (Laporan Pertanggungjawaban Tahunan & Semesteran)
router.get('/accountability', authMiddleware, (req: Request, res: Response) => {
  const periodType = (req.query.period_type as string) || 'tahunan'; // 'tahunan' | 'semesteran'
  const year = ((req.query.year as string) || defaultReportYear()).trim();
  const semester = ((req.query.semester as string) || '1') as '1' | '2'; // '1' | '2'

  if (!/^\d{4}$/.test(year) || !['tahunan', 'semesteran'].includes(periodType) || !['1', '2'].includes(semester)) {
    return res.status(400).json({ error: 'Parameter periode LPJ tidak valid' });
  }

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
    } else {
      periodTitle = `Laporan Pertanggungjawaban (LPJ) Semester II Tahun ${year}`;
      periodRangeText = `1 Juli s.d. 31 Desember ${year}`;
      reportDocNumber = `006/LPJ-SM2/${year}/BUMDES-SKM`;
      signDateText = `31 Desember ${year}`;
      attachmentNotice = 'Dokumen Evaluasi Kinerja Semester II BUMDesa';
    }
  } else {
    periodTitle = `Laporan Pertanggungjawaban (LPJ) Tahunan - Tahun Buku ${year}`;
    periodRangeText = `1 Januari s.d. 31 Desember ${year}`;
    reportDocNumber = `008/LPJ-THN/${year}/BUMDES-SKM`;
    signDateText = `31 Desember ${year}`;
    attachmentNotice = 'Berkas Dokumen Pokok Musyawarah Desa (Musdes LPJ Tahunan)';
  }

  // v1.4: angka keuangan MENGIKUTI filter periode (posisi s.d. akhir periode,
  // arus dalam rentang periode). Sebelumnya selalu all-time.
  const { startDate, endDate } = periodType === 'semesteran'
    ? semesterRange(year, semester)
    : yearRange(year);

  const org = query.get<any>('SELECT * FROM organizations LIMIT 1');
  let accounts;
  let openingAccounts;
  let ytdAccounts;
  let cashFlow;
  try {
    accounts = getAccountBalances(undefined, startDate, endDate);
    openingAccounts = getAccountBalances(undefined, undefined, prevDay(startDate));
    // v1.4.5: saldo arus 1 Jan s.d. endDate untuk laba kumulatif (lihat di bawah).
    ytdAccounts = getAccountBalances(undefined, `${year}-01-01`, endDate);
    cashFlow = computeCashFlow(startDate, endDate);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }

  // Financial calculations
  const pendapatanPasar = accounts.filter(a => a.type === 'pendapatan' && (a.code.startsWith('4.1') || a.code.startsWith('4-1'))).reduce((acc, a) => acc + a.balance, 0);
  const pendapatanPangan = accounts.filter(a => a.type === 'pendapatan' && (a.code.startsWith('4.2') || a.code.startsWith('4-2'))).reduce((acc, a) => acc + a.balance, 0);
  const pendapatanLain = accounts.filter(a => a.type === 'pendapatan' && !a.code.startsWith('4.1') && !a.code.startsWith('4-1') && !a.code.startsWith('4.2') && !a.code.startsWith('4-2')).reduce((acc, a) => acc + a.balance, 0);
  const totalPendapatan = pendapatanPasar + pendapatanPangan + pendapatanLain;

  const bebanPasar = accounts.filter(a => a.type === 'beban' && (a.code.startsWith('5.1') || a.code.startsWith('5-1'))).reduce((acc, a) => acc + a.balance, 0);
  const bebanPangan = accounts.filter(a => a.type === 'beban' && (a.code.startsWith('5.2') || a.code.startsWith('5-2'))).reduce((acc, a) => acc + a.balance, 0);
  const bebanUmum = accounts.filter(a => a.type === 'beban' && !a.code.startsWith('5.1') && !a.code.startsWith('5-1') && !a.code.startsWith('5.2') && !a.code.startsWith('5-2')).reduce((acc, a) => acc + a.balance, 0);
  const totalBeban = bebanPasar + bebanPangan + bebanUmum;

  const labaBersih = totalPendapatan - totalBeban;

  // Balance sheet metrics (posisi s.d. akhir periode)
  const asetLancarItems = accounts.filter(a => a.type === 'aset' && (a.code.startsWith('1.1') || a.code.startsWith('1-1')));
  const asetTetapItems = accounts.filter(a => a.type === 'aset' && (a.code.startsWith('1.2') || a.code.startsWith('1.3') || a.code.startsWith('1-2') || (!a.code.startsWith('1.1') && !a.code.startsWith('1-1'))));
  const kewajibanItems = accounts.filter(a => a.type === 'kewajiban');
  const ekuitasItems = accounts.filter(a => a.type === 'ekuitas');
  const asetLancar = asetLancarItems.reduce((acc, a) => acc + a.balance, 0);
  const asetTetap = asetTetapItems.reduce((acc, a) => acc + a.balance, 0);
  const totalAset = asetLancar + asetTetap;

  const kewajiban = kewajibanItems.reduce((acc, a) => acc + a.balance, 0);
  const ekuitasModal = ekuitasItems.reduce((acc, a) => acc + a.balance, 0);
  // v1.4.5: total ekuitas posisi keuangan memakai LABA KUMULATIF 1 Jan
  // s.d. endDate, bukan laba periode. Laba Semester I (Rp1.717.000) sudah
  // menjadi bagian ekuitas s.d. 31 Des; memakai laba periode saja membuat
  // LPJ Semester II selisih Rp1.717.000. Semester I dan Tahunan tidak
  // berubah karena di sana laba kumulatif = laba periode. labaBersih
  // (periode), Bab VII-IX, dan perubahanEkuitas tetap memakai laba periode.
  const labaKumulatif =
    ytdAccounts.filter((a: any) => a.type === 'pendapatan').reduce((s: number, a: any) => s + a.balance, 0) -
    ytdAccounts.filter((a: any) => a.type === 'beban').reduce((s: number, a: any) => s + a.balance, 0);
  const totalEkuitas = ekuitasModal + labaKumulatif;

  // Arus kas metode langsung (sama dengan halaman Arus Kas) — tidak ada lagi
  // angka hardcoded 0 untuk investasi/pendanaan atau fallback saldo awal.
  const arusKas = cashFlow;

  // Alokasi Sisa Hasil Usaha — SATU aturan dengan CALK (lihat shuAllocation.ts).
  // Alokasi ini adalah USULAN sesuai AD/ART dan BELUM dibukukan sebagai jurnal,
  // sehingga tidak dikurangkan dari saldo ekuitas di Bab IX.
  const profitAllocation = allocateSHU(labaBersih);

  // v1.4.2: override isi LPJ per periode (Bab III, V, XII, XIII) — menggantikan
  // TAMPILAN untuk periode ini saja; jurnal & data operasional tidak berubah.
  const lpjOverrides = getLpjOverrides({ periodType, year, semester });
  const overriddenFields = Object.keys(lpjOverrides);

  // Laporan Perubahan Ekuitas — dihitung dari jurnal, sehingga baris-barisnya
  // menjumlah ke saldo akhir (sebelumnya modal awal hardcoded Rp 500 juta).
  const sumBy = (rows: any[], pred: (a: any) => boolean) => rows.filter(pred).reduce((s, a) => s + a.balance, 0);
  const isModal = (a: any) => a.code.startsWith('3.1.01');
  const isCadangan = (a: any) => a.code.startsWith('3.1.02');
  const isLabaDitahan = (a: any) => a.code.startsWith('3.1.03');
  const saldoAwalModal = sumBy(openingAccounts, (a) => a.type === 'ekuitas' && (isModal(a) || isCadangan(a)));
  const saldoAwalLaba = sumBy(openingAccounts, (a) => a.type === 'ekuitas' && isLabaDitahan(a));
  const penyertaanModalBaru = sumBy(accounts, (a) => a.type === 'ekuitas' && isModal(a)) - sumBy(openingAccounts, (a) => a.type === 'ekuitas' && isModal(a));
  const cadanganDanLabaDitahan = sumBy(accounts, (a) => a.type === 'ekuitas' && isCadangan(a)) - sumBy(openingAccounts, (a) => a.type === 'ekuitas' && isCadangan(a));
  const saldoAkhirModal = saldoAwalModal + penyertaanModalBaru + cadanganDanLabaDitahan;
  const saldoAkhirLaba = saldoAwalLaba + labaBersih;
  const perubahanEkuitas = {
    modalAwal: saldoAwalModal,
    saldoAwalModal,
    saldoAwalLaba,
    penyertaanModalBaru,
    cadanganDanLabaDitahan,
    labaPeriodeBerjalan: labaBersih,
    alokasiPades: profitAllocation.pades,
    alokasiCadanganModal: profitAllocation.cadanganModal,
    saldoAkhirModal,
    saldoAkhirLaba,
    saldoAkhirEkuitas: saldoAkhirModal + saldoAkhirLaba,
    alokasiUsulan: profitAllocation
  };

  // Kinerja Pasar — angka APA ADANYA dari database, tanpa fallback contoh.
  // Bila datanya 0, tampil 0 (bukan 185/30/5/65).
  const marketTotalUnits = query.get<any>('SELECT COUNT(*) as total FROM market_units')?.total || 0;
  const marketUnitsByType = {
    kios: query.get<any>("SELECT COUNT(*) as c FROM market_units WHERE unit_type = 'kios'")?.c || 0,
    los: query.get<any>("SELECT COUNT(*) as c FROM market_units WHERE unit_type = 'los'")?.c || 0,
    lapak: query.get<any>("SELECT COUNT(*) as c FROM market_units WHERE unit_type = 'lapak'")?.c || 0
  };
  const marketOccupancy = {
    terisi: query.get<any>("SELECT COUNT(*) as c FROM market_units WHERE status = 'terisi'")?.c || 0,
    kosong: query.get<any>("SELECT COUNT(*) as c FROM market_units WHERE status = 'kosong'")?.c || 0,
    renovasi: query.get<any>("SELECT COUNT(*) as c FROM market_units WHERE status = 'renovasi'")?.c || 0
  };
  const activeMerchants = query.get<any>("SELECT COUNT(*) as c FROM merchants WHERE status = 'aktif'")?.c || 0;

  const marketBillingStats = query.get<any>(`
    SELECT 
      COALESCE(SUM(amount_due), 0) as totalBilled,
      COALESCE(SUM(amount_paid), 0) as totalPaid,
      COALESCE(SUM(amount_due - amount_paid), 0) as totalArrears
    FROM market_charges
  `) || { totalBilled: 0, totalPaid: 0, totalArrears: 0 };

  // Kinerja Ketahanan Pangan — null/array kosong bila belum ada data.
  const livestock = query.get<any>('SELECT * FROM livestock_batches LIMIT 1') || null;
  const fishBatches = query.all<any>('SELECT * FROM fish_batches') || [];
  const crops = query.all<any>('SELECT * FROM crop_cycles') || [];
  const salesStats = query.get<any>('SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as totalSales FROM production_sales') || { count: 0, totalSales: 0 };

  // --- Tampilan LPJ setelah override (v1.4.2) ---
  // Bab III: kartu Ikhtisar Keuangan. HANYA tampilan Bab III yang memakai
  // angka ini; Bab VII/VIII/IX tetap memakai angka jurnal di atas.
  const highlights = {
    totalAset: ovNum(lpjOverrides, 'highlights.totalAset', totalAset),
    asetLancar: ovNum(lpjOverrides, 'highlights.asetLancar', asetLancar),
    totalPendapatan: ovNum(lpjOverrides, 'highlights.totalPendapatan', totalPendapatan),
    labaBersih: ovNum(lpjOverrides, 'highlights.labaBersih', labaBersih),
    pades: ovNum(lpjOverrides, 'highlights.pades', profitAllocation.pades),
    padesPercent: profitAllocation.padesPercent
  };

  // Bab V: kartu pasar & pangan (angka tampil; laju okupansi dihitung ulang).
  const marketDisplay = {
    totalUnits: ovNum(lpjOverrides, 'market.totalUnits', marketTotalUnits),
    byType: {
      kios: ovNum(lpjOverrides, 'market.kios', marketUnitsByType.kios),
      los: ovNum(lpjOverrides, 'market.los', marketUnitsByType.los),
      lapak: ovNum(lpjOverrides, 'market.lapak', marketUnitsByType.lapak)
    },
    occupancy: {
      terisi: ovNum(lpjOverrides, 'market.terisi', marketOccupancy.terisi),
      kosong: ovNum(lpjOverrides, 'market.kosong', marketOccupancy.kosong),
      renovasi: ovNum(lpjOverrides, 'market.renovasi', marketOccupancy.renovasi)
    },
    activeMerchants: ovNum(lpjOverrides, 'market.pedagang', activeMerchants),
    retribusi: ovNum(lpjOverrides, 'market.retribusi', Number(marketBillingStats.totalPaid) || 0)
  };
  const marketOccupancyRate = marketDisplay.totalUnits > 0
    ? Math.round((marketDisplay.occupancy.terisi / marketDisplay.totalUnits) * 100)
    : 0;
  const foodSummary = {
    kambing: ovNum(lpjOverrides, 'food.kambing', livestock?.current_count ?? 0),
    kambingLahir: ovNum(lpjOverrides, 'food.kambingLahir', livestock?.birth_count ?? 0),
    kolam: ovNum(lpjOverrides, 'food.kolam', fishBatches.length),
    siklusTanam: ovNum(lpjOverrides, 'food.siklusTanam', crops.length),
    penjualanPanen: ovNum(lpjOverrides, 'food.penjualanPanen', Number(salesStats.totalSales) || 0),
    surplusPangan: ovNum(lpjOverrides, 'food.surplus', pendapatanPangan - bebanPangan),
    komoditasAktif:
      (ovNum(lpjOverrides, 'food.kambing', livestock?.current_count ?? 0) > 0 ? 1 : 0) +
      (ovNum(lpjOverrides, 'food.kolam', fishBatches.length) > 0 ? 1 : 0) +
      (ovNum(lpjOverrides, 'food.siklusTanam', crops.length) > 0 ? 1 : 0)
  };

  // Bab XII & XIII: kartu rencana dan tabel risiko (teks bawaan atau override).
  const rencanaDefaults = defaultRencanaCards(marketDisplay.totalUnits);
  const rencanaCards = [0, 1, 2].map((i) => ({
    title: ovText(lpjOverrides, `rencana.card${i + 1}Title`, rencanaDefaults[i].title),
    text: ovText(lpjOverrides, `rencana.card${i + 1}Text`, rencanaDefaults[i].text)
  }));
  const risikoDefaults = defaultRisikoRows(org?.village_name || '');
  const risikoRows = Array.isArray(lpjOverrides['risiko.rows'])
    ? (lpjOverrides['risiko.rows'] as any[]).map((r) => ({
        kategori: String(r.kategori || ''),
        dampak: String(r.dampak || ''),
        mitigasi: String(r.mitigasi || '')
      }))
    : risikoDefaults;

  // Integrated CALK (Catatan atas Laporan Keuangan) from live journal balances
  const liveCalk = getLiveCalkData(year);
  const fullCalkNotes = liveCalk.notes;

  // Editable Sections of LPJ
  const lpjSectionsData = getOrSeedLpjSections();

  // Approval status for this LPJ
  const reportTypeKey = periodType === 'semesteran' ? `lpj_semester_${semester}` : 'lpj_tahunan';
  const reportMeta = query.get<any>(
    'SELECT * FROM financial_reports WHERE report_type = ? ORDER BY version_number DESC LIMIT 1',
    [reportTypeKey]
  ) || {
    status: 'draft',
    version_number: 1,
    signed_by_director: org?.director_name || org?.leader_name || '',
    signed_by_treasurer: org?.treasurer_name || ''
  };

  // v1.4.5: NIK/HP pejabat hanya untuk admin/direktur/bendahara. Peran lain
  // menerima NIK tersensor (4 digit awal + akhir terlihat) dan HP disembunyikan.
  const canSeeOfficialsPII = ['admin', 'direktur', 'bendahara'].includes(req.user?.role || '');
  const maskNik = (nik: string) => {
    if (canSeeOfficialsPII) return nik;
    if (!nik || nik.length <= 8) return '****';
    return `${nik.slice(0, 4)}${'*'.repeat(nik.length - 8)}${nik.slice(-4)}`;
  };
  const maskPhone = (phone: string) => (canSeeOfficialsPII ? phone : '');

  res.json({
    organization: sanitizeOrgForRole(org, req.user?.role),
    meta: reportMeta,
    documentHash: documentHash({ type: reportTypeKey, year, semester, totalPendapatan, totalBeban, labaBersih, totalAset, totalEkuitas, lpjOverrides }),
    period: {
      type: periodType,
      year,
      semester,
      title: periodTitle,
      rangeText: periodRangeText,
      docNumber: reportDocNumber,
      signDateText,
      attachmentNotice,
      startDate,
      endDate
    },
    sections: lpjSectionsData.map,
    highlights,
    rencana: { cards: rencanaCards },
    risiko: { rows: risikoRows },
    overrides: lpjOverrides,
    overriddenFields,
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
        labaKumulatif,
        totalEkuitas
      },
      posisiKeuanganDetail: {
        asetLancar: { items: asetLancarItems, total: asetLancar },
        asetTetap: { items: asetTetapItems, total: asetTetap },
        kewajiban: { items: kewajibanItems, total: kewajiban },
        ekuitas: { items: ekuitasItems, total: ekuitasModal }
      },
      perubahanEkuitas,
      arusKas: {
        operasi: arusKas.operasi,
        investasi: arusKas.investasi,
        pendanaan: arusKas.pendanaan,
        arusKasOperasi: arusKas.operasi.netKasOperasi,
        saldoAwalKas: arusKas.saldoAwalKas,
        kenaikanKas: arusKas.kenaikanKas,
        saldoAkhirKas: arusKas.saldoAkhirKas,
        reconciled: arusKas.reconciled
      },
      profitAllocation
    },
    calk: {
      notes: fullCalkNotes
    },
    operational: {
      market: {
        totalUnits: marketDisplay.totalUnits,
        byType: marketDisplay.byType,
        occupancy: marketDisplay.occupancy,
        occupancyRate: marketOccupancyRate,
        activeMerchants: marketDisplay.activeMerchants,
        billing: { ...marketBillingStats, totalPaid: marketDisplay.retribusi }
      },
      food: {
        livestock,
        fishBatches,
        crops,
        sales: salesStats,
        summary: foodSummary
      }
    },
    officials: {
      director: { 
        name: org?.director_name || org?.leader_name || '',
        title: org?.director_title || 'Direktur BUMDesa',
        sk: org?.director_sk || '',
        nik: maskNik(org?.director_nik || ''),
        phone: maskPhone(org?.director_phone || '')
      },
      treasurer: { 
        name: org?.treasurer_name || '',
        title: org?.treasurer_title || 'Bendahara / Akuntan BUMDesa',
        reg: org?.treasurer_reg_no || '',
        nik: maskNik(org?.treasurer_nik || ''),
        phone: maskPhone(org?.treasurer_phone || '')
      },
      secretary: { 
        name: org?.secretary_name || '',
        title: org?.secretary_title || 'Sekretaris BUMDesa',
        nik: maskNik(org?.secretary_nik || ''),
        phone: maskPhone(org?.secretary_phone || '')
      },
      supervisor: { 
        name: org?.supervisor_name || '',
        title: org?.supervisor_title || 'Ketua Badan Pengawas' 
      },
      advisor: { 
        name: org?.advisor_name || '',
        title: org?.advisor_title || `Penasihat BUMDesa / Kepala Desa ${org?.village_name || ''}` 
      }
    }
  });
});

// 7. Get LPJ Sections (for Editor)
router.get('/lpj/sections', authMiddleware, (req: Request, res: Response) => {
  const sections = getOrSeedLpjSections();
  res.json({ sections: sections.list, map: sections.map });
});

// 8. Update LPJ Section (Individual)
router.put('/lpj/sections/:key', authMiddleware, requireRole('admin', 'direktur', 'bendahara'), (req: Request, res: Response) => {
  const { key } = req.params;
  const { title, content } = req.body;
  const user = req.user!;

  if (!content) {
    return res.status(400).json({ error: 'Uraian konten bagian LPJ tidak boleh kosong' });
  }

  const existing = query.get<any>('SELECT * FROM lpj_sections WHERE section_key = ?', [key]);
  if (existing) {
    query.run(`
      UPDATE lpj_sections
      SET title = COALESCE(?, title),
          content = ?,
          updated_at = datetime('now'),
          updated_by = ?
      WHERE section_key = ?
    `, [title || existing.title, content, user.fullName, key]);
  } else {
    query.run(`
      INSERT INTO lpj_sections (id, section_key, title, content, updated_by)
      VALUES (?, ?, ?, ?, ?)
    `, [uuidv4(), key, title || key, content, user.fullName]);
  }

  recordAuditLog(user.id, 'UPDATE_LPJ_SECTION', 'lpj_sections', key, `Memperbarui naskah LPJ: Bagian ${title || key}`);

  res.json({ message: 'Konten naskah LPJ berhasil diperbarui' });
});

// 9. Bulk Update LPJ Sections
router.put('/lpj/sections', authMiddleware, requireRole('admin', 'direktur', 'bendahara'), (req: Request, res: Response) => {
  const { sections } = req.body; // array of { section_key, title, content }
  const user = req.user!;

  if (!Array.isArray(sections)) {
    return res.status(400).json({ error: 'Format data sections harus array' });
  }

  for (const s of sections) {
    if (s.section_key && s.content) {
      const existing = query.get<any>('SELECT * FROM lpj_sections WHERE section_key = ?', [s.section_key]);
      if (existing) {
        query.run(`
          UPDATE lpj_sections
          SET title = COALESCE(?, title),
              content = ?,
              updated_at = datetime('now'),
              updated_by = ?
          WHERE section_key = ?
        `, [s.title || existing.title, s.content, user.fullName, s.section_key]);
      } else {
        query.run(`
          INSERT INTO lpj_sections (id, section_key, title, content, updated_by)
          VALUES (?, ?, ?, ?, ?)
        `, [uuidv4(), s.section_key, s.title || s.section_key, s.content, user.fullName]);
      }
    }
  }

  recordAuditLog(user.id, 'BULK_UPDATE_LPJ_SECTIONS', 'lpj_sections', 'bulk', `Pembaruan menyeluruh naskah narasi dokumen LPJ`);

  res.json({ message: 'Seluruh bagian naskah LPJ berhasil diperbarui' });
});

// 10. Simpan override isi LPJ per periode (v1.4.2) — Bab III, V, XII, XIII.
//     Nilai null / string kosong = hapus override (kembali ke data sistem).
router.put('/lpj/overrides', authMiddleware, requireRole('admin', 'direktur', 'bendahara'), (req: Request, res: Response) => {
  const { period_type, year, semester, overrides } = req.body;
  const user = req.user!;

  if (!['tahunan', 'semesteran'].includes(period_type) || !/^\d{4}$/.test(String(year || '')) || !['1', '2'].includes(String(semester || '1'))) {
    return res.status(400).json({ error: 'Parameter periode LPJ tidak valid' });
  }
  const err = validateLpjOverrides(overrides);
  if (err) return res.status(400).json({ error: err });

  const period = { periodType: period_type, year: String(year), semester: String(semester || '1') };
  const saved = saveLpjOverrides(period, overrides || {}, user.fullName);
  const changedKeys = Object.keys(overrides || {});
  recordAuditLog(
    user.id,
    'UPDATE_LPJ_OVERRIDES',
    'lpj_content_overrides',
    `${period_type}/${year}/S${period.semester}`,
    `Ubah isi LPJ ${period_type} ${year} (semester ${period.semester}) oleh ${user.fullName}: ${changedKeys.join(', ') || 'tidak ada perubahan'}`
  );
  res.json({ message: 'Isi LPJ berhasil disimpan.', overrides: saved, overriddenFields: Object.keys(saved) });
});

// 11. Update CALK Note directly from LPJ
router.put('/lpj/calk/:id', authMiddleware, requireRole('admin', 'direktur', 'bendahara'), (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, narrative } = req.body;
  const user = req.user!;

  const existing = query.get<any>('SELECT * FROM calk_notes WHERE id = ?', [id]);
  if (!existing) {
    return res.status(404).json({ error: 'Catatan CALK tidak ditemukan' });
  }

  query.run(`
    UPDATE calk_notes
    SET title = COALESCE(?, title), narrative = ?
    WHERE id = ?
  `, [title || existing.title, narrative, id]);

  recordAuditLog(user.id, 'UPDATE_CALK_NOTE_LPJ', 'calk_notes', id, `Pembaruan Catatan CALK dari LPJ: ${existing.note_code}`);

  res.json({ message: 'Catatan CALK berhasil diperbarui' });
});

export default router;
