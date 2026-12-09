import React from 'react';
import { WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';

export function OfflineBanner() {
  const { isOnline, pendingCount, isSyncing, syncNow } = useOfflineSync();

  if (isOnline && pendingCount === 0) {
    return null;
  }

  return (
    <div className={`no-print px-4 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between border-b transition-colors ${
      !isOnline 
        ? 'bg-amber-500 text-amber-950 border-amber-600' 
        : 'bg-emerald-600 text-white border-emerald-700'
    }`}>
      <div className="flex items-center gap-2">
        {!isOnline ? (
          <>
            <WifiOff className="w-4 h-4 animate-pulse" />
            <span>
              <strong>Mode Offline:</strong> Tersambung ke basis data lokal perangkat. 
              {pendingCount > 0 && ` Ada ${pendingCount} transaksi menunggu sinkronisasi.`}
            </span>
          </>
        ) : (
          <>
            <CheckCircle2 className="w-4 h-4" />
            <span>Koneksi pulih. Ada {pendingCount} transaksi draft lokal siap diunggah.</span>
          </>
        )}
      </div>

      {pendingCount > 0 && isOnline && (
        <button
          onClick={syncNow}
          disabled={isSyncing}
          className="flex items-center gap-1.5 px-3 py-1 bg-white text-emerald-800 rounded-lg font-semibold hover:bg-emerald-50 transition-colors shadow-sm disabled:opacity-75"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          {isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
        </button>
      )}
    </div>
  );
}
