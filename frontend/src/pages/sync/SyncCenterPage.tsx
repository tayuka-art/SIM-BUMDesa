import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { formatTanggal } from '../../utils/formatters';
import { UploadCloud, RefreshCw, Wifi, WifiOff, CheckCircle2, AlertTriangle, Trash2, Clock } from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { useToast } from '../../context/ToastContext';

export function SyncCenterPage() {
  const { isOnline, offlineQueue, syncNow, isSyncing, clearQueue } = useOfflineSync();
  const [serverStatus, setServerStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { success, error } = useToast();

  const loadStatus = async () => {
    try {
      setLoading(true);
      const res = await api.get('/sync/status');
      setServerStatus(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Pusat Sinkronisasi Hybrid (Lokal & Cloud)</h2>
            <p className="text-xs text-slate-500">
              Pengelolaan antrean transaksi offline, audit idempotensi transaksi, dan pencegahan duplikasi data.
            </p>
          </div>
        </div>

        <button
          onClick={syncNow}
          disabled={!isOnline || isSyncing || offlineQueue.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
          {isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
        </button>
      </div>

      {/* Sync Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Device Status */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Koneksi Perangkat</span>
            {isOnline ? (
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-full border border-emerald-200 inline-flex items-center gap-1">
                <Wifi className="w-3.5 h-3.5" /> ONLINE
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-amber-50 text-amber-700 font-bold text-xs rounded-full border border-amber-200 inline-flex items-center gap-1">
                <WifiOff className="w-3.5 h-3.5" /> OFFLINE
              </span>
            )}
          </div>
          <h3 className="text-2xl font-black text-slate-900">{isOnline ? 'Terhubung Cloud' : 'Lokal Offline'}</h3>
          <p className="text-[11px] text-slate-400">PWA IndexedDB / LocalStorage storage aktif</p>
        </div>

        {/* Local Outbox Queue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Antrean Lokal (Draft)</span>
            <span className="px-2.5 py-1 bg-blue-50 text-blue-700 font-bold text-xs rounded-full border border-blue-200">
              {offlineQueue.length} Transaksi
            </span>
          </div>
          <h3 className="text-2xl font-black text-slate-900">{offlineQueue.length} Menunggu</h3>
          <p className="text-[11px] text-slate-400">Siap dikirim saat koneksi stabil</p>
        </div>

        {/* Server Sync Status */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Penyelesaian Konflik</span>
            <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-full border border-emerald-200">
              0 Konflik
            </span>
          </div>
          <h3 className="text-2xl font-black text-slate-900">Konsisten</h3>
          <p className="text-[11px] text-slate-400">Idempotency keys menjamin 0 duplikasi</p>
        </div>
      </div>

      {/* Local Queue Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">Daftar Antrean Transaksi di Perangkat Ini</h3>
            <p className="text-xs text-slate-500">Transaksi yang dicatat saat petugas berada di area pasar / lapangan tanpa sinyal.</p>
          </div>

          {offlineQueue.length > 0 && (
            <button
              onClick={clearQueue}
              className="text-xs text-rose-600 hover:text-rose-700 font-bold inline-flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" /> Bersihkan Antrean
            </button>
          )}
        </div>

        {offlineQueue.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            Tidak ada transaksi pending. Seluruh data lokal sudah tersinkronisasi sempurna dengan server.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Waktu Rekam</th>
                  <th className="py-2.5 px-3">Tipe Transaksi</th>
                  <th className="py-2.5 px-3">Idempotency Key</th>
                  <th className="py-2.5 px-3">Rincian Muatan (Payload)</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {offlineQueue.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 px-3 text-slate-600">{formatTanggal(item.timestamp)}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">{item.type}</td>
                    <td className="py-2.5 px-3 font-mono text-[10px] text-slate-500">{item.idempotency_key}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700 max-w-xs truncate">
                      {JSON.stringify(item.payload)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                        PENDING
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
