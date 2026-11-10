import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { MarketUnit, MarketZone } from '../../types';
import { formatRupiah, getStatusBadgeClass } from '../../utils/formatters';
import { UnitDetailsModal } from '../../components/market/UnitDetailsModal';
import { Store, Search, Filter, Phone, CheckCircle, AlertCircle, Eye } from 'lucide-react';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

export function MarketUnitsPage() {
  const [units, setUnits] = useState<MarketUnit[]>([]);
  const [zones, setZones] = useState<MarketZone[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<MarketUnit | null>(null);
  const [search, setSearch] = useState('');
  const [selectedZone, setSelectedZone] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const {
    currentPage,
    setCurrentPage,
    paginatedItems: paginatedUnits,
    totalItems,
    pageSize
  } = usePagination(units, 50);

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (selectedZone) params.append('zone_id', selectedZone);
      if (selectedStatus) params.append('status', selectedStatus);

      const [uRes, zRes] = await Promise.all([
        api.get(`/market/units?${params.toString()}`),
        api.get('/market/zones')
      ]);
      setUnits(uRes.units || []);
      setZones(zRes.zones || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, selectedZone, selectedStatus]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Data Tempat Usaha Pasar (220 Unit)</h2>
          <p className="text-xs text-slate-500">
            Daftar lengkap Kios, Los, dan Lapak Pasar Desa dengan status hunian, tarif, dan rincian pedagang.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 bg-emerald-50 text-emerald-800 font-bold text-xs rounded-xl border border-emerald-200">
            {units.length} Unit Ditampilkan
          </span>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari kode unit (e.g. K-001) atau nama pedagang..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={selectedZone}
          onChange={(e) => setSelectedZone(e.target.value)}
          className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">Semua Zona</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>{z.zone_code}: {z.name}</option>
          ))}
        </select>

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">Semua Status</option>
          <option value="terisi">Terisi</option>
          <option value="menunggak">Menunggak</option>
          <option value="tersedia">Tersedia</option>
          <option value="pemeliharaan">Pemeliharaan</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Kode Unit & Tipe</th>
                <th className="py-3 px-4">Zona Pasar</th>
                <th className="py-3 px-4">Pemilik & Bukti Kepemilikan</th>
                <th className="py-3 px-4">Penyewa & Bukti Sewa</th>
                <th className="py-3 px-4">Harga Beli & Sewa</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedUnits.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-900 text-sm block">{u.unit_code}</span>
                    <span className="font-semibold capitalize text-slate-600 text-[11px]">{u.unit_type} • {u.area_m2} m²</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-700">{u.zoneCode}</span>
                    <span className="text-slate-500 text-[10px] block truncate max-w-[140px]">{u.zoneName}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-900 block truncate max-w-[170px]">
                      {u.owner_name || 'Pemerintah Desa / BUMDesa'}
                    </span>
                    <span className="text-[10px] text-indigo-700 font-mono block truncate max-w-[170px]">
                      📄 {u.ownership_proof || 'Buku Inventaris Desa'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {u.merchantName ? (
                      <div>
                        <p className="font-bold text-slate-900">{u.merchantName}</p>
                        <span className="text-[10px] text-slate-500 font-mono block truncate max-w-[160px]">
                          📜 {u.rental_proof || u.occupancyAgreementNumber || 'Surat Perjanjian Sewa'}
                        </span>
                        {u.merchantPhone && (
                          <p className="text-[10px] text-slate-500 flex items-center gap-1">
                            <Phone className="w-2.5 h-2.5 text-emerald-600" />
                            {u.merchantPhone}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">Belum disewa (Tersedia)</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-emerald-800 block">
                      {formatRupiah(u.monthly_rate)} / bln
                    </span>
                    {u.purchase_price && u.purchase_price > 0 ? (
                      <span className="text-[10px] text-slate-500 font-mono block">
                        Beli: {formatRupiah(u.purchase_price)}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-mono block">
                        Aset Modal Desa
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(u.status)}`}>
                      {u.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={() => setSelectedUnit(u)}
                      className="px-2.5 py-1 text-emerald-700 hover:bg-emerald-50 rounded-lg font-bold inline-flex items-center gap-1 transition-colors border border-emerald-200"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Detil & Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <Pagination
          currentPage={currentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </div>

      {selectedUnit && (
        <UnitDetailsModal
          unit={selectedUnit}
          onClose={() => setSelectedUnit(null)}
          onPaymentSuccess={loadData}
          onUnitUpdated={loadData}
        />
      )}
    </div>
  );
}
