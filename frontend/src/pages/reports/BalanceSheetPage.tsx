import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { formatRupiah, formatTanggal } from '../../utils/formatters';
import { Scale, Printer, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ReportHeader } from '../../components/common/ReportHeader';
import { ReportSignatures } from '../../components/common/ReportSignatures';

export function BalanceSheetPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { success, error } = useToast();

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/reports/balance-sheet');
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApprove = async () => {
    try {
      const res = await api.post('/reports/approve', {
        report_type: 'posisi_keuangan',
        status: 'approved',
        notes: 'Disahkan oleh pimpinan BUMDesa'
      });
      success(res.message);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal mengesahkan laporan');
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-500">Memuat Laporan Posisi Keuangan...</div>;
  }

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

        <div className="flex items-center gap-2">
          {['admin', 'direktur'].includes(user?.role || '') && (
            <button
              onClick={handleApprove}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              Sahkan Laporan
            </button>
          )}
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold"
          >
            <Printer className="w-4 h-4" /> Cetak Naskah Resmi
          </button>
        </div>
      </div>

      {/* Report Paper */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 max-w-4xl mx-auto space-y-6 print-clean">
        {/* Report Header with Dual Official Logos */}
        <ReportHeader
          title="Laporan Posisi Keuangan (Neraca)"
          subtitle="Konsolidasi Seluruh Unit Usaha BUMDesa"
          periodText="Per 31 Oktober 2026"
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
                    <span className="font-mono text-slate-950 font-semibold">{formatRupiah(a.balance)}</span>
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
                    <span className="font-mono text-slate-950 font-semibold">{formatRupiah(a.balance)}</span>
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
                      <span className="font-mono text-slate-950 font-semibold">{formatRupiah(k.balance)}</span>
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
                    <span className="font-mono text-slate-950 font-semibold">{formatRupiah(e.balance)}</span>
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
        <div className={`p-2.5 rounded-xl border text-center text-[11px] font-bold print:border-black ${
          data?.isBalanced 
            ? 'bg-slate-50 text-slate-900 border-slate-300' 
            : 'bg-rose-50 text-rose-900 border-rose-300'
        }`}>
          {data?.isBalanced 
            ? '✓ PERNYATAAN KESEIMBANGAN: NERACA DINYATAKAN SEIMBANG 100% (TOTAL ASET = TOTAL KEWAJIBAN & EKUITAS)'
            : 'PERINGATAN: TERDAPAT SELISIH ANTARA ASET DENGAN KEWAJIBAN & EKUITAS'}
        </div>

        {/* Signatures */}
        <ReportSignatures
          directorName={data?.meta?.signed_by_director || data?.organization?.director_name}
          treasurerName={data?.meta?.signed_by_treasurer || data?.organization?.treasurer_name}
          org={data?.organization}
        />
      </div>
    </div>
  );
}
