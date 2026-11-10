import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { MarketUnit, MarketZone } from '../../types';
import { InteractiveMarketMap } from '../../components/market/InteractiveMarketMap';
import { UnitDetailsModal } from '../../components/market/UnitDetailsModal';
import { Store, MapPin, RefreshCw } from 'lucide-react';

export function InteractiveMapPage() {
  const [units, setUnits] = useState<MarketUnit[]>([]);
  const [zones, setZones] = useState<MarketZone[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<MarketUnit | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMarketData = async () => {
    try {
      setLoading(true);
      const [uRes, zRes] = await Promise.all([
        api.get('/market/units'),
        api.get('/market/zones')
      ]);
      setUnits(uRes.units || []);
      setZones(zRes.zones || []);
    } catch (err) {
      console.error('Failed to load market data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMarketData();
  }, []);

  return (
    <div className="space-y-4">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <MapPin className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Denah Pasar Interaktif (220 Unit)</h2>
            <p className="text-xs text-slate-500">
              Visualisasi real-time status hunian: Terisi (Hijau), Menunggak (Merah), Tersedia (Biru), Pemeliharaan (Kuning).
            </p>
          </div>
        </div>

        <button
          onClick={loadMarketData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Muat Ulang Denah
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[400px] bg-white rounded-2xl border border-slate-200">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
        </div>
      ) : (
        <InteractiveMarketMap
          units={units}
          zones={zones}
          selectedUnit={selectedUnit}
          onSelectUnit={(unit) => setSelectedUnit(unit)}
          onLayoutSaved={() => loadMarketData()}
        />
      )}

      {/* Unit Details & Payment Modal */}
      {selectedUnit && (
        <UnitDetailsModal
          unit={selectedUnit}
          onClose={() => setSelectedUnit(null)}
          onPaymentSuccess={() => {
            loadMarketData();
          }}
          onUnitUpdated={() => {
            loadMarketData();
          }}
        />
      )}
    </div>
  );
}
