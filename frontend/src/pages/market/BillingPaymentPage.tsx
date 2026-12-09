import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { InfoButton } from '../../components/common/InfoButton';
import { MarketCharge, Merchant } from '../../types';
import { formatRupiah, formatTanggal, getStatusBadgeClass } from '../../utils/formatters';
import { Receipt, Search, Plus, Filter, CheckCircle2, Printer, AlertTriangle, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

export function BillingPaymentPage() {
  const [charges, setCharges] = useState<MarketCharge[]>([]);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedCharge, setSelectedCharge] = useState<MarketCharge | null>(null);
  const [lastReceipt, setLastReceipt] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const {
    currentPage,
    setCurrentPage,
    paginatedItems: paginatedCharges,
    totalItems,
    pageSize
  } = usePagination(charges, 50);

  // Form states
  const [merchantId, setMerchantId] = useState('');
  const [amount, setAmount] = useState<number>(250000);
  const [method, setMethod] = useState<'tunai' | 'transfer' | 'qris'>('tunai');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { success, error } = useToast();
  const { isOnline, addOfflineTransaction } = useOfflineSync();

  const loadCharges = async () => {
    try {
      setLoading(true);
      const params = statusFilter ? `?status=${statusFilter}` : '';
      const [cRes, mRes] = await Promise.all([
        api.get(`/market/charges${params}`),
        api.get('/market/merchants')
      ]);
      setCharges(cRes.charges || []);
      setMerchants(mRes.merchants || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCharges();
  }, [statusFilter]);

  const handleOpenPayModal = (charge?: MarketCharge) => {
    if (charge) {
      setSelectedCharge(charge);
      setMerchantId(charge.merchant_id);
      setAmount(charge.amount_due - charge.amount_paid);
      setNotes(`Bayar ${charge.description}`);
    } else {
      setSelectedCharge(null);
      setMerchantId(merchants[0]?.id || '');
      setAmount(250000);
      setNotes('Pembayaran retribusi & sewa');
    }
    setShowPayModal(true);
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchantId || !amount || amount <= 0) {
      error('Pilih pedagang dan nominal yang valid');
      return;
    }

    setIsSubmitting(true);
    const payload = {
      merchant_id: merchantId,
      amount: Number(amount),
      method,
      notes,
      charge_id: selectedCharge?.id || null,
      idempotency_key: `pay-${merchantId}-${Date.now()}`
    };

    if (!isOnline) {
      addOfflineTransaction('market_payment', payload);
      setIsSubmitting(false);
      setShowPayModal(false);
      loadCharges();
      return;
    }

    try {
      const res = await api.post('/market/payments', payload);
      success(`Pembayaran tercatat! No. Kwitansi: ${res.referenceNumber}`);
      setLastReceipt({
        referenceNumber: res.referenceNumber,
        amount,
        method,
        date: res.date,
        merchantName: merchants.find(m => m.id === merchantId)?.full_name || 'Pedagang',
        notes
      });
      setShowPayModal(false);
      loadCharges();
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan pembayaran');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Tagihan & Penerimaan Pembayaran Pasar</h2>
            <p className="text-xs text-slate-500">
              Pencatatan pembayaran sewa kios, retribusi kebersihan, bukti kwitansi sah, dan alokasi otomatis.
            </p>
          </div>
        </div>

        <button
          onClick={() => handleOpenPayModal()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Catat Pembayaran Baru
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-2 items-center">
        <button
          onClick={() => setStatusFilter('')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
            statusFilter === '' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Semua Tagihan
        </button>
        <button
          onClick={() => setStatusFilter('overdue')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
            statusFilter === 'overdue' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
          }`}
        >
          Menunggak (Overdue)
        </button>
        <button
          onClick={() => setStatusFilter('paid')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
            statusFilter === 'paid' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
          }`}
        >
          Lunas Terbayar
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Tempat Usaha</th>
                <th className="py-3 px-4">Nama Pedagang</th>
                <th className="py-3 px-4">Rincian Tagihan</th>
                <th className="py-3 px-4">Jatuh Tempo</th>
                <th className="py-3 px-4 text-right">Nilai Tagihan</th>
                <th className="py-3 px-4 text-right">Telah Dibayar</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedCharges.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-900">{c.unitCode || '-'}</span>
                    <span className="text-[10px] text-slate-400 block">{c.zoneName}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-900">{c.merchantName}</span>
                    <span className="text-[10px] text-slate-400 block">{c.merchantCode}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{c.description}</td>
                  <td className="py-3 px-4 text-slate-600">{formatTanggal(c.due_date)}</td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900">{formatRupiah(c.amount_due)}</td>
                  <td className="py-3 px-4 text-right font-semibold text-emerald-700">{formatRupiah(c.amount_paid)}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(c.status)}`}>
                      {c.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {c.status !== 'paid' ? (
                      <button
                        onClick={() => handleOpenPayModal(c)}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors"
                      >
                        Bayar
                      </button>
                    ) : (
                      <span className="text-emerald-600 text-[11px] font-bold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Lunas
                      </span>
                    )}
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

      {/* Pay Modal */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2"><h3 className="font-bold text-slate-900 text-sm sm:text-base">Catat Penerimaan Pembayaran</h3><InfoButton helpKey="form-bayar-tagihan" /></div>
              <button
                onClick={() => setShowPayModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPayment} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pedagang Pembayar *</label>
                <select
                  required
                  value={merchantId}
                  onChange={(e) => setMerchantId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-semibold"
                >
                  <option value="">-- Pilih Pedagang --</option>
                  {merchants.map((m) => (
                    <option key={m.id} value={m.id}>{m.merchant_code} - {m.full_name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nominal Pembayaran (Rp) *</label>
                <input
                  type="number"
                  required
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-bold text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Metode Pembayaran</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['tunai', 'transfer', 'qris'] as const).map((m) => (
                    <button
                      type="button"
                      key={m}
                      onClick={() => setMethod(m)}
                      className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                        method === m
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {m.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Keterangan Transaksi</label>
                <input
                  type="text"
                  placeholder="e.g. Pembayaran sewa kios Oktober 2026"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-3 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan & Buat Kwitansi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Kwitansi Printable Modal */}
      {lastReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 text-xs">
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              <span className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-6 h-6" />
              </span>
              <h4 className="font-extrabold text-base text-slate-900">KWITANSI RESMI BUMDesa</h4>
              <p className="text-[11px] text-slate-500">Unit Pengelola Pasar Desa Sukamaju</p>
              <p className="font-mono font-bold text-slate-700 text-[10px] mt-1">{lastReceipt.referenceNumber}</p>
            </div>

            <div className="space-y-2 py-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal:</span>
                <span className="font-semibold text-slate-900">{formatTanggal(lastReceipt.date)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Diterima dari:</span>
                <span className="font-semibold text-slate-900">{lastReceipt.merchantName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Metode:</span>
                <span className="font-bold uppercase text-slate-900">{lastReceipt.method}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="font-bold text-slate-900">Total Pembayaran:</span>
                <span className="font-extrabold text-emerald-800 text-sm">{formatRupiah(lastReceipt.amount)}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-dashed border-slate-300 flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Cetak Kwitansi
              </button>
              <button
                onClick={() => setLastReceipt(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
