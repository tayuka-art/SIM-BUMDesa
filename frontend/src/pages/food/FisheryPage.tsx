import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { FishBatch } from '../../types';
import { formatTanggal, getStatusBadgeClass } from '../../utils/formatters';
import { Fish, Calendar, RefreshCw } from 'lucide-react';

export function FisheryPage() {
  const [batches, setBatches] = useState<FishBatch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await api.get('/food/fishery');
        setBatches(res.batches || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
            <Fish className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Perikanan Bioflok Desa (8 Kolam)</h2>
            <p className="text-xs text-slate-500">
              Sentra Budidaya Ikan Lele Mutiara & Nila Merah Sistem Aerasi Hemat Energi.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {batches.map((f) => (
          <div key={f.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">{f.pond_identifier}</h3>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(f.status)}`}>
                {f.status.toUpperCase()}
              </span>
            </div>

            <p className="text-xs font-semibold text-blue-700">{f.species}</p>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400">Bibit Ditebar</span>
                <p className="font-bold text-slate-800 mt-0.5">{f.fingerlings_stocked.toLocaleString()} Ekor</p>
              </div>
              <div className="p-2.5 bg-blue-50 rounded-xl text-blue-900">
                <span className="text-[10px] text-blue-600">Estimasi Hidup</span>
                <p className="font-bold mt-0.5">{f.current_estimate.toLocaleString()} Ekor</p>
              </div>
            </div>

            <div className="pt-2 text-xs space-y-1 text-slate-600">
              <div className="flex justify-between">
                <span>Pakan Terpakai:</span>
                <span className="font-semibold text-slate-800">{f.feed_consumed_kg} kg</span>
              </div>
              <div className="flex justify-between">
                <span>Tanggal Tebar:</span>
                <span>{formatTanggal(f.stocking_date)}</span>
              </div>
              <div className="flex justify-between">
                <span>Perkiraan Panen:</span>
                <span className="font-bold text-emerald-700">{formatTanggal(f.harvest_estimated_date)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
