import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { formatRupiah } from '../../utils/formatters';
import { PieChart, Printer } from 'lucide-react';
import { ReportHeader } from '../../components/common/ReportHeader';
import { ReportSignatures } from '../../components/common/ReportSignatures';

export function ProfitLossPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await api.get('/reports/profit-loss');
        setData(res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-500">Memuat Laporan Laba Rugi...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar (Hidden on Print) */}
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <PieChart className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Laporan Laba Rugi Komprehensif</h2>
            <p className="text-xs text-slate-500">
              Kinerja Hasil Usaha Unit Pasar Desa, Unit Ketahanan Pangan, dan Beban Umum BUMDesa.
            </p>
          </div>
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold self-start sm:self-auto"
        >
          <Printer className="w-4 h-4" /> Cetak Naskah Resmi
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 max-w-4xl mx-auto space-y-6 print-clean">
        <ReportHeader
          title="Laporan Laba Rugi Komprehensif"
          subtitle="Konsolidasi Hasil Usaha Unit Pengelola Pasar & Unit Ketahanan Pangan"
          periodText="Untuk Periode yang Berakhir pada Tanggal 31 Oktober 2026"
          attachmentNotice="Lampiran II: Dokumen Akuntansi Pokok"
          version={1}
          statusBadge="STATUS: SAH"
          org={data?.organization}
        />

        <div className="space-y-6 text-xs pt-2">
          {/* Tabel Formal Laba Rugi Sesuai SAK Entitas Privat */}
          <div className="space-y-6 border-t border-b border-slate-900 py-4">
            {/* I. PENDAPATAN */}
            <div className="space-y-2">
              <div className="font-black text-sm text-slate-950 uppercase flex justify-between border-b pb-1 border-slate-300">
                <span>I. Pendapatan Usaha</span>
                <span className="font-mono text-[10px] text-slate-500">Catatan</span>
              </div>

              {/* Pendapatan Pasar */}
              <div className="space-y-1 pl-3">
                <h5 className="font-bold text-slate-800 uppercase text-[11px]">A. Unit Pengelola Pasar Desa</h5>
                <div className="space-y-1 pl-3 divide-y divide-slate-100">
                  {data?.pendapatan?.pasar?.items?.map((p: any) => (
                    <div key={p.id} className="pt-1 flex justify-between text-slate-800">
                      <span>{p.name}</span>
                      <span className="font-mono font-medium text-slate-950">{formatRupiah(p.balance)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-1.5 flex justify-between font-bold text-slate-900 pl-3">
                  <span>Subtotal Pendapatan Pasar</span>
                  <span className="font-mono text-slate-950">{formatRupiah(data?.pendapatan?.pasar?.total)}</span>
                </div>
              </div>

              {/* Pendapatan Pangan */}
              <div className="space-y-1 pl-3 pt-2">
                <h5 className="font-bold text-slate-800 uppercase text-[11px]">B. Unit Ketahanan Pangan Terpadu</h5>
                <div className="space-y-1 pl-3 divide-y divide-slate-100">
                  {data?.pendapatan?.pangan?.items?.map((p: any) => (
                    <div key={p.id} className="pt-1 flex justify-between text-slate-800">
                      <span>{p.name}</span>
                      <span className="font-mono font-medium text-slate-950">{formatRupiah(p.balance)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-1.5 flex justify-between font-bold text-slate-900 pl-3">
                  <span>Subtotal Pendapatan Ketahanan Pangan</span>
                  <span className="font-mono text-slate-950">{formatRupiah(data?.pendapatan?.pangan?.total)}</span>
                </div>
              </div>

              {/* Total Pendapatan */}
              <div className="pt-2 border-t-2 border-slate-400 flex justify-between font-black text-xs text-slate-950">
                <span className="uppercase">JUMLAH PENDAPATAN USAHA:</span>
                <span className="font-mono text-emerald-950 underline">{formatRupiah(data?.pendapatan?.grandTotal)}</span>
              </div>
            </div>

            {/* II. BEBAN OPERASIONAL */}
            <div className="space-y-2 pt-3">
              <div className="font-black text-sm text-slate-950 uppercase flex justify-between border-b pb-1 border-slate-300">
                <span>II. Beban Operasional Usaha</span>
                <span className="font-mono text-[10px] text-slate-500">Catatan</span>
              </div>

              {/* Beban Pasar */}
              <div className="space-y-1 pl-3">
                <h5 className="font-bold text-slate-800 uppercase text-[11px]">A. Beban Operasional Pasar Desa</h5>
                <div className="space-y-1 pl-3 divide-y divide-slate-100">
                  {data?.beban?.pasar?.items?.map((b: any) => (
                    <div key={b.id} className="pt-1 flex justify-between text-slate-800">
                      <span>{b.name}</span>
                      <span className="font-mono font-medium text-slate-950">{formatRupiah(b.balance)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-1.5 flex justify-between font-bold text-slate-900 pl-3">
                  <span>Subtotal Beban Pasar</span>
                  <span className="font-mono text-slate-950">{formatRupiah(data?.beban?.pasar?.total)}</span>
                </div>
              </div>

              {/* Beban Pangan */}
              <div className="space-y-1 pl-3 pt-2">
                <h5 className="font-bold text-slate-800 uppercase text-[11px]">B. Beban Ketahanan Pangan (Pakan & Pemeliharaan)</h5>
                <div className="space-y-1 pl-3 divide-y divide-slate-100">
                  {data?.beban?.pangan?.items?.map((b: any) => (
                    <div key={b.id} className="pt-1 flex justify-between text-slate-800">
                      <span>{b.name}</span>
                      <span className="font-mono font-medium text-slate-950">{formatRupiah(b.balance)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-1.5 flex justify-between font-bold text-slate-900 pl-3">
                  <span>Subtotal Beban Ketahanan Pangan</span>
                  <span className="font-mono text-slate-950">{formatRupiah(data?.beban?.pangan?.total)}</span>
                </div>
              </div>

              {/* Total Beban */}
              <div className="pt-2 border-t-2 border-slate-400 flex justify-between font-black text-xs text-slate-950">
                <span className="uppercase">JUMLAH BEBAN OPERASIONAL:</span>
                <span className="font-mono text-rose-950 underline">{formatRupiah(data?.beban?.grandTotal)}</span>
              </div>
            </div>

            {/* LABA / SURPLUS BERSIH (GRAND TOTAL DOUBLE UNDERLINE) */}
            <div className="pt-4 border-t-2 border-b-4 border-double border-slate-950 flex justify-between items-center font-black text-sm text-slate-950">
              <span className="uppercase tracking-wider">LABA (SURPLUS) BERSIH TAHUN BERJALAN:</span>
              <span className="font-mono text-base">{formatRupiah(data?.labaBersih)}</span>
            </div>
          </div>

          {/* Rincian Surplus Per Unit Usaha (Formal Box) */}
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div className="p-3 bg-slate-50 border border-slate-300 rounded-xl text-center">
              <span className="text-slate-600 font-semibold text-[11px] block">Surplus Bersih Unit Pasar Desa:</span>
              <span className="font-mono font-black text-slate-900 text-sm mt-0.5 block">{formatRupiah(data?.labaUnitPasar)}</span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-300 rounded-xl text-center">
              <span className="text-slate-600 font-semibold text-[11px] block">Surplus Bersih Unit Ketahanan Pangan:</span>
              <span className="font-mono font-black text-slate-900 text-sm mt-0.5 block">{formatRupiah(data?.labaUnitPangan)}</span>
            </div>
          </div>

          {/* Signatures */}
          <ReportSignatures org={data?.organization} />
        </div>
      </div>
    </div>
  );
}
