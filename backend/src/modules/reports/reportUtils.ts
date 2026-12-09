// Util bersama untuk modul laporan (v1.4).
// - getAccountBalances: saldo akun dengan filter tanggal/unit, SEMUA nilai
//   tanggal/unit diikat sebagai parameter (tidak ada interpolasi string ke SQL).
// - computeCashFlow: arus kas METODE LANGSUNG dari baris jurnal kas — setiap
//   pergerakan kas diklasifikasikan tepat satu kali berdasarkan lawan jurnal
//   terbesarnya, sehingga ketiga seksi SELALU berjumlah sama dengan kenaikan kas.
// - documentHash: sidik jari stabil isi laporan (dipakai lencana integritas
//   dan idempotensi pengesahan), bukan angka jam.
import { createHash } from 'node:crypto';
import { query } from '../../db/database';

export function documentHash(payload: unknown): string {
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 16);
}

/**
 * Hapus kolom logo base64 dari objek organisasi sebelum dikirim sebagai
 * `organization` pada respons laporan (v1.4.5). Logo BUMDesa saja ~1,7 MB
 * base64 sehingga setiap respons laporan ikut membengkak; logo tetap
 * tersedia lewat endpoint organisasi (org.routes.ts) yang memang
 * membutuhkannya. Mengembalikan salinan tanpa logo_* — objek asli tidak
 * diubah — dan null tetap null.
 */
export function stripOrgLogos<T extends Record<string, any> | null | undefined>(org: T): T {
  if (!org) return org;
  const { logo_bumdes_url: _logoBumdes, logo_desa_url: _logoDesa, ...rest } = org as Record<string, any>;
  return rest as T;
}

const FULL_OFFICER_DATA_ROLES = ['admin', 'direktur', 'bendahara'];

function maskNikShared(nik: string | null | undefined): string | null {
  if (!nik) return nik ?? null;
  const s = String(nik);
  if (s.length >= 10) return s.slice(0, 6) + '********' + s.slice(-4);
  if (s.length > 4) return '*'.repeat(s.length - 4) + s.slice(-4);
  return '****';
}

/**
 * Versi lengkap untuk respons laporan (v1.4.5, perbaikan susulan audit):
 * strip logo + sensor NIK/HP pejabat untuk peran selain
 * admin/direktur/bendahara. Sebelumnya hanya logo yang di-strip di
 * laporan, sehingga NIK/HP lengkap masih bocor lewat objek `organization`
 * di Neraca/Laba Rugi/Arus Kas/CALK/Buku Besar/Neraca Saldo, padahal
 * endpoint organisasi dan pejabat LPJ sudah disensor.
 */
export function sanitizeOrgForRole<T extends Record<string, any> | null | undefined>(org: T, role?: string): T {
  const stripped = stripOrgLogos(org);
  if (!stripped) return stripped;
  if (FULL_OFFICER_DATA_ROLES.includes(role || '')) return stripped;
  const o = stripped as Record<string, any>;
  return {
    ...o,
    director_nik: maskNikShared(o.director_nik),
    secretary_nik: maskNikShared(o.secretary_nik),
    treasurer_nik: maskNikShared(o.treasurer_nik),
    director_phone: '',
    secretary_phone: '',
    treasurer_phone: '',
  } as unknown as T;
}

export function isValidDateString(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export function indonesianLongDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(
      new Date(isoDate + 'T00:00:00Z')
    );
  } catch {
    return isoDate;
  }
}

export function yearRange(year: string): { startDate: string; endDate: string } {
  return { startDate: `${year}-01-01`, endDate: `${year}-12-31` };
}

export function semesterRange(year: string, semester: '1' | '2'): { startDate: string; endDate: string } {
  return semester === '1'
    ? { startDate: `${year}-01-01`, endDate: `${year}-06-30` }
    : { startDate: `${year}-07-01`, endDate: `${year}-12-31` };
}

/** Tanggal sehari sebelum tanggal ISO yang diberikan (YYYY-MM-DD). */
export function prevDay(isoDate: string): string {
  const d = new Date(isoDate + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Tahun-tahun yang tersedia dari jurnal (untuk pilihan filter), terbaru dulu. */
export function availableYears(): string[] {
  const rows = query.all<any>(`
    SELECT DISTINCT strftime('%Y', journal_date) AS y
    FROM journal_entries
    WHERE status IN ('posted', 'reversed')
    ORDER BY y DESC
  `);
  const years = rows.map((r) => String(r.y));
  const openPeriod = query.get<any>('SELECT * FROM accounting_periods WHERE is_closed = 0 LIMIT 1');
  if (openPeriod?.start_date) {
    const y = String(openPeriod.start_date).slice(0, 4);
    if (!years.includes(y)) years.unshift(y);
  }
  if (years.length === 0) years.push(String(new Date().getFullYear()));
  return years;
}

export function defaultReportYear(): string {
  const openPeriod = query.get<any>('SELECT * FROM accounting_periods WHERE is_closed = 0 LIMIT 1');
  if (openPeriod?.start_date) return String(openPeriod.start_date).slice(0, 4);
  return String(new Date().getFullYear());
}

// Predikat akun kas & setara kas (dipakai konsisten di semua laporan).
// Harus dibatasi ke akun ASET: pencocokan nama saja ikut menangkap akun
// non-kas — mis. "Alokasi" mengandung "kas" (2.1.01.04) dan "Bank" ada di
// nama akun kewajiban/pendapatan/beban (2.2.01.01, 4.3.01.01, 5.3.01.05).
// Tanpa batas ini, pergerakan kas metode langsung meleset Rp100.000 dari
// perubahan saldo kas (ditemukan saat verifikasi v1.4).
export const KAS_SQL = `(coa.account_type = 'aset' AND (coa.account_code LIKE '1.1.01%' OR LOWER(coa.account_name) LIKE '%kas%' OR LOWER(coa.account_name) LIKE '%bank%'))`;

export function isKasAccount(a: { code: string; name: string; type?: string }): boolean {
  if (a.type && a.type !== 'aset') return false;
  return a.code.startsWith('1.1.01') || a.name.toLowerCase().includes('kas') || a.name.toLowerCase().includes('bank');
}

// Helper to compute account balances for reports with date and unit filtering.
// Semantik tanggal:
// - Posisi (aset/kewajiban/ekuitas): seluruh jurnal s.d. endDate.
// - Arus (pendapatan/beban): hanya jurnal dalam [startDate, endDate].
// Semua nilai tanggal diikat sebagai parameter SQL — tidak pernah diinterpolasi.
export function getAccountBalances(unitId?: string, startDate?: string, endDate?: string) {
  if (startDate && !isValidDateString(startDate)) throw new Error(`Tanggal mulai tidak valid: ${startDate}`);
  if (endDate && !isValidDateString(endDate)) throw new Error(`Tanggal akhir tidak valid: ${endDate}`);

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

  const dateParams: any[] = [];
  if (endDate && startDate) {
    sql = sql.replace(
      "je.status IN ('posted', 'reversed')",
      `je.status IN ('posted', 'reversed') AND je.journal_date <= ? AND (coa.account_type IN ('aset', 'kewajiban', 'ekuitas') OR je.journal_date >= ?)`
    );
    dateParams.push(endDate, startDate);
  } else if (endDate) {
    sql = sql.replace(
      "je.status IN ('posted', 'reversed')",
      `je.status IN ('posted', 'reversed') AND je.journal_date <= ?`
    );
    dateParams.push(endDate);
  } else if (startDate) {
    sql = sql.replace(
      "je.status IN ('posted', 'reversed')",
      `je.status IN ('posted', 'reversed') AND (coa.account_type IN ('aset', 'kewajiban', 'ekuitas') OR je.journal_date >= ?)`
    );
    dateParams.push(startDate);
  }

  const whereConditions: string[] = ['coa.is_active = 1'];
  const params: any[] = [...dateParams];

  if (unitId && unitId !== 'semua') {
    whereConditions.push('(coa.business_unit_id = ? OR coa.business_unit_id IS NULL)');
    params.push(unitId);
  }

  sql += ' WHERE ' + whereConditions.join(' AND ');
  sql += ' GROUP BY coa.id ORDER BY coa.account_code ASC';

  const rows = query.all<any>(sql, params);

  return rows.map((r) => {
    const d = Number(r.debit || 0);
    const c = Number(r.credit || 0);
    // Contra-asset (e.g. Akumulasi Penyusutan) has normal_balance 'credit', so d - c yields negative to reduce net asset value
    const balance = r.type === 'aset' || r.type === 'beban' ? d - c : c - d;
    return {
      ...r,
      debit: d,
      credit: c,
      balance
    };
  });
}

/**
 * Arus kas metode langsung dari jurnal.
 * Setiap jurnal dalam periode yang menyentuh akun kas dihitung pergerakan
 * kas bersihnya (debit kas - kredit kas). Jurnal itu diklasifikasikan
 * berdasarkan lawan jurnal non-kas terbesarnya:
 *  - pendapatan (4.x)      -> operasi (masuk; dipisah 4.1 pasar / 4.2 pangan / lain)
 *  - beban (5.x) / kewajiban (2.x) -> operasi (keluar; kewajiban = pelunasan
 *    utang operasional seperti bagi hasil — bukan pendanaan)
 *  - aset non-kas (1.x)    -> investasi (keluar = pengadaan, masuk = penjualan)
 *  - ekuitas (3.x)         -> pendanaan (masuk = penyertaan modal, keluar = penarikan)
 * Karena setiap pergerakan kas masuk tepat satu seksi, berlaku identitas:
 *   saldoAwalKas + (operasi + investasi + pendanaan) = saldoAkhirKas
 * selalu — tidak ada lagi selisih yang tidak bisa dijelaskan.
 */
export function computeCashFlow(startDate: string, endDate: string) {
  if (!isValidDateString(startDate) || !isValidDateString(endDate)) {
    throw new Error(`Rentang tanggal arus kas tidak valid: ${startDate} s.d. ${endDate}`);
  }

  const nonKas = `NOT (coa2.account_code LIKE '1.1.01%' OR LOWER(coa2.account_name) LIKE '%kas%' OR LOWER(coa2.account_name) LIKE '%bank%')`;
  const rows = query.all<any>(
    `
    SELECT je.id AS journalId,
      COALESCE(SUM(CASE WHEN ${KAS_SQL} THEN jl.debit - jl.credit ELSE 0 END), 0) AS netCash,
      (SELECT coa2.account_code FROM journal_lines jl2 JOIN chart_of_accounts coa2 ON coa2.id = jl2.account_id
        WHERE jl2.journal_entry_id = je.id AND ${nonKas}
        ORDER BY ABS(jl2.debit - jl2.credit) DESC, jl2.debit DESC LIMIT 1) AS counterCode,
      (SELECT coa2.account_type FROM journal_lines jl2 JOIN chart_of_accounts coa2 ON coa2.id = jl2.account_id
        WHERE jl2.journal_entry_id = je.id AND ${nonKas}
        ORDER BY ABS(jl2.debit - jl2.credit) DESC, jl2.debit DESC LIMIT 1) AS counterType
    FROM journal_entries je
    JOIN journal_lines jl ON jl.journal_entry_id = je.id
    JOIN chart_of_accounts coa ON coa.id = jl.account_id
    WHERE je.status IN ('posted', 'reversed')
      AND je.journal_date >= ? AND je.journal_date <= ?
    GROUP BY je.id
    HAVING netCash != 0
  `,
    [startDate, endDate]
  );

  let penerimaanPasar = 0;
  let penerimaanPangan = 0;
  let penerimaanLain = 0;
  let pengeluaranOperasional = 0;
  let pengadaanAset = 0;
  let penjualanAset = 0;
  let penyertaanModal = 0;
  let pembayaranBagiHasil = 0;

  for (const row of rows) {
    const net = Number(row.netCash || 0);
    const type = String(row.counterType || '');
    const code = String(row.counterCode || '');
    if (type === 'pendapatan') {
      if (net > 0) {
        if (code.startsWith('4.1') || code.startsWith('4-1')) penerimaanPasar += net;
        else if (code.startsWith('4.2') || code.startsWith('4-2')) penerimaanPangan += net;
        else penerimaanLain += net;
      } else {
        pengeluaranOperasional += -net; // pengembalian pendapatan
      }
    } else if (type === 'beban' || type === 'kewajiban') {
      if (net < 0) pengeluaranOperasional += -net;
      else penerimaanLain += net; // pengembalian beban / pelunasan piutang kewajiban
    } else if (type === 'aset') {
      if (net < 0) pengadaanAset += -net;
      else penjualanAset += net;
    } else if (type === 'ekuitas') {
      if (net > 0) penyertaanModal += net;
      else pembayaranBagiHasil += -net;
    } else {
      // Lawan tidak dikenal — tetap masuk operasi agar rekonsiliasi utuh.
      if (net > 0) penerimaanLain += net;
      else pengeluaranOperasional += -net;
    }
  }

  const netKasOperasi = penerimaanPasar + penerimaanPangan + penerimaanLain - pengeluaranOperasional;
  const netKasInvestasi = penjualanAset - pengadaanAset;
  const netKasPendanaan = penyertaanModal - pembayaranBagiHasil;
  const kenaikanKas = netKasOperasi + netKasInvestasi + netKasPendanaan;

  // Saldo kas: awal = posisi sebelum periode, akhir = posisi s.d. akhir periode.
  const priorAccounts = getAccountBalances(undefined, undefined, prevDay(startDate));
  const saldoAwalKas = priorAccounts.filter((a) => a.type === 'aset' && isKasAccount(a)).reduce((s, a) => s + a.balance, 0);
  const endAccounts = getAccountBalances(undefined, undefined, endDate);
  const kasAccounts = endAccounts.filter((a) => a.type === 'aset' && isKasAccount(a));
  const saldoAkhirKas = kasAccounts.reduce((s, a) => s + a.balance, 0);

  return {
    operasi: {
      penerimaanPasar,
      penerimaanPangan,
      penerimaanLain,
      pengeluaranOperasional,
      netKasOperasi
    },
    investasi: {
      pengadaanAset,
      penjualanAset,
      netKasInvestasi
    },
    pendanaan: {
      penyertaanModalDesa: penyertaanModal,
      pembayaranBagiHasil,
      netKasPendanaan
    },
    saldoAwalKas,
    kenaikanKas,
    saldoAkhirKas,
    reconciled: Math.abs(saldoAwalKas + kenaikanKas - saldoAkhirKas) < 0.01,
    rincianKasBank: kasAccounts.map((k) => ({
      code: k.code,
      name: k.name,
      balance: k.balance
    }))
  };
}
