import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { OfflineBanner } from './OfflineBanner';

export function Layout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Offline Alert Banner */}
      <OfflineBanner />

      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block lg:flex-shrink-0">
          <Sidebar />
        </div>

        {/* Mobile Sidebar Modal */}
        {isSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
              onClick={() => setIsSidebarOpen(false)}
            />
            <div className="relative flex-1 flex flex-col max-w-xs w-full bg-slate-900 animate-in slide-in-from-left duration-200">
              <Sidebar onClose={() => setIsSidebarOpen(false)} />
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Header onMenuClick={() => setIsSidebarOpen(true)} />

          <main className="flex-1 overflow-y-auto pb-20 lg:pb-8 p-4 lg:p-8 bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
            <div className="max-w-7xl mx-auto">
              <Outlet />
            </div>
          </main>

          {/* Bottom Nav for Mobile */}
          <MobileNav onMenuClick={() => setIsSidebarOpen(true)} />
        </div>
      </div>
    </div>
  );
}
