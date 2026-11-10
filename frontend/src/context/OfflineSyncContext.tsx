import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '../services/api';
import { useToast } from './ToastContext';

export interface OfflineTransaction {
  id: string;
  type: 'market_payment' | 'livestock_event';
  payload: any;
  timestamp: string;
  idempotency_key: string;
  status: 'pending' | 'syncing' | 'failed';
}

interface OfflineSyncContextType {
  isOnline: boolean;
  offlineQueue: OfflineTransaction[];
  pendingCount: number;
  isSyncing: boolean;
  addOfflineTransaction: (type: 'market_payment' | 'livestock_event', payload: any) => string;
  syncNow: () => Promise<void>;
  clearQueue: () => void;
}

const OfflineSyncContext = createContext<OfflineSyncContextType | undefined>(undefined);

export function OfflineSyncProvider({ children }: { children: ReactNode }) {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [offlineQueue, setOfflineQueue] = useState<OfflineTransaction[]>(() => {
    try {
      const stored = localStorage.getItem('bumdesa_offline_queue');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const { success, warning, error, info } = useToast();

  // Listen to browser online/offline events
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      info('Koneksi internet terhubung kembali');
      // Trigger auto sync
      triggerAutoSync();
    };

    const handleOffline = () => {
      setIsOnline(false);
      warning('Mode Offline aktif: Transaksi akan disimpan di antrean lokal');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Save queue to LocalStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('bumdesa_offline_queue', JSON.stringify(offlineQueue));
  }, [offlineQueue]);

  const addOfflineTransaction = (type: 'market_payment' | 'livestock_event', payload: any): string => {
    const id = `off-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const idempotency_key = `idem-${id}`;

    const newTx: OfflineTransaction = {
      id,
      type,
      payload,
      timestamp: new Date().toISOString(),
      idempotency_key,
      status: 'pending'
    };

    setOfflineQueue((prev) => [...prev, newTx]);
    info(`Transaksi tersimpan di draft lokal (${offlineQueue.length + 1} menunggu sinkronisasi)`);
    return id;
  };

  const syncNow = async () => {
    if (offlineQueue.length === 0) {
      info('Tidak ada transaksi di antrean lokal untuk disinkronkan');
      return;
    }

    if (!navigator.onLine) {
      warning('Tidak dapat menyinkronkan: perangkat sedang offline');
      return;
    }

    setIsSyncing(true);
    try {
      const res = await api.post('/sync/push', { queue: offlineQueue });
      success(res.message || 'Sinkronisasi berhasil diselesaikan');

      // Clear processed transactions
      const processedIds = new Set(res.processedIds || []);
      setOfflineQueue((prev) => prev.filter((item) => !processedIds.has(item.id)));
    } catch (err: any) {
      error(`Gagal sinkronisasi: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const triggerAutoSync = () => {
    const queue = JSON.parse(localStorage.getItem('bumdesa_offline_queue') || '[]');
    if (queue.length > 0) {
      syncNow();
    }
  };

  const clearQueue = () => {
    setOfflineQueue([]);
    localStorage.removeItem('bumdesa_offline_queue');
    info('Antrean lokal dibersihkan');
  };

  return (
    <OfflineSyncContext.Provider
      value={{
        isOnline,
        offlineQueue,
        pendingCount: offlineQueue.length,
        isSyncing,
        addOfflineTransaction,
        syncNow,
        clearQueue
      }}
    >
      {children}
    </OfflineSyncContext.Provider>
  );
}

export function useOfflineSync() {
  const context = useContext(OfflineSyncContext);
  if (!context) throw new Error('useOfflineSync must be used within OfflineSyncProvider');
  return context;
}
