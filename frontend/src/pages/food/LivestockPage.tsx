import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { LivestockBatch, LivestockEvent } from '../../types';
import { formatRupiah, formatTanggal, getStatusBadgeClass } from '../../utils/formatters';
import { Layers, Plus, Calendar, Activity, Scale, HeartPulse, X, Skull, Baby } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useOfflineSync } from '../../context/OfflineSyncContext';

export function LivestockPage() {
  const [batches, setBatches] = useState<LivestockBatch[]>([]);
  const [events, setEvents] = useState<LivestockEvent[]>([]);
  const [showEventModal, setShowEventModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form states
  const [batchId, setBatchId] = useState('');
  const [eventType, setEventType] = useState<'pakan' | 'kematian' | 'kelahiran' | 'kesehatan_vaksin' | 'penimbangan' | 'penjualan'>('pakan');
  const [description, setDescription] = useState('');
  const [weightKg, setWeightKg] = useState<number>(0);
  const [countChange, setCountChange] = useState<number>(0);
  const [costAmount, setCostAmount] = useState<number>(0);
  const [eventDate, setEventDate] = useState(new Date().toISOString().split('T')[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { success, error } = useToast();
  const { isOnline, addOfflineTransaction } = useOfflineSync();

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/food/livestock');
      setBatches(res.batches || []);
      setEvents(res.events || []);
      if (res.batches?.length > 0 && !batchId) {
        setBatchId(res.batches[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmitEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchId || !description) {
      error('Pilih batch ternak dan isi uraian kegiatan');
      return;
    }

    setIsSubmitting(true);
    const payload = {
      batch_id: batchId,
      event_date: eventDate,
      event_type: eventType,
      count_change: Number(countChange),
      weight_kg: Number(weightKg),
      cost_amount: Number(costAmount),
      description,
      idempotency_key: `event-live-${batchId}-${Date.now()}`
    };

    if (!isOnline) {
      addOfflineTransaction('livestock_event', payload);
      setIsSubmitting(false);
      setShowEventModal(false);
      loadData();
      return;
    }

    try {
      await api.post('/food/livestock/events', payload);
      success('Catatan kegiatan ternak berhasil disimpan');
      setShowEventModal(false);
      setDescription('');
      setCostAmount(0);
      setWeightKg(0);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan catatan');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-100">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Peternakan Kambing Etawa Terpadu</h2>
            <p className="text-xs text-slate-500">
              Monitoring populasi kambing, pakan konsentrat & silase harian, vaksinasi, serta pertambahan bobot timbang.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowEventModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-bold transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Catat Kegiatan Ternak
        </button>
      </div>

      {/* Batches Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {batches.map((b) => (
          <div key={b.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="font-mono text-xs font-bold text-purple-700">{b.batch_code}</span>
                <h3 className="font-bold text-slate-900 text-base capitalize mt-0.5">{b.livestock_type.replace('_', ' ')}</h3>
              </div>
              <span className="px-3 py-1 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-full border border-emerald-200">
                {b.current_count} Ekor Hidup
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400">Populasi Awal</span>
                <p className="font-bold text-slate-800 mt-0.5">{b.initial_count} Ekor</p>
              </div>
              <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-800">
                <span className="text-[10px] text-emerald-600 flex items-center justify-center gap-1">
                  <Baby className="w-3 h-3" /> Kelahiran
                </span>
                <p className="font-bold mt-0.5">+{b.birth_count} Ekor</p>
              </div>
              <div className="p-2.5 bg-rose-50 rounded-xl text-rose-800">
                <span className="text-[10px] text-rose-600 flex items-center justify-center gap-1">
                  <Skull className="w-3 h-3" /> Kematian
                </span>
                <p className="font-bold mt-0.5">-{b.death_count} Ekor</p>
              </div>
              <div className="p-2.5 bg-blue-50 rounded-xl text-blue-800">
                <span className="text-[10px] text-blue-600 flex items-center justify-center gap-1">
                  <Scale className="w-3 h-3" /> Rata-rata
                </span>
                <p className="font-bold mt-0.5">{b.average_weight_kg} kg</p>
              </div>
            </div>

            <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100 text-xs flex justify-between">
              <span className="text-slate-600">Nilai Investasi Pengadaan Awal:</span>
              <span className="font-bold text-purple-900">{formatRupiah(b.purchase_cost)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Activity Log Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">Buku Catatan Lapangan Kandang</h3>
            <p className="text-xs text-slate-500">Rekap pakan, bobot timbang, vaksinasi, dan mutasi hewan ternak.</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Batch Ternak</th>
                <th className="py-3 px-4">Jenis Kegiatan</th>
                <th className="py-3 px-4">Uraian / Keterangan</th>
                <th className="py-3 px-4 text-center">Mutasi Ekor</th>
                <th className="py-3 px-4 text-center">Bobot (kg)</th>
                <th className="py-3 px-4 text-right">Biaya / Beban</th>
                <th className="py-3 px-4">Petugas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 text-slate-600 font-medium">{formatTanggal(e.event_date)}</td>
                  <td className="py-3 px-4 font-mono font-bold text-purple-700">{e.batchCode}</td>
                  <td className="py-3 px-4">
                    <span className="capitalize font-semibold text-slate-800">
                      {e.event_type.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700 max-w-sm truncate">{e.description}</td>
                  <td className="py-3 px-4 text-center font-bold">
                    {e.count_change !== 0 ? (
                      <span className={e.count_change > 0 ? 'text-emerald-600' : 'text-rose-600'}>
                        {e.count_change > 0 ? `+${e.count_change}` : e.count_change}
                      </span>
                    ) : '-'}
                  </td>
                  <td className="py-3 px-4 text-center font-semibold text-slate-800">
                    {e.weight_kg > 0 ? `${e.weight_kg} kg` : '-'}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900">
                    {e.cost_amount > 0 ? formatRupiah(e.cost_amount) : '-'}
                  </td>
                  <td className="py-3 px-4 text-slate-500">{e.createdByName || 'Petugas'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add Event */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">Catat Kegiatan Peternakan</h3>
              <button onClick={() => setShowEventModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitEvent} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pilih Batch Ternak *</label>
                <select
                  value={batchId}
                  onChange={(e) => setBatchId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-purple-500 font-semibold"
                >
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>{b.batch_code} - {b.livestock_type} ({b.current_count} Ekor)</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tanggal Kegiatan</label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jenis Kegiatan *</label>
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-purple-500 font-semibold"
                  >
                    <option value="pakan">Pemberian Pakan / Silase</option>
                    <option value="kesehatan_vaksin">Vaksin & Pengobatan</option>
                    <option value="penimbangan">Penimbangan Bobot</option>
                    <option value="kelahiran">Kelahiran Cempe</option>
                    <option value="kematian">Kematian Ternak</option>
                    <option value="penjualan">Penjualan Ternak</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Uraian / Keterangan Kegiatan *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Contoh: Pemberian konsentrat protein 16% sebanyak 5 sak"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Rata-rata Bobot (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Biaya / Beban (Rp)</label>
                  <input
                    type="number"
                    value={costAmount}
                    onChange={(e) => setCostAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl font-bold transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Catatan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
