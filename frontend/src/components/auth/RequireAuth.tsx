import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Building2 } from 'lucide-react';

/**
 * Penjaga route (v1.2): semua halaman di dalam Layout hanya boleh dibuka
 * bila pengguna sudah login. Sebelumnya tidak ada penjaga sama sekali,
 * sehingga aplikasi langsung membuka Dashboard tanpa login.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-lg animate-pulse">
          <Building2 className="w-6 h-6" />
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Memeriksa sesi login...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
