import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { InfoButton } from '../../components/common/InfoButton';
import { formatRupiah, formatTanggal, getStatusBadgeClass } from '../../utils/formatters';
import { Receipt, Plus, Search, DollarSign, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

export function ProductionSalesPage() {
  const [sales, setSales] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const {
    currentPage,
    setCurrentPage,
    paginatedItems: paginatedSales,
    totalItems,
    pageSize
  } = usePagination(sales, 50);

  // Form states
  const [buyerName, setBuyerName] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [quantity, setQuantity] = useState<number>(1);
  const [unitPrice, setUnitPrice] = useState<number>(50000);
  const [paymentStatus, setPaymentStatus] = useState<'lunas' | 'piutang'>('lunas');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { success, error } = useToast();

  const loadSales = async () => {
    try {
      setLoading(true);
      const res = await api.get('/food/sales');
      setSales(res.sales || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSales();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName || !itemDescription || quantity <= 0 || unitPrice <= 0) {
      error('Lengkapi seluruh data penjualan');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post('/food/sales', {
        buyer_name: buyerName,
        item_description: itemDescription,
        quantity: Number(quantity),
        unit_price: Number(unitPrice),
        payment_status: paymentStatus
      });
      success(`Penjualan berhasil dicatat! No. Faktur: ${res.referenceNumber}`);
      setShowModal(false);
      setBuyerName('');
      setItemDescription('');
      loadSales();
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan penjualan');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Penjualan Hasil Ketahanan Pangan</h2>
            <p className="text-xs text-slate-500">
              Pencatatan pendapatan dari penjualan ternak kambing, panen lele bioflok, dan beras organik ke pedagang pasar.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Catat Penjualan Baru
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">No. Faktur</th>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Nama Pembeli</th>
                <th className="py-3 px-4">Komoditas / Uraian</th>
                <th className="py-3 px-4 text-center">Jumlah</th>
                <th className="py-3 px-4 text-right">Harga Satuan</th>
                <th className="py-3 px-4 text-right">Total Penjualan</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedSales.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{s.reference_number}</td>
                  <td className="py-3 px-4 text-slate-600">{formatTanggal(s.sale_date)}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{s.buyer_name}</td>
                  <td className="py-3 px-4 text-slate-800">{s.item_description}</td>
                  <td className="py-3 px-4 text-center font-bold text-slate-800">{s.quantity}</td>
                  <td className="py-3 px-4 text-right text-slate-600">{formatRupiah(s.unit_price)}</td>
                  <td className="py-3 px-4 text-right font-bold text-emerald-700">{formatRupiah(s.total_amount)}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(s.payment_status)}`}>
                      {s.payment_status.toUpperCase()}
                    </span>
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

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2"><h3 className="font-bold text-slate-900 text-sm">Catat Penjualan Hasil Pangan</h3><InfoButton helpKey="form-penjualan" /></div>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Pembeli / Tengkulak / Warung *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Warung Pecel Lele Berkah"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Komoditas yang Dijual *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Ikan Lele Segar Ukuran Konsumsi 50 kg"
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jumlah Kuantitas *</label>
                  <input
                    type="number"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Harga Satuan (Rp) *</label>
                  <input
                    type="number"
                    required
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex justify-between items-center font-bold">
                <span className="text-emerald-800">Total Nilai Penjualan:</span>
                <span className="text-emerald-900 text-sm">{formatRupiah(quantity * unitPrice)}</span>
              </div>

              <div className="pt-3 flex gap-2 justify-end">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-600">Batal</button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold">
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Penjualan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
