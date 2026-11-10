import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { formatRupiah, formatTanggal } from '../../utils/formatters';
import { AlertTriangle, Phone, Search, Users, Receipt, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

export function ArrearsPage() {
  const [arrears, setArrears] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({ totalDebtors: 0, totalOverdueBills: 0, grandTotalArrears: 0 });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadArrears() {
      try {
        setLoading(true);
        const res = await api.get('/market/arrears');
        setArrears(res.arrears || []);
        setSummary(res.summary || {});
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadArrears();
  }, []);

  const filteredArrears = arrears.filter((a) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      a.merchantName?.toLowerCase().includes(q) ||
      a.unitCode?.toLowerCase().includes(q) ||
      a.merchantCode?.toLowerCase().includes(q)
    );
  });

  const {
    currentPage,
    setCurrentPage,
    paginatedItems: paginatedArrears,
    totalItems,
    pageSize
  } = usePagination(filteredArrears, 50);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Rekap Tunggakan Sewa & Retribusi Pasar</h2>
            <p className="text-xs text-slate-500">
              Monitoring piutang pedagang tertunggak, daftar kios belum lunas, dan prioritas penagihan lapangan.
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-rose-50/70 p-5 rounded-2xl border border-rose-200">
          <p className="text-xs font-semibold text-rose-700">Total Nominal Piutang Tertunggak</p>
          <h3 className="text-2xl font-black text-rose-900 mt-1">{formatRupiah(summary.grandTotalArrears)}</h3>
          <p className="text-[11px] text-rose-600 mt-1">Kewajiban sewa & retribusi jatuh tempo</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <p className="text-xs font-semibold text-slate-500">Jumlah Pedagang Menunggak</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">{summary.totalDebtors} Orang</h3>
          <p className="text-[11px] text-slate-400 mt-1">Dari total 65 pedagang pasar aktif</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <p className="text-xs font-semibold text-slate-500">Lembar Tagihan Jatuh Tempo</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">{summary.totalOverdueBills} Lembar</h3>
          <p className="text-[11px] text-slate-400 mt-1">Tagihan sewa & kebersihan bulanan</p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari pedagang atau kode kios menunggak..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Tempat Usaha</th>
                <th className="py-3 px-4">Pedagang Menunggak</th>
                <th className="py-3 px-4">Kontak / WhatsApp</th>
                <th className="py-3 px-4 text-center">Bulan Tertunggak</th>
                <th className="py-3 px-4">Jatuh Tempo Tertua</th>
                <th className="py-3 px-4 text-right">Total Tunggakan</th>
                <th className="py-3 px-4 text-center">Aksi Penagihan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedArrears.map((a, i) => (
                <tr key={i} className="hover:bg-rose-50/40 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">
                    {a.unitCode || '-'}
                    <span className="text-[10px] text-slate-400 block font-normal">{a.zoneName}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-900">{a.merchantName}</span>
                    <span className="text-[10px] text-slate-400 block">{a.merchantCode}</span>
                  </td>
                  <td className="py-3 px-4">
                    {a.merchantPhone ? (
                      <a
                        href={`https://wa.me/62${a.merchantPhone.replace(/^0/, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-semibold"
                      >
                        <Phone className="w-3 h-3" />
                        {a.merchantPhone}
                      </a>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                      {a.overdueCount} Tagihan
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{formatTanggal(a.oldestDueDate)}</td>
                  <td className="py-3 px-4 text-right font-extrabold text-rose-600 text-sm">
                    {formatRupiah(a.totalArrears)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <Link
                      to={`/market/billing`}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg transition-colors"
                    >
                      Bayarkan <ArrowRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <Pagination
          currentPage={currentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
