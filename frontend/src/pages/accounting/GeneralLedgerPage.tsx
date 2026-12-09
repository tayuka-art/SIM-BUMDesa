import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../../services/api';
import { ChartOfAccount, BusinessUnit } from '../../types';
import { formatRupiah, formatNumber, formatTanggal } from '../../utils/formatters';
import {
  FileText,
  Search,
  Filter,
  Printer,
  Calendar,
  Building2,
  RefreshCw,
  X,
  Layers,
  CheckCircle2,
  BookOpen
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

export function GeneralLedgerPage() {
  const [ledger, setLedger] = useState<any[]>([]);
  const [org, setOrg] = useState<any>(null);
  const [accounts, setAccounts] = useState<ChartOfAccount[]>([]);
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

  // Account & Unit Filter State
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Initial reference load
  useEffect(() => {
    async function loadReferences() {
      try {
        const [coaRes, unitRes] = await Promise.all([
          api.get('/accounting/coa?include_inactive=false'),
          api.get('/accounting/business-units')
        ]);
        setAccounts(coaRes.accounts || []);
        setBusinessUnits(unitRes.units || []);
      } catch (err) {
        console.error('Error loading ledger references:', err);
      }
    }
    loadReferences();
  }, []);

  // Compute startDate, endDate, and friendly label based on periodMode
  const { startDate, endDate, periodText } = useMemo(() => {
    if (periodMode === 'bulan') {
      const mObj = MONTHS.find((m) => m.value === selectedMonth) || MONTHS[0];
      const lastDay = new Date(Number(selectedYear), Number(selectedMonth), 0).getDate();
      const sDate = `${selectedYear}-${selectedMonth}-01`;
      const eDate = `${selectedYear}-${selectedMonth}-${String(lastDay).padStart(2, '0')}`;
      return {
        startDate: sDate,
        endDate: eDate,
        periodText: `Bulan ${mObj.label} ${selectedYear} (1 s.d. ${lastDay} ${mObj.label} ${selectedYear})`
      };
    }

    if (periodMode === 'semester') {
      const sObj = SEMESTERS.find((s) => s.value === selectedSemester) || SEMESTERS[0];
      const sDate = `${selectedYear}-${sObj.startMonth}-01`;
      const eDate = `${selectedYear}-${sObj.endMonth}-${sObj.endDay}`;
      return {
        startDate: sDate,
        endDate: eDate,
        periodText: `${sObj.shortLabel} Tahun ${selectedYear} (${sObj.label.split('(')[1]?.replace(')', '') || ''})`
      };
    }

    if (periodMode === 'tahun') {
      const sDate = `${selectedYear}-01-01`;
      const eDate = `${selectedYear}-12-31`;
      return {
        startDate: sDate,
        endDate: eDate,
        periodText: `Tahun Buku ${selectedYear} (1 Januari s.d. 31 Desember ${selectedYear})`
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

  // Load General Ledger Data
  const loadLedger = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedAccountId) params.append('account_id', selectedAccountId);
      if (selectedUnitId) params.append('unit_id', selectedUnitId);
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const res = await api.get(`/accounting/general-ledger?${params.toString()}`);
      setLedger(res.ledger || []);
      if (res.organization) setOrg(res.organization);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLedger();
  }, [startDate, endDate, selectedAccountId, selectedUnitId]);

  // Client-side search filter by account name / code / line description
  const filteredLedger = useMemo(() => {
    if (!searchTerm.trim()) return ledger;
    const term = searchTerm.toLowerCase();
    return ledger.filter(
      (item) =>
        item.account.account_code.toLowerCase().includes(term) ||
        item.account.account_name.toLowerCase().includes(term) ||
        (item.lines &&
          item.lines.some(
            (l: any) =>
              (l.description && l.description.toLowerCase().includes(term)) ||
              (l.journalNumber && l.journalNumber.toLowerCase().includes(term))
          ))
    );
  }, [ledger, searchTerm]);

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    const totalAccounts = ledger.length;
    const totalDebit = ledger.reduce((acc, curr) => acc + (Number(curr.totalDebit) || 0), 0);
    const totalCredit = ledger.reduce((acc, curr) => acc + (Number(curr.totalCredit) || 0), 0);
    const totalTransactions = ledger.reduce((acc, curr) => acc + (curr.lines?.length || 0), 0);
    return { totalAccounts, totalDebit, totalCredit, totalTransactions };
  }, [ledger]);

  return (
    <div className="space-y-6 pb-16">
      {/* Top Banner (Hidden on Print) */}
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Buku Besar Akun (General Ledger)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Rincian mutasi kronologis debit, kredit, saldo awal periode, dan saldo berjalan seluruh akun buku besar.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={loadLedger}
            disabled={loading}
            className="p-2 text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors"
            title="Segarkan Data Buku Besar"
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

      {/* FILTER PANEL: BULAN, SEMESTER, TAHUNAN, UNIT, & AKUN (Hidden on Print) */}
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
            <span className="text-slate-400 font-medium">Periode Aktif:</span>
            <span className="px-3 py-1 bg-blue-50 text-blue-800 font-bold rounded-lg border border-blue-200">
              {periodText}
            </span>
          </div>
        </div>

        {/* Dynamic Period Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {/* 1. Kondisi jika mode = 'bulan' */}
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

          {/* 2. Kondisi jika mode = 'semester' */}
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

          {/* 3. Kondisi jika mode = 'tahun' */}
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

          {/* 4. Kondisi jika mode = 'custom' */}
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

          {/* Filter Akun Spesifik */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Filter Akun COA</label>
            <select
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Semua Akun Rekening ({accounts.length})</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.account_code} - {a.account_name} ({a.account_type.toUpperCase()})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Search bar inside ledger */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari kode akun, nama rekening, atau uraian transaksi..."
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

          <div className="flex items-center gap-4 text-slate-500 font-mono text-[11px]">
            <span>
              Akun Tampil: <strong className="text-slate-800">{filteredLedger.length}</strong>
            </span>
            <span>
              Total Mutasi: <strong className="text-slate-800">{summaryMetrics.totalTransactions} baris</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Ringkasan Indikator Keuangan Periode (Hidden on Print) */}
      <div className="no-print grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-700 rounded-lg">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Akun Buku Besar</p>
            <p className="text-lg font-bold text-slate-900">{summaryMetrics.totalAccounts} Akun</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-lg">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Debit Periode</p>
            <p className="text-base font-bold text-emerald-700 font-mono">
              {formatRupiah(summaryMetrics.totalDebit)}
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-amber-50 text-amber-700 rounded-lg">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Kredit Periode</p>
            <p className="text-base font-bold text-amber-700 font-mono">
              {formatRupiah(summaryMetrics.totalCredit)}
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-purple-700 rounded-lg">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Baris Transaksi</p>
            <p className="text-lg font-bold text-purple-700 font-mono">
              {summaryMetrics.totalTransactions} Transaksi
            </p>
          </div>
        </div>
      </div>

      {/* REPORT CONTENT (Cetak & Display) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 max-w-4xl mx-auto space-y-6 print-clean">
        <ReportHeader
          title="Buku Besar Umum (General Ledger)"
          subtitle="Rincian Mutasi Kronologis Saldo Debit, Kredit, & Saldo Berjalan Seluruh Akun"
          periodText={periodText}
          attachmentNotice="Lampiran VI: Register Buku Besar"
          version={1}
          statusBadge="STATUS: POSTED"
          org={org}
        />

        {loading ? (
          <div className="p-16 text-center text-slate-500 space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
            <p className="text-sm font-medium">Memuat dan menghitung buku besar periode {periodText}...</p>
          </div>
        ) : filteredLedger.length === 0 ? (
          <div className="p-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">Tidak ada data transaksi buku besar</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              Tidak ditemukan mutasi transaksi untuk {periodText} pada akun yang dipilih.
            </p>
          </div>
        ) : (
          <div className="print-ledger-list space-y-6">
            {filteredLedger.map((item) => (
              <div
                key={item.account.id}
                className="ledger-card rounded-2xl border border-slate-300 overflow-hidden shadow-2xs"
              >
                {/* Account Ledger Header */}
                <div className="ledger-card-head p-3.5 bg-slate-100 border-b border-slate-300 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-slate-900 text-sm bg-white px-2 py-0.5 rounded border border-slate-300">
                      {item.account.account_code}
                    </span>
                    <h3 className="font-bold text-slate-900 text-sm">{item.account.account_name}</h3>
                    <span className="text-[10px] uppercase font-bold text-slate-500">
                      ({item.account.normal_balance})
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                    {item.openingBalance !== undefined && startDate && (
                      <span className="text-slate-600">
                        Saldo Awal: <strong>{formatRupiah(item.openingBalance)}</strong>
                      </span>
                    )}
                    <span className="text-slate-700">
                      Debit: <strong className="text-emerald-700">{formatRupiah(item.totalDebit)}</strong>
                    </span>
                    <span className="text-slate-700">
                      Kredit: <strong className="text-amber-700">{formatRupiah(item.totalCredit)}</strong>
                    </span>
                    <span className="px-2.5 py-0.5 bg-slate-200 print:bg-transparent text-slate-950 font-black rounded border border-slate-400">
                      Saldo Akhir: {formatRupiah(item.endingBalance)}
                    </span>
                  </div>
                </div>

                {/* Table Lines */}
                <div className="overflow-x-auto">
                  <table className="ledger-table table-fixed w-full text-xs text-left">
                    <colgroup>
                      <col style={{ width: '11%' }} />
                      <col style={{ width: '17%' }} />
                      <col style={{ width: '34%' }} />
                      <col style={{ width: '12.5%' }} />
                      <col style={{ width: '12.5%' }} />
                      <col style={{ width: '13%' }} />
                    </colgroup>
                    <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 text-[10px] uppercase">
                      <tr>
                        <th className="py-2 px-3">Tanggal</th>
                        <th className="py-2 px-3">No. Jurnal</th>
                        <th className="py-2 px-3">Uraian Transaksi</th>
                        <th className="py-2 px-3 text-right">Debit (Rp)</th>
                        <th className="py-2 px-3 text-right">Kredit (Rp)</th>
                        <th className="py-2 px-3 text-right">Saldo Berjalan (Rp)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 print:divide-slate-200">
                      {/* Baris Saldo Awal jika periode difilter dengan start_date */}
                      {item.openingBalance !== undefined && startDate && (
                        <tr className="bg-blue-50/40 print:bg-slate-50/30 font-medium">
                          <td className="py-2 px-3 text-slate-500 font-mono whitespace-nowrap">
                            {formatTanggal(startDate)}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-400 whitespace-nowrap">-</td>
                          <td className="py-2 px-3 font-semibold text-blue-900 italic whitespace-nowrap">
                            Saldo Awal Periode ({periodText.split('(')[0].trim()})
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-400">-</td>
                          <td className="py-2 px-3 text-right font-mono text-slate-400">-</td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-blue-900">
                            {formatNumber(item.openingBalance)}
                          </td>
                        </tr>
                      )}

                      {/* Transaksi dalam periode */}
                      {item.lines.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-3 px-3 text-center text-slate-400 italic text-xs">
                            Tidak ada mutasi transaksi dalam periode ini. Saldo tetap {formatRupiah(item.endingBalance)}.
                          </td>
                        </tr>
                      ) : (
                        item.lines.map((l: any, i: number) => (
                          <tr key={i} className="hover:bg-slate-50 transition-colors">
                            <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                              {formatTanggal(l.journalDate)}
                            </td>
                            <td className="py-2 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span>{l.journalNumber}</span>
                                {l.journalStatus === 'reversed' && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-sans text-[9px] font-bold">
                                    DIBALIK
                                  </span>
                                )}
                                {l.sourceType === 'reversal' && (
                                  <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-sans text-[9px] font-bold">
                                    PEMBALIK
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-2 px-3 text-slate-800 leading-relaxed">
                              {l.description || l.journalDescription}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-slate-900">
                              {l.debit > 0 ? formatNumber(l.debit) : '-'}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-slate-900">
                              {l.credit > 0 ? formatNumber(l.credit) : '-'}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-slate-950">
                              {formatNumber(l.runningBalance)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900 text-xs">
                      <tr>
                        <td colSpan={3} className="py-2.5 px-3 text-right">
                          Total Mutasi Periode Ini:
                        </td>
                        <td className="py-2.5 px-3 text-right text-emerald-700 font-mono">
                          {formatNumber(item.totalDebit)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-amber-700 font-mono">
                          {formatNumber(item.totalCredit)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-blue-900 font-mono font-black">
                          {formatNumber(item.endingBalance)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Signatures */}
        <ReportSignatures org={org} />
      </div>
    </div>
  );
}
