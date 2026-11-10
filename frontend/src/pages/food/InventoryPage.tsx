import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { formatRupiah, formatTanggal } from '../../utils/formatters';
import { ClipboardList, Plus, ArrowDownRight, ArrowUpRight, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

export function InventoryPage() {
  const [items, setItems] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const {
    currentPage,
    setCurrentPage,
    paginatedItems: paginatedMovements,
    totalItems,
    pageSize
  } = usePagination(movements, 50);

  // Form
  const [itemId, setItemId] = useState('');
  const [movementType, setMovementType] = useState<'in' | 'out'>('in');
  const [quantity, setQuantity] = useState<number>(10);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { success, error } = useToast();

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/food/inventory');
      setItems(res.items || []);
      setMovements(res.movements || []);
      if (res.items?.length > 0 && !itemId) setItemId(res.items[0].id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemId || quantity <= 0) {
      error('Pilih barang dan jumlah valid');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post('/food/inventory/movement', {
        item_id: itemId,
        movement_type: movementType,
        quantity: Number(quantity),
        unit_price: Number(unitPrice),
        notes
      });
      success('Mutasi persediaan berhasil dicatat');
      setShowModal(false);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan mutasi');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-100">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Persediaan Pakan & Saprodi Pangan</h2>
            <p className="text-xs text-slate-500">
              Stok konsentrat kambing, pelet apung lele, pupuk kompos organik, dan mutasi keluar-masuk.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-bold transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Catat Mutasi Stok
        </button>
      </div>

      {/* Stock Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((it) => (
          <div key={it.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
            <div className="flex justify-between items-start">
              <span className="font-mono text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                {it.item_code}
              </span>
              <span className="text-[10px] font-semibold uppercase text-slate-400">{it.category}</span>
            </div>
            <h3 className="font-bold text-slate-900 text-xs line-clamp-1">{it.name}</h3>
            <div className="flex items-baseline justify-between pt-2 border-t border-slate-100">
              <span className="text-lg font-black text-slate-900">{it.quantity_on_hand} {it.unit_of_measure}</span>
              <span className="text-[11px] font-semibold text-slate-500">{formatRupiah(it.unit_cost)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Movements Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Riwayat Keluar / Masuk Persediaan</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Tanggal</th>
                <th className="py-2.5 px-3">Nama Barang</th>
                <th className="py-2.5 px-3 text-center">Tipe Mutasi</th>
                <th className="py-2.5 px-3 text-right">Jumlah</th>
                <th className="py-2.5 px-3 text-right">Total Nilai</th>
                <th className="py-2.5 px-3">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedMovements.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 text-slate-600">{formatTanggal(m.movement_date)}</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900">{m.itemName}</td>
                  <td className="py-2.5 px-3 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      m.movement_type === 'in' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}>
                      {m.movement_type === 'in' ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                      {m.movement_type === 'in' ? 'MASUK' : 'KELUAR'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold text-slate-800">{m.quantity} {m.uom}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-slate-900">{formatRupiah(m.total_cost)}</td>
                  <td className="py-2.5 px-3 text-slate-500">{m.notes || '-'}</td>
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

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm">Catat Mutasi Stok Barang</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Barang Persediaan *</label>
                <select
                  value={itemId}
                  onChange={(e) => setItemId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                >
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>{it.name} (Sisa: {it.quantity_on_hand} {it.unit_of_measure})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tipe Mutasi *</label>
                  <select
                    value={movementType}
                    onChange={(e) => setMovementType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  >
                    <option value="in">Barang Masuk (Beli/Terima)</option>
                    <option value="out">Barang Keluar (Pakai/Jual)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jumlah *</label>
                  <input
                    type="number"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Keterangan</label>
                <input
                  type="text"
                  placeholder="e.g. Pembelian 10 sak dari distributor"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="pt-3 flex gap-2 justify-end">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-600">Batal</button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-purple-700 text-white rounded-xl font-bold">
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Mutasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
