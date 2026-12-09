import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Building2, ArrowRight, Sparkles, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';

export function Login() {
  // v1.2: username & password SELALU kosong saat halaman dibuka.
  // Sebelumnya password demo 'bumdesa123' sudah terisi dan tombol peran
  // langsung login tanpa mengetik apa pun — celah yang sama dengan
  // masalah keamanan yang diperbaiki di v1.1.
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login, user, isLoading } = useAuth();
  const navigate = useNavigate();
  const passwordRef = useRef<HTMLInputElement>(null);

  // Bila sudah login (mis. membuka /login manual), langsung ke Dashboard.
  useEffect(() => {
    if (!isLoading && user) {
      navigate('/', { replace: true });
    }
  }, [user, isLoading, navigate]);

  const personas = [
    { username: 'direktur', label: 'Direktur BUMDesa', name: 'H. Rahmat Hidayat', desc: 'Pemantauan unit, kinerja & pengesahan laporan' },
    { username: 'bendahara', label: 'Bendahara / Akuntan', name: 'Siti Nurhaliza, S.Ak.', desc: 'Jurnal ganda, buku besar, neraca saldo & CALK' },
    { username: 'petugas_pasar', label: 'Petugas Pasar Lapangan', name: 'Joko Prasetyo', desc: 'Denah pasar, input sewa & retribusi via HP' },
    { username: 'pengelola_pangan', label: 'Pengelola Ketahanan Pangan', name: 'Wayan Sukarta', desc: 'Catatan ternak, pakan, bibit lele & panen' },
    { username: 'pengawas', label: 'Badan Pengawas Desa', name: 'Drs. Suparno, M.M.', desc: 'Pemeriksaan audit log & kepatuhan' },
    { username: 'admin', label: 'Administrator Sistem', name: 'Bambang Sutrisno', desc: 'Konfigurasi teknis, user & integrasi' }
  ];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!username.trim() || !password) {
      setErrorMessage('Username dan password wajib diisi.');
      return;
    }
    setIsSubmitting(true);
    const ok = await login(username.trim(), password);
    setIsSubmitting(false);
    if (ok) {
      navigate('/');
    } else {
      setErrorMessage('Username atau password tidak sesuai. Periksa kembali lalu coba lagi.');
    }
  };

  // Tombol peran kini HANYA mengisi username, lalu fokus ke kolom password.
  // Pengguna tetap harus mengetik passwordnya sendiri — tidak ada lagi
  // login sekali klik dengan password demo.
  const handleSelectPersona = (uname: string) => {
    setUsername(uname);
    setPassword('');
    setErrorMessage('');
    passwordRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4 relative overflow-hidden font-sans">
      {/* Background Decorative Rings */}
      <div className="absolute w-[800px] h-[800px] bg-emerald-600/10 rounded-full blur-3xl pointer-events-none -top-40 -left-40" />
      <div className="absolute w-[600px] h-[600px] bg-teal-600/10 rounded-full blur-3xl pointer-events-none -bottom-40 -right-40" />

      <div className="max-w-md w-full space-y-6 relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white mx-auto shadow-xl shadow-emerald-500/20">
            <Building2 className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">Sistem Manajemen BUMDesa</h1>
          <p className="text-xs text-slate-400">
            Aplikasi Terpadu Pasar Desa, Ketahanan Pangan & Akuntansi • V1.0 MVP
          </p>
        </div>

        {/* Login Form Box */}
        <div className="bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-700/40">
          <form onSubmit={handleLogin} className="space-y-4 text-xs" noValidate>
            <div>
              <label htmlFor="login-username" className="block font-bold text-slate-700 mb-1">Username Pengguna</label>
              <input
                id="login-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="mis. direktur"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block font-bold text-slate-700 mb-1">Kata Sandi (Password)</label>
              <div className="relative">
                <input
                  id="login-password"
                  ref={passwordRef}
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password Anda"
                  className="w-full px-3.5 py-2.5 pr-11 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-3 py-2.5 text-xs font-medium">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-px" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60 text-sm"
            >
              <Lock className="w-4 h-4" />
              {isSubmitting ? 'Memproses Masuk...' : 'Masuk ke Sistem'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Persona Picker: hanya mengisi username */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-400 mb-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Pilih Peran (lalu ketik password):
              </p>
            </div>
            <p className="text-[11px] text-slate-500 mb-3">
              Mengetuk peran hanya mengisi username. Password tetap harus diketik sendiri.
            </p>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {personas.map((p) => (
                <button
                  key={p.username}
                  type="button"
                  onClick={() => handleSelectPersona(p.username)}
                  className={`p-2.5 rounded-xl border transition-colors text-left flex flex-col justify-between ${
                    username === p.username
                      ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-400'
                      : 'border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300'
                  }`}
                >
                  <span className="font-bold text-slate-900 truncate">{p.label}</span>
                  <span className="text-[10px] text-slate-500 truncate">{p.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500">
          Sesuai PP No. 11 Tahun 2021 & SAK Entitas Privat • BUMDesa Sukamaju
        </p>
      </div>
    </div>
  );
}
