import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { formatRupiah, formatTanggalLengkap } from '../../utils/formatters';
import { Wallet, Printer, ShieldCheck, Download, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ReportHeader } from '../../components/common/ReportHeader';
import { ReportSignatures } from '../../components/common/ReportSignatures';
import { downloadCsv } from '../../utils/csv';

export function CashFlowPage() {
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
      const res = await api.get(`/reports/cash-flow?year=${y}`);
      setData(res);
      if (res?.period?.year) setYear(String(res.period.year));
    } catch (err: any) {
      console.error(err);
      setLoadError(err.message || 'Gagal memuat Laporan Arus Kas');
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
        report_type: 'arus_kas',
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
    const rows: (string | number)[][] = [
      ['ARUS KAS DARI AKTIVITAS OPERASI', '', ''],
      ['Penerimaan Kas dari Sewa & Retribusi Pasar Desa', data.operasi?.penerimaanPasar || 0, ''],
      ['Penerimaan Kas dari Penjualan Komoditas Pangan', data.operasi?.penerimaanPangan || 0, ''],
      ['Penerimaan Kas Lain-lain', data.operasi?.penerimaanLain || 0, ''],
      ['Pengeluaran Kas untuk Beban Operasional, Pakan & Gaji', -(data.operasi?.pengeluaranOperasional || 0), ''],
      ['Arus Kas Bersih dari Aktivitas Operasi', data.operasi?.netKasOperasi || 0, ''],
      ['ARUS KAS DARI AKTIVITAS INVESTASI', '', ''],
      ['Pengadaan Aset Tetap, Sarana Bangunan & Peralatan', -(data.investasi?.pengadaanAset || 0), ''],
      ['Penjualan Aset', data.investasi?.penjualanAset || 0, ''],
      ['Arus Kas Bersih dari Aktivitas Investasi', data.investasi?.netKasInvestasi || 0, ''],
      ['ARUS KAS DARI AKTIVITAS PENDANAAN', '', ''],
      ['Penerimaan Penyertaan Modal Tambahan Desa (APBDes)', data.pendanaan?.penyertaanModalDesa || 0, ''],
      ['Pembayaran Bagi Hasil / Penarikan Modal', -(data.pendanaan?.pembayaranBagiHasil || 0), ''],
      ['Arus Kas Bersih dari Aktivitas Pendanaan', data.pendanaan?.netKasPendanaan || 0, ''],
      ['Kenaikan (Penurunan) Bersih Kas dan Setara Kas', data.kenaikanKas || 0, ''],
      ['Saldo Kas dan Setara Kas pada Awal Periode', data.saldoAwalKas || 0, ''],
      ['SALDO KAS DAN SETARA KAS PADA AKHIR PERIODE', data.saldoAkhirKas || 0, '']
    ];
    downloadCsv(`arus-kas-${year}.csv`, ['Aktivitas Arus Kas', 'Jumlah (Rp)', 'Catatan'], rows);
  };

  if (loading && !data) {
    return <div className="p-8 text-center text-xs text-slate-500">Memuat Laporan Arus Kas...</div>;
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

  const op = data?.operasi || {};
  const inv = data?.investasi || {};
  const pdn = data?.pendanaan || {};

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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold self-start sm:self-auto"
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

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 max-w-4xl mx-auto space-y-6 print-clean">
        <ReportHeader
          title="Laporan Arus Kas (Metode Langsung)"
          subtitle="Aktivitas Operasi Pasar & Pangan, Investasi Sarana, dan Pendanaan Desa"
          periodText={data?.period?.endDate ? `Untuk Periode yang Berakhir pada Tanggal ${formatTanggalLengkap(data.period.endDate)}` : 'Untuk Periode yang Berakhir pada Tanggal 31 Desember 2026'}
          attachmentNotice="Lampiran III: Dokumen Akuntansi Pokok"
          version={data?.meta?.version_number || 1}
          statusBadge={data?.meta?.status ? `STATUS: ${data.meta.status.toUpperCase()}` : undefined}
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
                  <span className="font-mono font-medium text-slate-950">{formatRupiah(op.penerimaanPasar)}</span>
                </div>
                <div className="pt-1 flex justify-between text-slate-800">
                  <span>Penerimaan Kas dari Penjualan Komoditas Pangan</span>
                  <span className="font-mono font-medium text-slate-950">{formatRupiah(op.penerimaanPangan)}</span>
                </div>
                {(op.penerimaanLain || 0) !== 0 && (
                  <div className="pt-1 flex justify-between text-slate-800">
                    <span>Penerimaan Kas Lain-lain</span>
                    <span className="font-mono font-medium text-slate-950">{formatRupiah(op.penerimaanLain)}</span>
                  </div>
                )}
                <div className="pt-1 flex justify-between text-rose-950">
                  <span>Pengeluaran Kas untuk Beban Operasional, Pakan & Gaji</span>
                  <span className="font-mono font-medium">({formatRupiah(op.pengeluaranOperasional)})</span>
                </div>
              </div>
              <div className="pt-1.5 border-t border-slate-400 flex justify-between font-bold text-slate-900 pl-3">
                <span>Arus Kas Bersih yang Diperoleh dari Aktivitas Operasi</span>
                <span className="font-mono text-emerald-950 underline">{formatRupiah(op.netKasOperasi)}</span>
              </div>
            </div>

            {/* II. AKTIVITAS INVESTASI */}
            <div className="space-y-2 pt-2">
              <div className="font-black text-sm text-slate-950 uppercase flex justify-between border-b pb-1 border-slate-300">
                <span>II. Arus Kas dari Aktivitas Investasi</span>
                <span className="font-mono text-[10px] text-slate-500">Catatan</span>
              </div>
              <div className="space-y-1 pl-3 divide-y divide-slate-100">
                <div className={`pt-1 flex justify-between ${inv.pengadaanAset > 0 ? 'text-rose-950' : 'text-slate-500 italic'}`}>
                  <span>Pengadaan Aset Tetap, Sarana Bangunan &amp; Peralatan</span>
                  <span className="font-mono font-medium">
                    {inv.pengadaanAset > 0
                      ? `(${formatRupiah(inv.pengadaanAset)})`
                      : 'Rp 0'}
                  </span>
                </div>
                {(inv.penjualanAset || 0) !== 0 && (
                  <div className="pt-1 flex justify-between text-slate-800">
                    <span>Penjualan Aset</span>
                    <span className="font-mono font-medium text-slate-950">{formatRupiah(inv.penjualanAset)}</span>
                  </div>
                )}
              </div>
              <div className="pt-1.5 border-t border-slate-400 flex justify-between font-bold text-slate-900 pl-3">
                <span>Arus Kas Bersih yang Digunakan untuk Aktivitas Investasi</span>
                <span className="font-mono text-slate-950">{formatRupiah(inv.netKasInvestasi || 0)}</span>
              </div>
            </div>

            {/* III. AKTIVITAS PENDANAAN */}
            <div className="space-y-2 pt-2">
              <div className="font-black text-sm text-slate-950 uppercase flex justify-between border-b pb-1 border-slate-300">
                <span>III. Arus Kas dari Aktivitas Pendanaan</span>
                <span className="font-mono text-[10px] text-slate-500">Catatan</span>
              </div>
              <div className="space-y-1 pl-3 divide-y divide-slate-100">
                <div className={`pt-1 flex justify-between ${pdn.penyertaanModalDesa > 0 ? 'text-slate-800' : 'text-slate-500 italic'}`}>
                  <span>Penerimaan Penyertaan Modal Tambahan Desa (APBDes)</span>
                  <span className="font-mono font-medium">{formatRupiah(pdn.penyertaanModalDesa || 0)}</span>
                </div>
                {(pdn.pembayaranBagiHasil || 0) !== 0 && (
                  <div className="pt-1 flex justify-between text-rose-950">
                    <span>Pembayaran Bagi Hasil / Penarikan Modal</span>
                    <span className="font-mono font-medium">({formatRupiah(pdn.pembayaranBagiHasil)})</span>
                  </div>
                )}
              </div>
              <div className="pt-1.5 border-t border-slate-400 flex justify-between font-bold text-slate-900 pl-3">
                <span>Arus Kas Bersih yang Diperoleh dari Aktivitas Pendanaan</span>
                <span className="font-mono text-slate-950">{formatRupiah(pdn.netKasPendanaan || 0)}</span>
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
              {data && (
                <div className={`mt-2 p-2.5 rounded-xl border text-center text-[11px] font-bold ${
                  data.reconciled
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}>
                  {data.reconciled
                    ? '✓ REKONSILIASI SEIMBANG: OPERASI + INVESTASI + PENDANAAN = KENAIKAN KAS; SALDO AWAL + KENAIKAN = SALDO AKHIR'
                    : 'PERINGATAN: KETIGA SEKSI TIDAK MENJELASKAN PERUBAHAN SALDO KAS'}
                </div>
              )}
            </div>
          </div>

          {/* Rincian Saldo Kas & Bank */}
          {data?.rincianKasBank?.length > 0 && (
            <div className="pt-1">
              <h4 className="font-bold text-slate-900 text-xs uppercase mb-2">Rincian Saldo Kas & Bank (Akhir Periode)</h4>
              <div className="space-y-1 divide-y divide-slate-100">
                {data.rincianKasBank.map((k: any) => (
                  <div key={k.code} className="pt-1 flex justify-between text-slate-800">
                    <span>{k.code} — {k.name}</span>
                    <span className="font-mono font-medium text-slate-950">{formatRupiah(k.balance)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Signatures */}
          <ReportSignatures
            dateText={data?.period?.endDate ? formatTanggalLengkap(data.period.endDate) : undefined}
            documentHash={data?.documentHash}
            org={data?.organization}
          />
        </div>
      </div>
    </div>
  );
}
