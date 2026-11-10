import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../../services/api';
import { BusinessUnit } from '../../types';
import { formatRupiah, formatTanggal } from '../../utils/formatters';
import {
  Scale,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Calendar,
  Building2,
  RefreshCw,
  Search,
  Filter,
  X,
  Layers
} from 'lucide-react';
import { ReportHeader } from '../../components/common/ReportHeader';
import { ReportSignatures } from '../../components/common/ReportSignatures';

export type PeriodFilterMode = 'bulan' | 'semester' | 'tahun' | 'custom' | 'semua';

export const MONTHS = [
  { value: '01', label: 'Januari' },
  { value: '02', label: 'Februari' },
  { value: '03', label: 'Maret' },
  { value: '04', label: 'April' },
  { value: '05', label: 'Mei' },
  { value: '06', label: 'Juni' },
  { value: '07', label: 'Juli' },
  { value: '08', label: 'Agustus' },
  { value: '09', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' }
];

export const SEMESTERS = [
  { value: '1', label: 'Semester I (1 Januari - 30 Juni)', shortLabel: 'Semester I', startMonth: '01', endMonth: '06', endDay: '30' },
  { value: '2', label: 'Semester II (1 Juli - 31 Desember)', shortLabel: 'Semester II', startMonth: '07', endMonth: '12', endDay: '31' }
];

export const YEARS = ['2024', '2025', '2026', '2027', '2028'];

export function TrialBalancePage() {
  const [data, setData] = useState<any>(null);
  const [businessUnits, setBusinessUnits] = useState<BusinessUnit[]>([]);
  const [loading, setLoading] = useState(true);

  // Period Filter State
  const now = new Date();
  const currentYearStr = String(now.getFullYear());
  const currentMonthStr = String(now.getMonth() + 1).padStart(2, '0');
  const currentSemesterStr = now.getMonth() + 1 <= 6 ? '1' : '2';

  const [periodMode, setPeriodMode] = useState<PeriodFilterMode>('bulan');
  const [selectedYear, setSelectedYear] = useState<string>(YEARS.includes(currentYearStr) ? currentYearStr : '2026');
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);
  const [selectedSemester, setSelectedSemester] = useState<string>(currentSemesterStr);
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');

  // Unit and Account Filter State
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [selectedAccountType, setSelectedAccountType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showDetailedMutation, setShowDetailedMutation] = useState<boolean>(true);

  // Load Business Units on mount
  useEffect(() => {
    async function loadUnits() {
      try {
        const res = await api.get('/accounting/business-units');
        setBusinessUnits(res.units || []);
      } catch (err) {
        console.error('Error loading business units:', err);
      }
    }
    loadUnits();
  }, []);

  // Compute dates and period title
  const { startDate, endDate, periodText } = useMemo(() => {
    if (periodMode === 'bulan') {
      const mObj = MONTHS.find((m) => m.value === selectedMonth) || MONTHS[0];
      const lastDay = new Date(Number(selectedYear), Number(selectedMonth), 0).getDate();
      const sDate = `${selectedYear}-${selectedMonth}-01`;
      const eDate = `${selectedYear}-${selectedMonth}-${String(lastDay).padStart(2, '0')}`;
      return {
        startDate: sDate,
        endDate: eDate,
        periodText: `Bulan ${mObj.label} ${selectedYear} • Per ${lastDay} ${mObj.label} ${selectedYear}`
      };
    }

    if (periodMode === 'semester') {
      const sObj = SEMESTERS.find((s) => s.value === selectedSemester) || SEMESTERS[0];
      const sDate = `${selectedYear}-${sObj.startMonth}-01`;
      const eDate = `${selectedYear}-${sObj.endMonth}-${sObj.endDay}`;
      const endMonthObj = MONTHS.find((m) => m.value === sObj.endMonth);
      return {
        startDate: sDate,
        endDate: eDate,
        periodText: `${sObj.shortLabel} Tahun ${selectedYear} • Per ${sObj.endDay} ${endMonthObj?.label} ${selectedYear}`
      };
    }

    if (periodMode === 'tahun') {
      const sDate = `${selectedYear}-01-01`;
      const eDate = `${selectedYear}-12-31`;
      return {
        startDate: sDate,
        endDate: eDate,
        periodText: `Tahun Buku ${selectedYear} • Per 31 Desember ${selectedYear}`
      };
    }

    if (periodMode === 'custom') {
      const sDate = customStartDate || `${selectedYear}-01-01`;
      const eDate = customEndDate || `${selectedYear}-12-31`;
      return {
        startDate: sDate,
        endDate: eDate,
        periodText: `Periode ${formatTanggal(sDate)} s.d. ${formatTanggal(eDate)}`
      };
    }

    // 'semua'
    return {
      startDate: '',
      endDate: '',
      periodText: 'Semua Periode Pembukuan Transaksi'
    };
  }, [periodMode, selectedYear, selectedMonth, selectedSemester, customStartDate, customEndDate]);

  // Load Trial Balance Data
  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedUnitId) params.append('unit_id', selectedUnitId);
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const res = await api.get(`/accounting/trial-balance?${params.toString()}`);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [startDate, endDate, selectedUnitId]);

  // Client-side filtering by accountType & search term
  const filteredRows = useMemo(() => {
    if (!data?.rows) return [];
    return data.rows.filter((row: any) => {
      const matchType = selectedAccountType === 'all' || row.accountType === selectedAccountType;
      const term = searchTerm.toLowerCase();
      const matchSearch =
        !searchTerm.trim() ||
        row.accountCode.toLowerCase().includes(term) ||
        row.accountName.toLowerCase().includes(term);
      return matchType && matchSearch;
    });
  }, [data?.rows, selectedAccountType, searchTerm]);

  // Recalculate totals for filtered rows
  const totals = useMemo(() => {
    const grandDebit = filteredRows.reduce((sum: number, r: any) => sum + (Number(r.debitBalance) || 0), 0);
    const grandCredit = filteredRows.reduce((sum: number, r: any) => sum + (Number(r.creditBalance) || 0), 0);
    const periodDebit = filteredRows.reduce((sum: number, r: any) => sum + (Number(r.periodDebit) || 0), 0);
    const periodCredit = filteredRows.reduce((sum: number, r: any) => sum + (Number(r.periodCredit) || 0), 0);
    const isBalanced = Math.abs(grandDebit - grandCredit) < 0.01;
    return { grandDebit, grandCredit, periodDebit, periodCredit, isBalanced };
  }, [filteredRows]);

  return (
    <div className="space-y-6 pb-16">
      {/* Top Action Bar (Hidden on Print) */}
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Neraca Saldo (Trial Balance)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Validasi keseimbangan saldo debit dan kredit seluruh akun buku besar periode berjalan.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors"
            title="Segarkan Data Neraca Saldo"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
          >
            <Printer className="w-4 h-4" /> Cetak Naskah Resmi
          </button>
        </div>
      </div>

      {/* FILTER PANEL: BULAN, SEMESTER, TAHUNAN, UNIT, & GOLONGAN (Hidden on Print) */}
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          {/* Mode Filter Tabs: Bulanan, Semesteran, Tahunan, Kustom, Semua */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setPeriodMode('bulan')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                periodMode === 'bulan'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Bulanan</span>
            </button>

            <button
              onClick={() => setPeriodMode('semester')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                periodMode === 'semester'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Semesteran</span>
            </button>

            <button
              onClick={() => setPeriodMode('tahun')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                periodMode === 'tahun'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Tahunan</span>
            </button>

            <button
              onClick={() => setPeriodMode('custom')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                periodMode === 'custom'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Rentang Tanggal</span>
            </button>

            <button
              onClick={() => setPeriodMode('semua')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                periodMode === 'semua'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Periode
            </button>
          </div>

          {/* Active Period Badge */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 font-medium">Periode Neraca Saldo:</span>
            <span className="px-3 py-1 bg-blue-50 text-blue-800 font-bold rounded-lg border border-blue-200">
              {periodText}
            </span>
          </div>
        </div>

        {/* Dynamic Period Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {/* 1. Mode Bulanan */}
          {periodMode === 'bulan' && (
            <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pilih Bulan</label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                >
                  {MONTHS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pilih Tahun</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y}>
                      Tahun {y}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* 2. Mode Semesteran */}
          {periodMode === 'semester' && (
            <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pilih Semester</label>
                <select
                  value={selectedSemester}
                  onChange={(e) => setSelectedSemester(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                >
                  {SEMESTERS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pilih Tahun</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y}>
                      Tahun {y}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* 3. Mode Tahunan */}
          {periodMode === 'tahun' && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tahun Buku</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    Tahun Buku {y} (1 Jan - 31 Des)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 4. Mode Rentang Tanggal Bebas */}
          {periodMode === 'custom' && (
            <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tanggal Mulai</label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tanggal Selesai</label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </>
          )}

          {/* Filter Unit Usaha */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Unit Usaha BUMDesa</label>
            <select
              value={selectedUnitId}
              onChange={(e) => setSelectedUnitId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Semua Unit Usaha (Konsolidasi)</option>
              {businessUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} - {u.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Golongan Akun */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Golongan Akun COA</label>
            <select
              value={selectedAccountType}
              onChange={(e) => setSelectedAccountType(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Semua Golongan (1 s.d. 5)</option>
              <option value="aset">1. Aset / Aktiva</option>
              <option value="kewajiban">2. Kewajiban / Liabilitas</option>
              <option value="ekuitas">3. Ekuitas / Modal</option>
              <option value="pendapatan">4. Pendapatan Usaha</option>
              <option value="beban">5. Beban Operasional</option>
            </select>
          </div>
        </div>

        {/* Sub-bar: Search & Toggle Column Detail */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari kode akun atau nama akun rekening..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700 select-none">
              <input
                type="checkbox"
                checked={showDetailedMutation}
                onChange={(e) => setShowDetailedMutation(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
              />
              <span>Tampilkan Kolom Mutasi Periode Ini (Debit/Kredit)</span>
            </label>

            <span className="text-slate-400 font-mono text-[11px]">
              {filteredRows.length} Akun Terdaftar
            </span>
          </div>
        </div>
      </div>

      {/* Printable Sheet */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 max-w-4xl mx-auto space-y-6 print-clean">
        <ReportHeader
          title="Neraca Saldo (Trial Balance)"
          subtitle="Validasi Keseimbangan Saldo Akun Buku Besar Sesuai Standar Akuntansi BUMDesa"
          periodText={periodText}
          attachmentNotice="Lampiran V: Dokumen Buku Besar Pembantu"
          version={1}
          statusBadge={totals.isBalanced ? 'STATUS: 100% SEIMBANG' : 'STATUS: ADA SELISIH'}
          org={data?.organization}
        />

        {/* Balance Indicator Banner */}
        <div
          className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold print:border-black print:bg-slate-50 ${
            totals.isBalanced
              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
              : 'bg-rose-50 text-rose-900 border-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {totals.isBalanced ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 print:text-black flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 print:text-black flex-shrink-0" />
            )}
            <span>
              {totals.isBalanced
                ? 'STATUS AUDIT: SALDO DEBIT DAN KREDIT DINYATAKAN 100% SEIMBANG'
                : `PERINGATAN: TERDAPAT SELISIH SEBESAR ${formatRupiah(Math.abs(totals.grandDebit - totals.grandCredit))}`}
            </span>
          </div>
          <div className="flex items-center gap-4 font-mono text-[11px]">
            <span>Total Debit: {formatRupiah(totals.grandDebit)}</span>
            <span>Total Kredit: {formatRupiah(totals.grandCredit)}</span>
          </div>
        </div>

        {loading ? (
          <div className="p-16 text-center text-slate-500 space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
            <p className="text-sm font-medium">Memuat dan menghitung neraca saldo {periodText}...</p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300">
            <Scale className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">Tidak ada saldo akun pada periode ini</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              Tidak ditemukan saldo atau mutasi akun untuk periode {periodText}.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-900 print:border-black overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-900 font-bold border-b-2 border-slate-900 print:border-black uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">Kode Akun</th>
                    <th className="py-2.5 px-3">Nama Akun Buku Besar</th>
                    <th className="py-2.5 px-3 text-center">Golongan</th>
                    {showDetailedMutation && (
                      <>
                        <th className="py-2.5 px-3 text-right bg-slate-200/60 print:bg-slate-100">Mutasi Debit (Rp)</th>
                        <th className="py-2.5 px-3 text-right bg-slate-200/60 print:bg-slate-100">Mutasi Kredit (Rp)</th>
                      </>
                    )}
                    <th className="py-2.5 px-3 text-right">Saldo Akhir Debit (Rp)</th>
                    <th className="py-2.5 px-3 text-right">Saldo Akhir Kredit (Rp)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRows.map((row: any) => (
                    <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {row.accountCode}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900">{row.accountName}</td>
                      <td className="py-2 px-3 text-center">
                        <span className="uppercase text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {row.accountType}
                        </span>
                      </td>
                      {showDetailedMutation && (
                        <>
                          <td className="py-2 px-3 text-right font-mono text-slate-700 bg-slate-50/50">
                            {row.periodDebit > 0 ? formatRupiah(row.periodDebit) : '-'}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-700 bg-slate-50/50">
                            {row.periodCredit > 0 ? formatRupiah(row.periodCredit) : '-'}
                          </td>
                        </>
                      )}
                      <td className="py-2 px-3 text-right font-mono font-semibold text-slate-950">
                        {row.debitBalance > 0 ? formatRupiah(row.debitBalance) : '-'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-slate-950">
                        {row.creditBalance > 0 ? formatRupiah(row.creditBalance) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 font-black border-t-2 border-b-4 border-double border-slate-950 text-xs text-slate-950">
                  <tr>
                    <td colSpan={3} className="py-3 px-3 text-right uppercase tracking-wider">
                      TOTAL NERACA SALDO:
                    </td>
                    {showDetailedMutation && (
                      <>
                        <td className="py-3 px-3 text-right font-mono text-slate-800 bg-slate-100/70">
                          {formatRupiah(totals.periodDebit)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-800 bg-slate-100/70">
                          {formatRupiah(totals.periodCredit)}
                        </td>
                      </>
                    )}
                    <td className="py-3 px-3 text-right font-mono text-sm text-blue-950">
                      {formatRupiah(totals.grandDebit)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-sm text-blue-950">
                      {formatRupiah(totals.grandCredit)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Signatures */}
        <ReportSignatures org={data?.organization} />
      </div>
    </div>
  );
}
