import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, MapPin, Receipt, Sprout, Menu } from 'lucide-react';

export function MobileNav({ onMenuClick }: { onMenuClick: () => void }) {
  const items = [
    { to: '/', label: 'Beranda', icon: LayoutDashboard },
    { to: '/market/map', label: 'Denah Pasar', icon: MapPin },
    { to: '/market/billing', label: 'Bayar Kios', icon: Receipt },
    { to: '/food/overview', label: 'Pangan', icon: Sprout }
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 py-1 shadow-lg">
      <div className="flex items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              style={({ isActive }) => ({
                color: isActive ? 'var(--theme-primary, #059669)' : undefined
              })}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-colors ${
                  isActive
                    ? 'font-bold'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium'
                }`
              }
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] leading-tight">{item.label}</span>
            </NavLink>
          );
        })}

        <button
          onClick={onMenuClick}
          className="flex flex-col items-center justify-center py-1.5 px-3 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium"
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] leading-tight">Semua Menu</span>
        </button>
      </div>
    </nav>
  );
}
