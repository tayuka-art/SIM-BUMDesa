import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '../types';
import { api } from '../services/api';
import { useToast } from './ToastContext';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (username: string, password?: string) => Promise<boolean>;
  logout: () => void;
  switchPersona: (username: string) => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('bumdesa_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { success, error } = useToast();

  useEffect(() => {
    async function loadUser() {
      try {
        const res = await api.get('/auth/me');
        if (res && res.user) {
          setUser(res.user);
        }
      } catch (err) {
        // PERBAIKAN (v1.2): TIDAK ada lagi auto-login sebagai direktur.
        // Sebelumnya, bila /auth/me gagal, aplikasi diam-diam login sebagai
        // 'direktur' tanpa password — itulah sebabnya halaman login tidak
        // pernah muncul. Kini sesi yang tidak valid berarti belum login,
        // dan penjaga route (RequireAuth) mengarahkan pengguna ke /login.
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    loadUser();
  }, []);

  const login = async (username: string, password?: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await api.post('/auth/login', { username, password });
      if (res && res.token && res.user) {
        localStorage.setItem('bumdesa_token', res.token);
        setToken(res.token);
        setUser(res.user);
        success(`Selamat datang, ${res.user.fullName} (${res.user.roleDisplayName})`);
        return true;
      }
      return false;
    } catch (err: any) {
      error(err.message || 'Gagal masuk');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const switchPersona = async (username: string) => {
    setIsLoading(true);
    try {
      const res = await api.post('/auth/login', { username });
      if (res && res.token && res.user) {
        localStorage.setItem('bumdesa_token', res.token);
        setToken(res.token);
        setUser(res.user);
        success(`Beralih ke peran: ${res.user.fullName} (${res.user.roleDisplayName})`);
      }
    } catch (err: any) {
      error(`Gagal beralih persona: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('bumdesa_token');
    setToken(null);
    setUser(null);
    success('Anda telah keluar');
  };

  const hasRole = (...roles: UserRole[]): boolean => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        logout,
        switchPersona,
        hasRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
