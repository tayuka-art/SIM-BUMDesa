import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { PageHelpButton } from '../common/InfoButton';
import { 
  Building2, 
  Wifi, 
  WifiOff, 
  UserCircle2, 
  ChevronDown, 
  LogOut, 
  ShieldCheck, 
  RefreshCw,
  Bell,
  Sparkles,
  Sun,
  Moon,
  Palette,
  KeyRound
} from 'lucide-react';

export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, switchPersona, logout } = useAuth();
  const { isOnline, pendingCount } = useOfflineSync();
  const { themeMode, toggleThemeMode, themeColor, setThemeColor, availableColors } = useTheme();
  
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);
  const [showPaletteMenu, setShowPaletteMenu] = useState(false);
  const [orgData, setOrgData] = useState<any>(null);

  useEffect(() => {
    api.get('/organization').then(res => {
      if (res?.organization) {
        setOrgData(res.organization);
      }
    }).catch(() => {});
  }, []);

  const personas = [
    { username: 'direktur', label: 'Direktur BUMDesa', name: 'H. Rahmat Hidayat', role: 'Monitoring, Laporan & Pengesahan' },
    { username: 'bendahara', label: 'Bendahara / Akuntan', name: 'Siti Nurhaliza, S.Ak.', role: 'Jurnal, Buku Besar, Kas & CALK' },
    { username: 'petugas_pasar', label: 'Petugas Pasar Desa', name: 'Joko Prasetyo', role: 'Input Pedagang, Kios & Tagihan' },
    { username: 'pengelola_pangan', label: 'Pengelola Pangan', name: 'Wayan Sukarta', role: 'Ternak, Kolam, Tani & Panen' },
    { username: 'pengawas', label: 'Pengawas BUMDesa', name: 'Drs. Suparno, M.M.', role: 'Pemeriksaan Audit & Kepatuhan' },
    { username: 'admin', label: 'Administrator Sistem', name: 'Bambang Sutrisno', role: 'Kelola Akun, Backup & Teknis' }
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="flex items-center justify-between px-4 lg:px-6 h-16">
        {/* Left: Mobile hamburger & Organization title */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Buka Menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="flex items-center gap-2.5">
            {orgData?.logo_bumdes_url ? (
              <img 
                src={orgData.logo_bumdes_url} 
                className="w-10 h-10 object-contain rounded-xl p-0.5 bg-white shadow-sm border border-slate-200" 
                alt="Logo BUMDesa" 
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-white shadow-md shadow-emerald-600/20">
                <Building2 className="w-5 h-5" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900 leading-tight">
                  {orgData?.name || 'BUMDesa Maju Bersama'}
                </h1>
                <span className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-semibold bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200">
                  V1.0 MVP
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Desa {orgData?.village_name || 'Sukamaju'}, {orgData?.regency_name || 'Kab. Banyumas'} • Terpadu & Terintegrasi
              </p>
            </div>
          </div>
        </div>

        {/* Right: Page help, Theme Palette, Light/Dark, Online status, Persona switcher */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Tombol "i" panduan halaman (v1.4.4) */}
          <PageHelpButton />

          {/* Theme Palette Switcher */}
          <div className="relative">
            <button
              onClick={() => setShowPaletteMenu(!showPaletteMenu)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors border border-slate-200 dark:border-slate-700 flex items-center gap-1.5"
              title="Pengaturan Warna Tema Estetik"
            >
              <Palette className="w-4 h-4" style={{ color: availableColors.find(c => c.id === themeColor)?.primary || '#059669' }} />
              <span className="w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-slate-900" style={{ backgroundColor: availableColors.find(c => c.id === themeColor)?.primary }} />
            </button>

            {showPaletteMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="pb-2 border-b border-slate-100 dark:border-slate-700 mb-2">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">Palet Warna Aplikasi</h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">Pilih nuansa aksen tampilan BUMDesa</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {availableColors.map(c => (
                    <button
                      key={c.id}
                      onClick={() => {
                        setThemeColor(c.id);
                        setShowPaletteMenu(false);
                      }}
                      className={`p-2 rounded-xl text-left border text-[11px] font-bold flex items-center gap-2 transition-all ${
                        themeColor === c.id
                          ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-700 shadow-sm ring-1 ring-slate-900/10'
                          : 'border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full flex-shrink-0 shadow-sm flex items-center justify-center text-white text-[9px] font-black" style={{ backgroundColor: c.primary }}>
                        {themeColor === c.id && '✓'}
                      </span>
                      <span className="truncate">{c.name.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Light / Dark Mode Toggle */}
          <button
            onClick={toggleThemeMode}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors border border-slate-200 dark:border-slate-700 flex items-center justify-center"
            title={themeMode === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
          >
            {themeMode === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 animate-in spin-in-180 duration-200" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700 animate-in spin-in-180 duration-200" />
            )}
          </button>

          {/* Online/Offline Badge */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
            isOnline 
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
              : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}>
            {isOnline ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="hidden sm:inline">Online Terhubung</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-600" />
                <span>Offline ({pendingCount})</span>
              </>
            )}
          </div>

          {/* Persona Switcher Dropdown (Allows switching user persona on the fly as per blueprint) */}
          <div className="relative">
            <button
              onClick={() => setShowPersonaMenu(!showPersonaMenu)}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors border border-slate-200 dark:border-slate-700"
              title="Ganti Peran Pengguna (Persona)"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden md:inline font-semibold text-slate-900 dark:text-white">{user?.roleDisplayName}</span>
              <span className="md:hidden">{user?.role}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            </button>

            {showPersonaMenu && (
              <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700 mb-1">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Beralih Peran (User Persona)</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Uji coba alur kerja sesuai peran pengguna</p>
                </div>
                <div className="space-y-1">
                  {personas.map((p) => {
                    const isCurrent = user?.username === p.username;
                    return (
                      <button
                        key={p.username}
                        onClick={() => {
                          switchPersona(p.username);
                          setShowPersonaMenu(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors flex items-start gap-2.5 ${
                          isCurrent
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <UserCircle2 className={`w-4 h-4 mt-0.5 flex-shrink-0 ${isCurrent ? 'text-emerald-600' : 'text-slate-400'}`} />
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{p.label}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{p.name} • {p.role}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                  <Link
                    to="/pengaturan/ganti-password"
                    onClick={() => setShowPersonaMenu(false)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 font-medium transition-colors"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>Ganti Password</span>
                  </Link>
                  <button
                    onClick={logout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-medium transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar dari Aplikasi</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
