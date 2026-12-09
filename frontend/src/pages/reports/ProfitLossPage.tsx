import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { formatRupiah, formatTanggalLengkap } from '../../utils/formatters';
import { PieChart, Printer, ShieldCheck, Download, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ReportHeader } from '../../components/common/ReportHeader';
import { ReportSignatures } from '../../components/common/ReportSignatures';
import { downloadCsv } from '../../utils/csv';

export function ProfitLossPage() {
  const [data, setData] = useState<any>(null);
  const [units, setUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [year, setYear] = useState('2026');
  const { user } = useAuth();
  const { success, error } = useToast();

  const loadData = async (y: string) => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await api.get(`/reports/profit-loss?year=${y}`);
      setData(res);
      if (res?.period?.year) setYear(String(res.period.year));
      if (res?.period?.startDate && res?.period?.endDate) {
        try {
          const up = await api.get(`/reports/unit-performance?start_date=${res.period.startDate}&end_date=${res.period.endDate}`);
          setUnits(up.units || []);
        } catch {
          setUnits([]);
        }
      }
    } catch (err: any) {
      console.error(err);
      setLoadError(err.message || 'Gagal memuat Laporan Laba Rugi');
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
        report_type: 'laba_rugi',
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
      (items || []).forEach((a: any) => rows.push([`${a.code} ${a.name}`, a.balance, '']));
    };
    pushItems('PENDAPATAN - UNIT PASAR', data.pendapatan?.pasar?.items);
    rows.push(['Subtotal Pendapatan Pasar', data.pendapatan?.pasar?.total || 0, '']);
    pushItems('PENDAPATAN - UNIT PANGAN', data.pendapatan?.pangan?.items);
    rows.push(['Subtotal Pendapatan Pangan', data.pendapatan?.pangan?.total || 0, '']);
    pushItems('PENDAPATAN LAIN-LAIN', data.pendapatan?.lain?.items);
    rows.push(['Subtotal Pendapatan Lain-lain', data.pendapatan?.lain?.total || 0, '']);
    rows.push(['JUMLAH PENDAPATAN', data.pendapatan?.grandTotal || 0, '']);
    pushItems('BEBAN - UNIT PASAR', data.beban?.pasar?.items);
    rows.push(['Subtotal Beban Pasar', data.beban?.pasar?.total || 0, '']);
    pushItems('BEBAN - UNIT PANGAN', data.beban?.pangan?.items);
    rows.push(['Subtotal Beban Pangan', data.beban?.pangan?.total || 0, '']);
    pushItems('BEBAN UMUM & ADMINISTRASI', data.beban?.umum?.items);
    rows.push(['Subtotal Beban Umum', data.beban?.umum?.total || 0, '']);
    rows.push(['JUMLAH BEBAN', data.beban?.grandTotal || 0, '']);
    rows.push(['LABA (SURPLUS) BERSIH', data.labaBersih || 0, '']);
    downloadCsv(`laba-rugi-${year}.csv`, ['Pos Akun', 'Saldo (Rp)', 'Catatan'], rows);
  };

  if (loading && !data) {
    return <div className="p-8 text-center text-xs text-slate-500">Memuat Laporan Laba Rugi...</div>;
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

  const showPendapatanLain = (data?.pendapatan?.lain?.items?.length || 0) > 0 || (data?.pendapatan?.lain?.total || 0) !== 0;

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
          title="Laporan Laba Rugi Komprehensif"
          subtitle="Konsolidasi Hasil Usaha Unit Pengelola Pasar & Unit Ketahanan Pangan"
          periodText={data?.period?.rangeLabel ? `Untuk Periode yang Berakhir pada Tanggal ${data?.period?.endDate ? formatTanggalLengkap(data.period.endDate) : ''}` : 'Untuk Periode yang Berakhir pada Tanggal 31 Desember 2026'}
          attachmentNotice="Lampiran II: Dokumen Akuntansi Pokok"
          version={data?.meta?.version_number || 1}
          statusBadge={data?.meta?.status ? `STATUS: ${data.meta.status.toUpperCase()}` : undefined}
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

              {/* Pendapatan Lain-lain (v1.4: sebelumnya tidak ditampilkan) */}
              {showPendapatanLain && (
                <div className="space-y-1 pl-3 pt-2">
                  <h5 className="font-bold text-slate-800 uppercase text-[11px]">C. Pendapatan Lain-lain</h5>
                  <div className="space-y-1 pl-3 divide-y divide-slate-100">
                    {data?.pendapatan?.lain?.items?.map((p: any) => (
                      <div key={p.id} className="pt-1 flex justify-between text-slate-800">
                        <span>{p.name}</span>
                        <span className="font-mono font-medium text-slate-950">{formatRupiah(p.balance)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-1.5 flex justify-between font-bold text-slate-900 pl-3">
                    <span>Subtotal Pendapatan Lain-lain</span>
                    <span className="font-mono text-slate-950">{formatRupiah(data?.pendapatan?.lain?.total)}</span>
                  </div>
                </div>
              )}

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

              {/* Beban Umum (v1.4: sebelumnya tidak ditampilkan, Rp 29.377.000 hilang) */}
              <div className="space-y-1 pl-3 pt-2">
                <h5 className="font-bold text-slate-800 uppercase text-[11px]">C. Beban Umum & Administrasi (Honorarium, Penyusutan, Bagi Hasil)</h5>
                <div className="space-y-1 pl-3 divide-y divide-slate-100">
                  {data?.beban?.umum?.items?.length > 0 ? (
                    data.beban.umum.items.map((b: any) => (
                      <div key={b.id} className="pt-1 flex justify-between text-slate-800">
                        <span>{b.name}</span>
                        <span className="font-mono font-medium text-slate-950">{formatRupiah(b.balance)}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-500 italic py-1">Nihil</p>
                  )}
                </div>
                <div className="pt-1.5 flex justify-between font-bold text-slate-900 pl-3">
                  <span>Subtotal Beban Umum</span>
                  <span className="font-mono text-slate-950">{formatRupiah(data?.beban?.umum?.total)}</span>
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
          <p className="text-[10px] text-slate-500 text-center">
            Selisih antara jumlah surplus unit dengan laba bersih adalah beban umum & administrasi yang tidak dibebankan ke unit tertentu.
          </p>

          {/* Perbandingan Kinerja Antar Unit (v1.4: endpoint unit-performance dipakai) */}
          {units.length > 0 && (
            <div className="pt-2">
              <h4 className="font-bold text-slate-900 text-xs uppercase mb-2">Perbandingan Kinerja Antar Unit</h4>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Unit Usaha</th>
                      <th className="py-2 px-3 text-right">Pendapatan (Rp)</th>
                      <th className="py-2 px-3 text-right">Beban (Rp)</th>
                      <th className="py-2 px-3 text-right">Laba (Rp)</th>
                      <th className="py-2 px-3 text-right">Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {units.map((u: any) => (
                      <tr key={u.id}>
                        <td className="py-2 px-3 font-semibold text-slate-900">{u.name}</td>
                        <td className="py-2 px-3 text-right font-mono">{formatRupiah(u.revenue)}</td>
                        <td className="py-2 px-3 text-right font-mono">{formatRupiah(u.expense)}</td>
                        <td className="py-2 px-3 text-right font-mono font-bold">{formatRupiah(u.profit)}</td>
                        <td className="py-2 px-3 text-right font-mono">{u.netMarginPercent}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
