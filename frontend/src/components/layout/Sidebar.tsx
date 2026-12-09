import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { api } from '../../services/api';
import { 
  LayoutDashboard, 
  Store, 
  MapPin, 
  Users, 
  Receipt, 
  AlertCircle, 
  Sprout, 
  Layers, 
  Fish, 
  BookOpen, 
  FileText, 
  UploadCloud, 
  CheckSquare, 
  ShieldAlert, 
  Settings,
  KeyRound,
  Scale,
  Wallet,
  PieChart,
  ClipboardList,
  FileCheck,
  Award,
  Database,
  Building2,
  Package
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const { user } = useAuth();
  // Nama desa diambil dari data organisasi (v1.4) — bukan lagi hardcoded
  // "Sukamaju" yang salah untuk BUMDesa ini.
  const [villageName, setVillageName] = useState<string | null>(null);

  useEffect(() => {
    api.get('/organization').then((res) => {
      if (res?.organization?.village_name) setVillageName(res.organization.village_name);
    }).catch(() => {});
  }, []);

  const navGroups = [
    {
      title: 'Utama',
      items: [
        { to: '/', label: 'Dashboard Eksekutif', icon: LayoutDashboard }
      ]
    },
    {
      title: 'Manajemen Pasar Desa',
      items: [
        { to: '/market/map', label: 'Denah Pasar Interaktif', icon: MapPin },
        { to: '/market/units', label: 'Tempat Usaha (220 Unit)', icon: Store },
        { to: '/market/merchants', label: 'Daftar Pedagang', icon: Users },
        { to: '/market/billing', label: 'Tagihan & Pembayaran', icon: Receipt },
        { to: '/market/arrears', label: 'Rekap Tunggakan', icon: AlertCircle }
      ]
    },
    {
      title: 'Ketahanan Pangan',
      items: [
        { to: '/food/overview', label: 'Program & Kemitraan', icon: Sprout },
        { to: '/food/livestock', label: 'Peternakan Kambing', icon: Layers },
        { to: '/food/fishery', label: 'Kolam Bioflok Lele', icon: Fish },
        { to: '/food/crops', label: 'Pertanian Padi Organik', icon: Sprout },
        { to: '/food/inventory', label: 'Persediaan & Pakan', icon: ClipboardList },
        { to: '/food/sales', label: 'Penjualan Hasil Panen', icon: Receipt }
      ]
    },
    {
      title: 'Akuntansi & Kas Terpadu',
      items: [
        { to: '/accounting/journals', label: 'Jurnal Umum (Seimbang)', icon: BookOpen },
        { to: '/accounting/ledger', label: 'Buku Besar (General Ledger)', icon: FileText },
        { to: '/accounting/trial-balance', label: 'Neraca Saldo', icon: Scale },
        { to: '/accounting/cash-bank', label: 'Kas Register & Bank', icon: Wallet },
        { to: '/accounting/assets', label: 'Aset Tetap & Penyusutan', icon: Package },
        { to: '/accounting/coa', label: 'Bagan Akun (COA)', icon: Layers },
        { to: '/accounting/business-units', label: 'Unit Usaha BUMDesa', icon: Building2 }
      ]
    },
    {
      title: 'Laporan & CALK',
      items: [
        { to: '/reports/accountability', label: 'Pertanggungjawaban (LPJ)', icon: Award },
        { to: '/reports/balance-sheet', label: 'Posisi Keuangan (Neraca)', icon: Scale },
        { to: '/reports/profit-loss', label: 'Laba Rugi Unit & Gabungan', icon: PieChart },
        { to: '/reports/cash-flow', label: 'Arus Kas', icon: Wallet },
        { to: '/reports/calk', label: 'Catatan Keuangan (CALK)', icon: FileText }
      ]
    },
    {
      title: 'Persuratan & Legalitas',
      items: [
        { to: '/letters', label: 'Persuratan & Perjanjian', icon: FileCheck }
      ]
    },
    {
      title: 'Operasional & Tata Kelola',
      items: [
        { to: '/sync/offline', label: 'Pusat Sinkronisasi Hybrid', icon: UploadCloud },
        { to: '/sync/import', label: 'Impor Data Excel / CSV', icon: UploadCloud },
        { to: '/admin/backup', label: 'Backup & Pemulihan Data', icon: Database },
        { to: '/admin/approvals', label: 'Persetujuan Transaksi', icon: CheckSquare },
        { to: '/admin/audit', label: 'Jejak Audit Sistem', icon: ShieldAlert },
        { to: '/admin/settings', label: 'Pengaturan BUMDesa', icon: Settings },
        { to: '/pengaturan/ganti-password', label: 'Ganti Password', icon: KeyRound }
      ]
    }
  ];

  return (
    <aside className="w-64 h-full bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 select-none">
      {/* Brand Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            SIM BUMDesa
          </h2>
          <p className="text-[11px] text-slate-400">PWA Hybrid{villageName ? ` • Desa ${villageName}` : ''}</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* User profile capsule in sidebar */}
      <div className="px-4 py-3 bg-slate-800/50 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-emerald-700/80 text-white font-semibold text-xs flex items-center justify-center">
            {user?.fullName?.charAt(0) || 'U'}
          </div>
          <div className="truncate">
            <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
            <p className="text-[10px] text-emerald-400 font-medium truncate">{user?.roleDisplayName}</p>
          </div>
        </div>
      </div>

      {/* Nav links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-thin scrollbar-thumb-slate-700">
        {navGroups.map((group, idx) => (
          <div key={idx} className="space-y-1">
            <h3 className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              {group.title}
            </h3>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-emerald-600 text-white font-semibold shadow-sm shadow-emerald-600/30'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        ))}
      </div>

      {/* Bottom Footer Info */}
      <div className="p-3 border-t border-slate-800 text-[10px] text-slate-500 text-center">
        Sistem Manajemen BUMDesa • V1.0 MVP
      </div>
    </aside>
  );
}
