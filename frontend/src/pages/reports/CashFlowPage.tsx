import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { formatRupiah } from '../../utils/formatters';
import { Wallet, Printer } from 'lucide-react';
import { ReportHeader } from '../../components/common/ReportHeader';
import { ReportSignatures } from '../../components/common/ReportSignatures';

export function CashFlowPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await api.get('/reports/cash-flow');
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
    return <div className="p-8 text-center text-xs text-slate-500">Memuat Laporan Arus Kas...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar (Hidden on Print) */}
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Laporan Arus Kas</h2>
            <p className="text-xs text-slate-500">
              Arus Masuk & Keluar Kas dari Aktivitas Operasi, Aktivitas Investasi, dan Pendanaan Desa.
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
          title="Laporan Arus Kas (Metode Langsung)"
          subtitle="Aktivitas Operasi Pasar & Pangan, Investasi Sarana, dan Pendanaan Desa"
          periodText="Untuk Periode yang Berakhir pada Tanggal 31 Oktober 2026"
          attachmentNotice="Lampiran III: Dokumen Akuntansi Pokok"
          version={1}
          statusBadge="STATUS: SAH"
          org={data?.organization}
        />

        <div className="space-y-6 text-xs pt-2">
          {/* Formal Cash Flow Table */}
          <div className="border-t border-b border-slate-900 py-4 space-y-5">
            {/* I. AKTIVITAS OPERASI */}
            <div className="space-y-2">
              <div className="font-black text-sm text-slate-950 uppercase flex justify-between border-b pb-1 border-slate-300">
                <span>I. Arus Kas dari Aktivitas Operasi</span>
                <span className="font-mono text-[10px] text-slate-500">Catatan</span>
              </div>
              <div className="space-y-1 pl-3 divide-y divide-slate-100">
                <div className="pt-1 flex justify-between text-slate-800">
                  <span>Penerimaan Kas dari Sewa & Retribusi Pasar Desa</span>
                  <span className="font-mono font-medium text-slate-950">{formatRupiah(data?.operasi?.penerimaanPasar)}</span>
                </div>
                <div className="pt-1 flex justify-between text-slate-800">
                  <span>Penerimaan Kas dari Penjualan Komoditas Pangan</span>
                  <span className="font-mono font-medium text-slate-950">{formatRupiah(data?.operasi?.penerimaanPangan)}</span>
                </div>
                <div className="pt-1 flex justify-between text-rose-950">
                  <span>Pengeluaran Kas untuk Beban Operasional, Pakan & Gaji</span>
                  <span className="font-mono font-medium">({formatRupiah(data?.operasi?.pengeluaranOperasional)})</span>
                </div>
              </div>
              <div className="pt-1.5 border-t border-slate-400 flex justify-between font-bold text-slate-900 pl-3">
                <span>Arus Kas Bersih yang Diperoleh dari Aktivitas Operasi</span>
                <span className="font-mono text-emerald-950 underline">{formatRupiah(data?.operasi?.netKasOperasi)}</span>
              </div>
            </div>

            {/* II. AKTIVITAS INVESTASI */}
            <div className="space-y-2 pt-2">
              <div className="font-black text-sm text-slate-950 uppercase flex justify-between border-b pb-1 border-slate-300">
                <span>II. Arus Kas dari Aktivitas Investasi</span>
                <span className="font-mono text-[10px] text-slate-500">Catatan</span>
              </div>
              <div className="space-y-1 pl-3">
                <div className={`flex justify-between ${data?.investasi?.pengadaanAset > 0 ? 'text-rose-950' : 'text-slate-500 italic'}`}>
                  <span>Pengadaan Aset Tetap, Sarana Bangunan &amp; Peralatan</span>
                  <span className="font-mono font-medium">
                    {data?.investasi?.pengadaanAset > 0
                      ? `(${formatRupiah(data?.investasi?.pengadaanAset)})`
                      : 'Rp 0'}
                  </span>
                </div>
              </div>
              <div className="pt-1.5 border-t border-slate-400 flex justify-between font-bold text-slate-900 pl-3">
                <span>Arus Kas Bersih yang Digunakan untuk Aktivitas Investasi</span>
                <span className="font-mono text-slate-950">{formatRupiah(data?.investasi?.netKasInvestasi || 0)}</span>
              </div>
            </div>

            {/* III. AKTIVITAS PENDANAAN */}
            <div className="space-y-2 pt-2">
              <div className="font-black text-sm text-slate-950 uppercase flex justify-between border-b pb-1 border-slate-300">
                <span>III. Arus Kas dari Aktivitas Pendanaan</span>
                <span className="font-mono text-[10px] text-slate-500">Catatan</span>
              </div>
              <div className="space-y-1 pl-3">
                <div className="flex justify-between text-slate-500 italic">
                  <span>Penerimaan Penyertaan Modal Tambahan Desa (APBDES)</span>
                  <span className="font-mono">Rp 0</span>
                </div>
              </div>
              <div className="pt-1.5 border-t border-slate-400 flex justify-between font-bold text-slate-900 pl-3">
                <span>Arus Kas Bersih yang Diperoleh dari Aktivitas Pendanaan</span>
                <span className="font-mono text-slate-950">Rp 0</span>
              </div>
            </div>

            {/* REKONSILIASI SALDO KAS RESMI */}
            <div className="pt-4 border-t-2 border-slate-900 space-y-1.5">
              <div className="flex justify-between font-bold text-slate-900 text-xs">
                <span>Kenaikan (Penurunan) Bersih Kas dan Setara Kas:</span>
                <span className="font-mono font-extrabold text-emerald-950">{formatRupiah(data?.kenaikanKas)}</span>
              </div>
              <div className="flex justify-between font-medium text-slate-700 text-xs">
                <span>Saldo Kas dan Setara Kas pada Awal Periode:</span>
                <span className="font-mono">{formatRupiah(data?.saldoAwalKas)}</span>
              </div>
              <div className="pt-2 border-t-2 border-b-4 border-double border-slate-950 flex justify-between font-black text-sm text-slate-950">
                <span className="uppercase">SALDO KAS DAN SETARA KAS PADA AKHIR PERIODE:</span>
                <span className="font-mono text-base">{formatRupiah(data?.saldoAkhirKas)}</span>
              </div>
            </div>
          </div>

          {/* Signatures */}
          <ReportSignatures org={data?.organization} />
        </div>
      </div>
    </div>
  );
}
