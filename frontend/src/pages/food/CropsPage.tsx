import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { CropCycle } from '../../types';
import { formatRupiah, formatTanggal, getStatusBadgeClass } from '../../utils/formatters';
import { Sprout } from 'lucide-react';

export function CropsPage() {
  const [cycles, setCycles] = useState<CropCycle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await api.get('/food/crops');
        setCycles(res.cycles || []);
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
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
          <Sprout className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Pertanian Padi Organik Desa (3 Hektar)</h2>
          <p className="text-xs text-slate-500">
            Kemitraan pengelolaan sawah kas desa dengan sistem pupuk kompos organik lokal.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cycles.map((c) => (
          <div key={c.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <span className="font-mono text-xs font-bold text-emerald-700">{c.cycle_code}</span>
                <h3 className="font-bold text-slate-900 text-base">{c.crop_name}</h3>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(c.status)}`}>
                {c.status.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400">Luas Lahan</span>
                <p className="font-bold text-slate-800 mt-0.5">{c.land_area_ha} Ha</p>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400">Target Panen</span>
                <p className="font-bold text-slate-800 mt-0.5">{c.expected_yield_kg.toLocaleString()} kg</p>
              </div>
              <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-800">
                <span className="text-[10px] text-emerald-600">Realisasi Panen</span>
                <p className="font-bold mt-0.5">{c.actual_yield_kg.toLocaleString()} kg</p>
              </div>
            </div>

            <div className="pt-2 text-xs space-y-1.5 text-slate-600 border-t border-slate-100">
              <div className="flex justify-between">
                <span>Tanggal Tanam:</span>
                <span className="font-semibold text-slate-800">{formatTanggal(c.planting_date)}</span>
              </div>
              <div className="flex justify-between">
                <span>Realisasi Panen:</span>
                <span className="font-bold text-emerald-700">{formatTanggal(c.harvest_actual_date)}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Biaya Operasional MT:</span>
                <span className="font-bold text-slate-900">{formatRupiah(c.cost_total)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
