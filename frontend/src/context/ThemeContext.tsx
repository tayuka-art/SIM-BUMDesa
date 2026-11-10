import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

export type ThemeMode = 'light' | 'dark';

export interface ThemeColorPreset {
  id: string;
  name: string;
  label: string;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  ring: string;
  gradient: string;
  accentBadge: string;
}

export const THEME_COLOR_PRESETS: ThemeColorPreset[] = [
  {
    id: 'emerald',
    name: 'Hijau Zamrud Desa',
    label: 'Alami, Segar & Ketahanan Pangan',
    primary: '#059669', // emerald-600
    primaryDark: '#047857', // emerald-700
    primaryLight: '#ecfdf5', // emerald-50
    ring: 'ring-emerald-500',
    gradient: 'from-emerald-600 to-teal-700',
    accentBadge: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  {
    id: 'indigo',
    name: 'Royal Indigo Estetik',
    label: 'Modern, Mewah & Berkelas',
    primary: '#4f46e5', // indigo-600
    primaryDark: '#4338ca', // indigo-700
    primaryLight: '#eef2ff', // indigo-50
    ring: 'ring-indigo-500',
    gradient: 'from-indigo-600 to-purple-700',
    accentBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200'
  },
  {
    id: 'blue',
    name: 'Banyumas Ocean Blue',
    label: 'Tenang, Transparan & Akuntabel',
    primary: '#2563eb', // blue-600
    primaryDark: '#1d4ed8', // blue-700
    primaryLight: '#eff6ff', // blue-50
    ring: 'ring-blue-500',
    gradient: 'from-blue-600 to-cyan-700',
    accentBadge: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  {
    id: 'teal',
    name: 'Teal & Bioflok Mint',
    label: 'Harmonis, Sehat & Bersih',
    primary: '#0d9488', // teal-600
    primaryDark: '#0f766e', // teal-700
    primaryLight: '#f0fdfa', // teal-50
    ring: 'ring-teal-500',
    gradient: 'from-teal-600 to-emerald-700',
    accentBadge: 'bg-teal-50 text-teal-700 border-teal-200'
  },
  {
    id: 'amber',
    name: 'Amber Emas Berkah',
    label: 'Hangat, Niaga Pasar & Sejahtera',
    primary: '#d97706', // amber-600
    primaryDark: '#b45309', // amber-700
    primaryLight: '#fffbeb', // amber-50
    ring: 'ring-amber-500',
    gradient: 'from-amber-600 to-orange-700',
    accentBadge: 'bg-amber-50 text-amber-700 border-amber-200'
  },
  {
    id: 'rose',
    name: 'Rose & Ruby Elegan',
    label: 'Prestisius, Semangat & Tegas',
    primary: '#e11d48', // rose-600
    primaryDark: '#be123c', // rose-700
    primaryLight: '#fff1f2', // rose-50
    ring: 'ring-rose-500',
    gradient: 'from-rose-600 to-pink-700',
    accentBadge: 'bg-rose-50 text-rose-700 border-rose-200'
  }
];

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `${r}, ${g}, ${b}`;
}

interface ThemeContextType {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  themeColor: string;
  setThemeColor: (colorId: string) => void;
  currentColor: ThemeColorPreset;
  availableColors: ThemeColorPreset[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('bumdesa_theme_mode');
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  });

  const [themeColor, setThemeColorState] = useState<string>(() => {
    return localStorage.getItem('bumdesa_theme_color') || 'emerald';
  });

  // Sync saved preference from organization API on mount
  useEffect(() => {
    api.get('/organization').then((res) => {
      if (res?.organization) {
        if (!localStorage.getItem('bumdesa_theme_mode') && res.organization.theme_mode) {
          setThemeModeState(res.organization.theme_mode as ThemeMode);
        }
        if (!localStorage.getItem('bumdesa_theme_color') && res.organization.theme_color) {
          setThemeColorState(res.organization.theme_color);
        }
      }
    }).catch(() => {});
  }, []);

  // Apply theme class and CSS variables to document
  useEffect(() => {
    const root = document.documentElement;

    // Dark mode
    if (themeMode === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    localStorage.setItem('bumdesa_theme_mode', themeMode);

    // Accent Color Preset
    const preset = THEME_COLOR_PRESETS.find(p => p.id === themeColor) || THEME_COLOR_PRESETS[0];
    root.setAttribute('data-theme-color', preset.id);

    // CSS variables
    root.style.setProperty('--primary-color', preset.primary);
    root.style.setProperty('--primary-dark', preset.primaryDark);
    root.style.setProperty('--primary-light', preset.primaryLight);

    root.style.setProperty('--theme-primary', preset.primary);
    root.style.setProperty('--theme-primary-hover', preset.primaryDark);
    root.style.setProperty('--theme-primary-light', preset.primaryLight);
    root.style.setProperty('--theme-primary-border', preset.primary);
    root.style.setProperty('--theme-primary-rgb', hexToRgb(preset.primary));

    localStorage.setItem('bumdesa_theme_color', themeColor);
  }, [themeMode, themeColor]);

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      api.put('/organization/theme', { theme_mode: mode }).catch(() => {});
    } catch {}
  };

  const toggleThemeMode = () => {
    const next = themeMode === 'light' ? 'dark' : 'light';
    setThemeMode(next);
  };

  const setThemeColor = (colorId: string) => {
    setThemeColorState(colorId);
    try {
      api.put('/organization/theme', { theme_color: colorId }).catch(() => {});
    } catch {}
  };

  const currentColor = THEME_COLOR_PRESETS.find(p => p.id === themeColor) || THEME_COLOR_PRESETS[0];

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        setThemeMode,
        toggleThemeMode,
        themeColor,
        setThemeColor,
        currentColor,
        availableColors: THEME_COLOR_PRESETS
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
