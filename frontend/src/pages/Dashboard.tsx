import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatRupiah, formatTanggal, getStatusBadgeClass } from '../utils/formatters';
import { StatCard } from '../components/common/StatCard';
import { 
  Building2, 
  Store, 
  Sprout, 
  Scale, 
  ArrowUpRight, 
  DollarSign, 
  Users, 
  FileText, 
  CheckCircle2, 
  AlertCircle,
  TrendingUp,
  Receipt,
  Layers,
  MapPin,
  Clock,
  FileCheck
} from 'lucide-react';
import { Link } from 'react-router-dom';

export function Dashboard() {
  const { user } = useAuth();
  const [marketStats, setMarketStats] = useState<any>(null);
  const [accountingStats, setAccountingStats] = useState<any>(null);
  const [foodStats, setFoodStats] = useState<any>(null);
  const [recentJournals, setRecentJournals] = useState<any[]>([]);
  const [recentAudit, setRecentAudit] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const [mStats, aStats, fStats, jRes, audRes] = await Promise.all([
          api.get('/market/stats'),
          api.get('/accounting/stats'),
          api.get('/food/stats'),
          api.get('/accounting/journals?limit=5'),
          api.get('/audit?limit=6')
        ]);
        setMarketStats(mStats);
        setAccountingStats(aStats);
        setFoodStats(fStats);
        setRecentJournals(jRes.entries || []);
        setRecentAudit(audRes.logs || []);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white/10 to-transparent pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/15 backdrop-blur-md rounded-full text-xs font-semibold mb-3">
            <Building2 className="w-3.5 h-3.5" />
            <span>BUMDesa Maju Bersama Sejahtera • Sukamaju</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Selamat Datang, {user?.fullName}
          </h2>
          <p className="text-emerald-100 text-xs sm:text-sm mt-1.5 leading-relaxed">
            Sistem Terpadu Pasar Desa (220 Kios/Los/Lapak), Sentra Ketahanan Pangan Ternak & Tani, serta Akuntansi SAK Entitas Privat tervalidasi seimbang.
          </p>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              to="/market/map"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-emerald-900 rounded-xl text-xs font-bold hover:bg-emerald-50 transition-colors shadow-sm"
            >
              <MapPin className="w-4 h-4 text-emerald-700" />
              Buka Denah Pasar
            </Link>
            <Link
              to="/reports/calk"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition-colors backdrop-blur-sm border border-white/20"
            >
              <FileText className="w-4 h-4" />
              Laporan CALK BUMDesa
            </Link>
            <Link
              to="/letters"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition-colors backdrop-blur-sm border border-white/20"
            >
              <FileCheck className="w-4 h-4 text-emerald-300" />
              Persuratan & Perjanjian
            </Link>
          </div>
        </div>
      </div>

      {/* Top 4 KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Aset BUMDesa"
          value={formatRupiah(accountingStats?.totalAset)}
          subtitle="Aset Lancar, Kas & Gedung Pasar"
          icon={Building2}
          color="emerald"
          badge="Konsolidasi"
        />
        <StatCard
          title="Laba Bersih Berjalan"
          value={formatRupiah(accountingStats?.labaBersih)}
          subtitle="Total Pendapatan - Beban Operasional"
          icon={TrendingUp}
          color="blue"
          badge="+ Margin Sehat"
        />
        <StatCard
          title="Okupansi Pasar"
          value={`${marketStats?.occupancyRate}%`}
          subtitle={`${marketStats?.occupiedUnits} terisi dari ${marketStats?.totalUnits} tempat`}
          icon={Store}
          color="amber"
          badge="151-500 Kios"
        />
        <StatCard
          title="Ketahanan Pangan"
          value={`${foodStats?.livestock?.totalCount || 0} Ekor`}
          subtitle={`Kambing Etawa • ${foodStats?.fishery?.totalFish || 0} Bibit Lele`}
          icon={Sprout}
          color="purple"
          badge="Kemitraan Desa"
        />
      </div>

      {/* Grid: Unit Pasar & Unit Ketahanan Pangan Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Module 1: Manajemen Pasar Desa */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Unit Pengelola Pasar Desa</h3>
                  <p className="text-xs text-slate-500">220 Kios, Los & Lapak • 4 Zona Terpadu</p>
                </div>
              </div>
              <Link
                to="/market/map"
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
              >
                Denah SVG <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Market metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
              <div className="p-3 bg-slate-50 rounded-xl text-center">
                <p className="text-[11px] text-slate-500 font-medium">Terisi Aktif</p>
                <p className="text-base font-bold text-emerald-700 mt-0.5">{marketStats?.occupiedUnits}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl text-center">
                <p className="text-[11px] text-slate-500 font-medium">Tersedia Kosong</p>
                <p className="text-base font-bold text-sky-700 mt-0.5">{marketStats?.availableUnits}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl text-center">
                <p className="text-[11px] text-slate-500 font-medium">Menunggak</p>
                <p className="text-base font-bold text-rose-600 mt-0.5">{marketStats?.overdueUnits}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl text-center">
                <p className="text-[11px] text-slate-500 font-medium">Pedagang</p>
                <p className="text-base font-bold text-slate-800 mt-0.5">{marketStats?.totalMerchants}</p>
              </div>
            </div>

            <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100 flex items-center justify-between text-xs">
              <div>
                <p className="text-slate-600 font-medium">Total Penerimaan Sewa Terkumpul</p>
                <p className="text-base font-extrabold text-emerald-800 mt-0.5">
                  {formatRupiah(marketStats?.totalCollected)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-slate-500 font-medium">Sisa Tunggakan</p>
                <p className="text-sm font-bold text-rose-600 mt-0.5">
                  {formatRupiah(marketStats?.totalArrears)}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">Pola bayar: Tunai, Transfer & QRIS</span>
            <Link
              to="/market/billing"
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors"
            >
              Catat Pembayaran
            </Link>
          </div>
        </div>

        {/* Module 2: Sentra Ketahanan Pangan */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-100">
                  <Sprout className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Unit Ketahanan Pangan Terpadu</h3>
                  <p className="text-xs text-slate-500">Peternakan Kambing • Bioflok Lele • Padi Organik</p>
                </div>
              </div>
              <Link
                to="/food/overview"
                className="text-xs font-bold text-purple-700 hover:text-purple-800 flex items-center gap-1"
              >
                Rincian <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Food metrics */}
            <div className="grid grid-cols-3 gap-3 my-5">
              <div className="p-3 bg-slate-50 rounded-xl text-center">
                <p className="text-[11px] text-slate-500 font-medium">Populasi Kambing</p>
                <p className="text-base font-bold text-purple-700 mt-0.5">{foodStats?.livestock?.totalCount} Ekor</p>
                <span className="text-[10px] text-emerald-600 font-semibold">+{foodStats?.livestock?.births} Lahir</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl text-center">
                <p className="text-[11px] text-slate-500 font-medium">Kolam Bioflok</p>
                <p className="text-base font-bold text-purple-700 mt-0.5">{foodStats?.fishery?.activePonds} Kolam</p>
                <span className="text-[10px] text-slate-500">{foodStats?.fishery?.totalFish} Ekor</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl text-center">
                <p className="text-[11px] text-slate-500 font-medium">Mitra Tani/Ternak</p>
                <p className="text-base font-bold text-purple-700 mt-0.5">{foodStats?.totalPartners} Kelompok</p>
                <span className="text-[10px] text-slate-500">{foodStats?.totalPartnerMembers} Anggota</span>
              </div>
            </div>

            <div className="p-4 bg-purple-50/50 rounded-xl border border-purple-100 flex items-center justify-between text-xs">
              <div>
                <p className="text-slate-600 font-medium">Nilai Persediaan Pakan & Panen</p>
                <p className="text-base font-extrabold text-purple-900 mt-0.5">
                  {formatRupiah(foodStats?.inventoryValue)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-slate-500 font-medium">Penjualan Hasil Panen</p>
                <p className="text-sm font-bold text-emerald-700 mt-0.5">
                  {formatRupiah(foodStats?.totalSales)}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">Mortalitas ternak: {foodStats?.livestock?.mortalityRate}% (Sangat Rendah)</span>
            <Link
              to="/food/livestock"
              className="px-3.5 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-semibold transition-colors"
            >
              Catatan Ternak
            </Link>
          </div>
        </div>
      </div>

      {/* Grid: Jurnal Keuangan Terpadu & Jejak Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Jurnal Terakhir */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Jurnal Akuntansi Terakhir</h3>
                <p className="text-xs text-slate-500">Pencatatan Berpasangan (Debit = Kredit Seimbang)</p>
              </div>
            </div>
            <Link
              to="/accounting/journals"
              className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
            >
              Lihat Semua <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200/60">
                <tr>
                  <th className="py-2.5 px-3">No. Jurnal</th>
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-3">Keterangan Transaksi</th>
                  <th className="py-2.5 px-3 text-right">Total Debit/Kredit</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentJournals.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 font-bold text-slate-900">{j.journal_number}</td>
                    <td className="py-3 px-3 text-slate-600">{formatTanggal(j.journal_date)}</td>
                    <td className="py-3 px-3 text-slate-700 max-w-xs truncate">{j.description}</td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">{formatRupiah(j.totalDebit)}</td>
                    <td className="py-3 px-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(j.status)}`}>
                        {j.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audit Log Terakhir */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-bold text-slate-900">Jejak Audit Aktivitas</h3>
            </div>
            <Link to="/admin/audit" className="text-xs font-semibold text-slate-500 hover:text-slate-800">
              Detail
            </Link>
          </div>

          <div className="space-y-3.5">
            {recentAudit.map((a) => (
              <div key={a.id} className="flex items-start gap-2.5 text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0"></span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 leading-tight truncate">{a.details}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {a.actorName || 'Sistem'} • {formatTanggal(a.occurred_at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
