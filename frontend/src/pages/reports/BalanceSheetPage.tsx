import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { formatRupiah, formatTanggalLengkap } from '../../utils/formatters';
import { Scale, Printer, CheckCircle2, AlertTriangle, ShieldCheck, Download } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ReportHeader } from '../../components/common/ReportHeader';
import { ReportSignatures } from '../../components/common/ReportSignatures';
import { downloadCsv } from '../../utils/csv';

export function BalanceSheetPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [year, setYear] = useState('2026');
  const { user } = useAuth();
  const { success, error } = useToast();

  const loadData = async (y: string) => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await api.get(`/reports/balance-sheet?year=${y}`);
      setData(res);
      if (res?.period?.year) setYear(String(res.period.year));
    } catch (err: any) {
      console.error(err);
      // v1.4: gagal load tidak lagi diam-diam menampilkan Rp 0.
      setLoadError(err.message || 'Gagal memuat Laporan Posisi Keuangan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(year);
  }, [year]);

  const handleApprove = async () => {
    try {
      const res = await api.post('/reports/approve', {
        report_type: 'posisi_keuangan',
        status: 'approved',
        notes: 'Disahkan oleh pimpinan BUMDesa',
        document_hash: data?.documentHash
      });
      success(res.message);
      loadData(year);
    } catch (err: any) {
      error(err.message || 'Gagal mengesahkan laporan');
    }
  };

  const handleExportCsv = () => {
    if (!data) return;
    const rows: (string | number)[][] = [];
    const pushItems = (label: string, items: any[]) => {
      rows.push([label, '', '']);
      (items || []).forEach((a: any) => rows.push([`${a.code} ${a.name}`, a.balance, a.note || '']));
    };
    pushItems('ASET LANCAR', data.asetLancar?.items);
    rows.push(['Jumlah Aset Lancar', data.asetLancar?.total || 0, '']);
    pushItems('ASET TETAP & NON-LANCAR', data.asetTetap?.items);
    rows.push(['Jumlah Aset Tetap', data.asetTetap?.total || 0, '']);
    rows.push(['TOTAL ASET', data.totalAset || 0, '']);
    pushItems('KEWAJIBAN', data.kewajiban?.items);
    rows.push(['Jumlah Kewajiban', data.kewajiban?.total || 0, '']);
    pushItems('EKUITAS', data.ekuitas?.items);
    rows.push(['Surplus / Laba Bersih Tahun Berjalan', data.ekuitas?.labaTahunBerjalan || 0, '']);
    rows.push(['Jumlah Ekuitas', data.ekuitas?.total || 0, '']);
    rows.push(['TOTAL KEWAJIBAN & EKUITAS', data.totalKewajibanEkuitas || 0, '']);
    downloadCsv(`neraca-${year}.csv`, ['Pos Akun', 'Saldo (Rp)', 'Catatan CALK'], rows);
  };

  if (loading && !data) {
    return <div className="p-8 text-center text-xs text-slate-500">Memuat Laporan Posisi Keuangan...</div>;
  }

  if (loadError && !data) {
    return (
      <div className="p-8">
        <div className="max-w-2xl mx-auto bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto mb-3" />
          <h3 className="font-bold text-rose-900">Laporan tidak dapat dimuat</h3>
          <p className="text-xs text-rose-700 mt-1">{loadError}</p>
          <button onClick={() => loadData(year)} className="mt-4 px-4 py-2 bg-rose-700 text-white rounded-xl text-xs font-bold">
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  const negativeLiabilities = (data?.kewajiban?.items || []).filter((k: any) => k.balance < 0);

  return (
    <div className="space-y-6">
      {/* Top Action Bar (Hidden on Print) */}
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Laporan Posisi Keuangan (Neraca Konsolidasi)</h2>
            <p className="text-xs text-slate-500">
              Sesuai Standar Akuntansi Keuangan Entitas Privat & PP No. 11/2021 Pasal 58.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500"
            title="Tahun buku"
          >
            {(data?.period?.availableYears || ['2026', '2025']).map((y: string) => (
              <option key={y} value={y}>Tahun {y}</option>
            ))}
          </select>
          {['admin', 'direktur', 'bendahara'].includes(user?.role || '') && (
            <button
              onClick={handleApprove}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              Sahkan Laporan
            </button>
          )}
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold"
          >
            <Download className="w-4 h-4" /> Unduh CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold"
          >
            <Printer className="w-4 h-4" /> Cetak Naskah Resmi
          </button>
        </div>
      </div>

      {loadError && data && (
        <div className="no-print bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-amber-800">
          Data yang tampil mungkin sudah usang: {loadError}
        </div>
      )}

      {/* Report Paper */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 max-w-4xl mx-auto space-y-6 print-clean">
        {/* Report Header with Dual Official Logos */}
        <ReportHeader
          title="Laporan Posisi Keuangan (Neraca)"
          subtitle="Konsolidasi Seluruh Unit Usaha BUMDesa"
          periodText={data?.period?.label || 'Per 31 Desember 2026'}
          attachmentNotice="Lampiran I: Dokumen Akuntansi Pokok"
          version={data?.meta?.version_number || 1}
          statusBadge={data?.meta?.status ? `STATUS: ${data.meta.status.toUpperCase()}` : undefined}
          org={data?.organization}
        />

        {/* Content: ASET vs KEWAJIBAN & EKUITAS (Formal Presentation) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs pt-2">
          {/* Sisi ASET */}
          <div className="space-y-5">
            <div className="pb-1.5 border-b-2 border-slate-900 flex justify-between items-end font-black uppercase text-slate-950">
              <span className="text-sm">I. Aset (Aktiva)</span>
              <span className="text-[10px] text-slate-500 font-mono">Catatan</span>
            </div>

            {/* Aset Lancar */}
            <div className="space-y-1.5">
              <div className="font-extrabold text-slate-900 uppercase text-[11px] pb-1 border-b border-slate-300">
                A. Aset Lancar
              </div>
              <div className="space-y-1 divide-y divide-slate-100">
                {data?.asetLancar?.items?.map((a: any) => (
                  <div key={a.id} className="pt-1 flex justify-between items-center text-slate-800">
                    <span className="pl-2 font-medium">{a.name}</span>
                    <span className="flex items-center gap-3">
                      <span className="font-mono text-[10px] text-slate-400">{a.note || '–'}</span>
                      <span className="font-mono text-slate-950 font-semibold">{formatRupiah(a.balance)}</span>
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-1.5 border-t border-slate-300 flex justify-between font-bold text-slate-900">
                <span className="pl-2">Jumlah Aset Lancar</span>
                <span className="font-mono text-emerald-950 underline">{formatRupiah(data?.asetLancar?.total)}</span>
              </div>
            </div>

            {/* Aset Tetap */}
            <div className="space-y-1.5 pt-2">
              <div className="font-extrabold text-slate-900 uppercase text-[11px] pb-1 border-b border-slate-300">
                B. Aset Tetap & Non-Lancar
              </div>
              <div className="space-y-1 divide-y divide-slate-100">
                {data?.asetTetap?.items?.map((a: any) => (
                  <div key={a.id} className="pt-1 flex justify-between items-center text-slate-800">
                    <span className="pl-2 font-medium">{a.name}</span>
                    <span className="flex items-center gap-3">
                      <span className="font-mono text-[10px] text-slate-400">{a.note || '–'}</span>
                      <span className="font-mono text-slate-950 font-semibold">{formatRupiah(a.balance)}</span>
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-1.5 border-t border-slate-300 flex justify-between font-bold text-slate-900">
                <span className="pl-2">Jumlah Aset Tetap</span>
                <span className="font-mono text-emerald-950 underline">{formatRupiah(data?.asetTetap?.total)}</span>
              </div>
            </div>

            {/* Total Aset */}
            <div className="pt-3 border-t-2 border-b-4 border-double border-slate-950 flex justify-between font-black text-sm text-slate-950">
              <span className="uppercase tracking-wide">TOTAL ASET:</span>
              <span className="font-mono">{formatRupiah(data?.totalAset)}</span>
            </div>
          </div>

          {/* Sisi KEWAJIBAN & EKUITAS */}
          <div className="space-y-5">
            <div className="pb-1.5 border-b-2 border-slate-900 flex justify-between items-end font-black uppercase text-slate-950">
              <span className="text-sm">II. Kewajiban & Ekuitas</span>
              <span className="text-[10px] text-slate-500 font-mono">Catatan</span>
            </div>

            {/* Kewajiban */}
            <div className="space-y-1.5">
              <div className="font-extrabold text-slate-900 uppercase text-[11px] pb-1 border-b border-slate-300">
                A. Kewajiban Jangka Pendek
              </div>
              <div className="space-y-1 divide-y divide-slate-100">
                {data?.kewajiban?.items?.length > 0 ? (
                  data.kewajiban.items.map((k: any) => (
                    <div key={k.id} className="pt-1 flex justify-between items-center text-slate-800">
                      <span className="pl-2 font-medium">{k.name}</span>
                      <span className="flex items-center gap-3">
                        <span className="font-mono text-[10px] text-slate-400">{k.note || '–'}</span>
                        <span className={`font-mono font-semibold ${k.balance < 0 ? 'text-rose-700' : 'text-slate-950'}`}>{formatRupiah(k.balance)}</span>
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500 italic py-1 pl-2 text-[11px]">Nihil (Tidak ada liabilitas/utang berjalan)</p>
                )}
              </div>
              <div className="pt-1.5 border-t border-slate-300 flex justify-between font-bold text-slate-900">
                <span className="pl-2">Jumlah Kewajiban</span>
                <span className="font-mono text-slate-950 underline">{formatRupiah(data?.kewajiban?.total || 0)}</span>
              </div>
              {negativeLiabilities.length > 0 && (
                <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 leading-relaxed">
                  <strong>Perhatian:</strong> {negativeLiabilities.map((k: any) => `${k.name} (${formatRupiah(k.balance)})`).join('; ')} bersaldo negatif — pembayaran bagi hasil tercatat melebihi kewajibannya. Perlu ditelusuri dan, bila perlu, dibuat jurnal koreksi oleh bendahara.
                </div>
              )}
            </div>

            {/* Ekuitas */}
            <div className="space-y-1.5 pt-2">
              <div className="font-extrabold text-slate-900 uppercase text-[11px] pb-1 border-b border-slate-300">
                B. Ekuitas (Kekayaan Bersih BUMDesa)
              </div>
              <div className="space-y-1 divide-y divide-slate-100">
                {data?.ekuitas?.items?.map((e: any) => (
                  <div key={e.id} className="pt-1 flex justify-between items-center text-slate-800">
                    <span className="pl-2 font-medium">{e.name}</span>
                    <span className="flex items-center gap-3">
                      <span className="font-mono text-[10px] text-slate-400">{e.note || '–'}</span>
                      <span className="font-mono text-slate-950 font-semibold">{formatRupiah(e.balance)}</span>
                    </span>
                  </div>
                ))}
                <div className="pt-1 flex justify-between items-center font-bold text-emerald-900">
                  <span className="pl-2">Surplus / Laba Bersih Tahun Berjalan</span>
                  <span className="font-mono">{formatRupiah(data?.ekuitas?.labaTahunBerjalan)}</span>
                </div>
              </div>
              <div className="pt-1.5 border-t border-slate-300 flex justify-between font-bold text-slate-900">
                <span className="pl-2">Jumlah Ekuitas</span>
                <span className="font-mono text-blue-950 underline">{formatRupiah(data?.ekuitas?.total)}</span>
              </div>
            </div>

            {/* Total Kewajiban & Ekuitas */}
            <div className="pt-3 border-t-2 border-b-4 border-double border-slate-950 flex justify-between font-black text-sm text-slate-950">
              <span className="uppercase tracking-wide">TOTAL KEWAJIBAN & EKUITAS:</span>
              <span className="font-mono">{formatRupiah(data?.totalKewajibanEkuitas)}</span>
            </div>
          </div>
        </div>

        {/* Balance Validation Statement (Formal Box) */}
        {data && (
          <div className={`p-2.5 rounded-xl border text-center text-[11px] font-bold print:border-black ${
            data.isBalanced 
              ? 'bg-slate-50 text-slate-900 border-slate-300' 
              : 'bg-rose-50 text-rose-900 border-rose-300'
          }`}>
            {data.isBalanced 
              ? '✓ PERNYATAAN KESEIMBANGAN: NERACA DINYATAKAN SEIMBANG 100% (TOTAL ASET = TOTAL KEWAJIBAN & EKUITAS)'
              : 'PERINGATAN: TERDAPAT SELISIH ANTARA ASET DENGAN KEWAJIBAN & EKUITAS'}
          </div>
        )}

        {/* Signatures */}
        <ReportSignatures
          directorName={data?.meta?.signed_by_director || data?.organization?.director_name}
          treasurerName={data?.meta?.signed_by_treasurer || data?.organization?.treasurer_name}
          dateText={data?.period?.endDate ? formatTanggalLengkap(data.period.endDate) : undefined}
          documentHash={data?.documentHash}
          org={data?.organization}
        />
      </div>
    </div>
  );
}
