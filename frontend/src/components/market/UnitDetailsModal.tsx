import React, { useState, useEffect } from 'react';
import { MarketUnit, MarketUnitHistory } from '../../types';
import { formatRupiah, formatTanggal, getStatusBadgeClass } from '../../utils/formatters';
import { 
  X, User, Phone, FileText, Calendar, DollarSign, Store, 
  CheckCircle, AlertCircle, Edit, Save, Plus, Trash2, 
  History, Shield, Tag, Clock, Landmark, BadgeCheck, FileCheck, Layers
} from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useOfflineSync } from '../../context/OfflineSyncContext';

interface Props {
  unit: MarketUnit | null;
  onClose: () => void;
  onPaymentSuccess?: () => void;
  onUnitUpdated?: () => void;
}

export function UnitDetailsModal({ unit, onClose, onPaymentSuccess, onUnitUpdated }: Props) {
  const [activeTab, setActiveTab] = useState<'detil' | 'riwayat' | 'bayar'>('detil');
  const [unitData, setUnitData] = useState<MarketUnit | null>(unit);
  const [histories, setHistories] = useState<MarketUnitHistory[]>([]);
  const [loadingHistories, setLoadingHistories] = useState(false);

  // Edit Mode for Unit details
  const [isEditing, setIsEditing] = useState(false);
  const [editOwnerName, setEditOwnerName] = useState(unit?.owner_name || 'Pemerintah Desa Blederan / BUMDesa');
  const [editOwnershipStatus, setEditOwnershipStatus] = useState(unit?.ownership_status || 'aset_desa_bumdes');
  const [editOwnershipProof, setEditOwnershipProof] = useState(unit?.ownership_proof || 'Buku Inventaris Desa & SK Kades Blederan');
  const [editRentalProof, setEditRentalProof] = useState(unit?.rental_proof || unit?.occupancyAgreementNumber || '');
  const [editPurchasePrice, setEditPurchasePrice] = useState(unit?.purchase_price || 0);
  const [editMonthlyRate, setEditMonthlyRate] = useState(unit?.monthly_rate || 0);
  const [editAnnualRate, setEditAnnualRate] = useState(unit?.annual_rate || 0);
  const [editDailyRate, setEditDailyRate] = useState(unit?.daily_rate || 0);
  const [editStatus, setEditStatus] = useState(unit?.status || 'tersedia');
  const [editAreaM2, setEditAreaM2] = useState(unit?.area_m2 || 0);
  const [isSavingUnit, setIsSavingUnit] = useState(false);

  // New History Entry State
  const [showAddHistory, setShowAddHistory] = useState(false);
  const [newHistType, setNewHistType] = useState<'kepemilikan' | 'sewa' | 'peralihan' | 'pemeliharaan'>('sewa');
  const [newHistParty, setNewHistParty] = useState('');
  const [newHistIdNum, setNewHistIdNum] = useState('');
  const [newHistPhone, setNewHistPhone] = useState('');
  const [newHistProof, setNewHistProof] = useState('');
  const [newHistStartDate, setNewHistStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [newHistEndDate, setNewHistEndDate] = useState('');
  const [newHistPrice, setNewHistPrice] = useState(0);
  const [newHistNotes, setNewHistNotes] = useState('');
  const [isSavingHistory, setIsSavingHistory] = useState(false);

  // Quick Payment form state
  const [isSubmittingPay, setIsSubmittingPay] = useState(false);
  const [payAmount, setPayAmount] = useState<number>(unit?.monthly_rate || 250000);
  const [payMethod, setPayMethod] = useState<'tunai' | 'transfer' | 'qris'>('tunai');
  const [payNotes, setPayNotes] = useState<string>('');

  const { success, error } = useToast();
  const { isOnline, addOfflineTransaction } = useOfflineSync();

  // Load detailed unit data and ownership history
  const loadUnitDetailsAndHistory = async () => {
    if (!unit) return;
    try {
      setLoadingHistories(true);
      const res = await api.get(`/market/units/${unit.id}`);
      if (res.unit) {
        setUnitData(res.unit);
        setEditOwnerName(res.unit.owner_name || 'Pemerintah Desa Blederan / BUMDesa');
        setEditOwnershipStatus(res.unit.ownership_status || 'aset_desa_bumdes');
        setEditOwnershipProof(res.unit.ownership_proof || 'Buku Inventaris Desa & SK Kades Blederan');
        setEditRentalProof(res.unit.rental_proof || res.unit.agreementNumber || '');
        setEditPurchasePrice(res.unit.purchase_price || 0);
        setEditMonthlyRate(res.unit.monthly_rate || 0);
        setEditAnnualRate(res.unit.annual_rate || 0);
        setEditDailyRate(res.unit.daily_rate || 0);
        setEditStatus(res.unit.status || 'tersedia');
        setEditAreaM2(res.unit.area_m2 || 0);
      }
      setHistories(res.histories || []);
    } catch (err) {
      console.error('Failed to load unit details & history:', err);
    } finally {
      setLoadingHistories(false);
    }
  };

  useEffect(() => {
    if (unit) {
      setUnitData(unit);
      loadUnitDetailsAndHistory();
    }
  }, [unit?.id]);

  if (!unitData) return null;

  // Handle Save Unit Details
  const handleSaveUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingUnit(true);
    try {
      await api.put(`/market/units/${unitData.id}`, {
        owner_name: editOwnerName,
        ownership_status: editOwnershipStatus,
        ownership_proof: editOwnershipProof,
        rental_proof: editRentalProof,
        purchase_price: Number(editPurchasePrice),
        monthly_rate: Number(editMonthlyRate),
        annual_rate: Number(editAnnualRate),
        daily_rate: Number(editDailyRate),
        status: editStatus,
        area_m2: Number(editAreaM2)
      });

      success(`Data kios ${unitData.unit_code} berhasil diperbarui!`);
      setIsEditing(false);
      loadUnitDetailsAndHistory();
      if (onUnitUpdated) onUnitUpdated();
    } catch (err: any) {
      error(err.message || 'Gagal memperbarui data kios');
    } finally {
      setIsSavingUnit(false);
    }
  };

  // Handle Add History Entry
  const handleAddHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHistParty || !newHistStartDate) {
      error('Nama pihak dan tanggal mulai wajib diisi');
      return;
    }

    setIsSavingHistory(true);
    try {
      await api.post(`/market/units/${unitData.id}/history`, {
        change_type: newHistType,
        party_name: newHistParty,
        id_number: newHistIdNum,
        phone: newHistPhone,
        proof_document: newHistProof,
        start_date: newHistStartDate,
        end_date: newHistEndDate || null,
        price: Number(newHistPrice),
        notes: newHistNotes
      });

      success('Riwayat berhasil dicatat dalam buku register tempat usaha!');
      setShowAddHistory(false);
      // Reset form
      setNewHistParty('');
      setNewHistIdNum('');
      setNewHistPhone('');
      setNewHistProof('');
      setNewHistNotes('');
      setNewHistPrice(0);
      loadUnitDetailsAndHistory();
    } catch (err: any) {
      error(err.message || 'Gagal menambahkan riwayat');
    } finally {
      setIsSavingHistory(false);
    }
  };

  // Handle Delete History Entry
  const handleDeleteHistory = async (histId: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus data riwayat ini?')) return;
    try {
      await api.delete(`/market/units/history/${histId}`);
      success('Riwayat berhasil dihapus');
      loadUnitDetailsAndHistory();
    } catch (err: any) {
      error(err.message || 'Gagal menghapus riwayat');
    }
  };

  // Handle Quick Rent Payment
  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitData.merchantId) {
      error('Tempat usaha ini belum memiliki penyewa pedagang aktif');
      return;
    }

    setIsSubmittingPay(true);
    const payload = {
      merchant_id: unitData.merchantId,
      amount: Number(payAmount),
      method: payMethod,
      notes: payNotes || `Pembayaran sewa kios ${unitData.unit_code}`,
      idempotency_key: `pay-${unitData.unit_code}-${Date.now()}`
    };

    if (!isOnline) {
      addOfflineTransaction('market_payment', payload);
      setIsSubmittingPay(false);
      if (onPaymentSuccess) onPaymentSuccess();
      onClose();
      return;
    }

    try {
      const res = await api.post('/market/payments', payload);
      success(`Pembayaran berhasil dicatat! No. Kwitansi: ${res.referenceNumber}`);
      if (onPaymentSuccess) onPaymentSuccess();
      loadUnitDetailsAndHistory();
      setActiveTab('detil');
    } catch (err: any) {
      error(err.message || 'Gagal mencatat pembayaran');
    } finally {
      setIsSubmittingPay(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-base shadow-sm shadow-emerald-200">
              {unitData.unit_code}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-900 text-lg">{unitData.unit_code}</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-800 uppercase tracking-wide">
                  {unitData.unit_type.toUpperCase()}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(unitData.status)}`}>
                  {unitData.status.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                {unitData.zoneCode ? `${unitData.zoneCode}: ` : ''}{unitData.zoneName || 'Zona Pasar'} • Luas {unitData.area_m2} m²
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isEditing && activeTab === 'detil' && (
              <button
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-colors border border-indigo-200"
              >
                <Edit className="w-3.5 h-3.5" />
                Edit Kios
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center border-b border-slate-200 bg-white px-5 pt-2 text-xs font-bold">
          <button
            onClick={() => { setActiveTab('detil'); setIsEditing(false); }}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-all ${
              activeTab === 'detil'
                ? 'border-emerald-600 text-emerald-700 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            Detil & Kepemilikan Kios
          </button>

          <button
            onClick={() => { setActiveTab('riwayat'); setIsEditing(false); }}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-all ${
              activeTab === 'riwayat'
                ? 'border-emerald-600 text-emerald-700 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Riwayat Kepemilikan & Sewa ({histories.length})
          </button>

          <button
            onClick={() => { setActiveTab('bayar'); setIsEditing(false); }}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-all ${
              activeTab === 'bayar'
                ? 'border-emerald-600 text-emerald-700 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            Penyewa & Kasir Bayar
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 text-slate-800">
          {/* ========================================================================= */}
          {/* TAB 1: DETIL KIOS & KEPEMILIKAN */}
          {/* ========================================================================= */}
          {activeTab === 'detil' && (
            <div>
              {!isEditing ? (
                <div className="space-y-5">
                  {/* Grid Status & Harga Kios */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Status Hunian</span>
                      <span className={`inline-block mt-1 px-2.5 py-0.5 text-[11px] font-extrabold rounded-full border ${getStatusBadgeClass(unitData.status)}`}>
                        {unitData.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Harga Beli / Aset</span>
                      <p className="text-xs font-black text-slate-900 mt-1">
                        {unitData.purchase_price ? formatRupiah(unitData.purchase_price) : 'Rp 0'}
                      </p>
                    </div>

                    <div className="p-3 bg-emerald-50/70 rounded-2xl border border-emerald-200/80">
                      <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wide block">Harga Sewa / Bln</span>
                      <p className="text-xs font-black text-emerald-900 mt-1">
                        {formatRupiah(unitData.monthly_rate)}
                      </p>
                    </div>

                    <div className="p-3 bg-emerald-50/70 rounded-2xl border border-emerald-200/80">
                      <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wide block">Harga Sewa / Thn</span>
                      <p className="text-xs font-black text-emerald-900 mt-1">
                        {formatRupiah(unitData.annual_rate || (unitData.monthly_rate * 12))}
                      </p>
                    </div>
                  </div>

                  {/* Legal Ownership Box */}
                  <div className="bg-gradient-to-br from-indigo-50/60 to-slate-50 p-4 rounded-2xl border border-indigo-100 space-y-3">
                    <div className="flex items-center justify-between border-b border-indigo-100/80 pb-2">
                      <h4 className="text-xs font-extrabold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                        <Landmark className="w-4 h-4 text-indigo-700" />
                        Status Kepemilikan & Hak Penguasaan
                      </h4>
                      <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-lg text-[10px] font-bold uppercase">
                        {unitData.ownership_status === 'aset_desa_bumdes' ? 'Aset Desa / BUMDesa' : (unitData.ownership_status || 'Aset Desa')}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-[11px] text-slate-500 font-semibold block">Nama Pemilik:</span>
                        <p className="font-extrabold text-slate-900 text-sm mt-0.5">
                          {unitData.owner_name || 'Pemerintah Desa Blederan / BUMDesa Cipta Karya Mandiri'}
                        </p>
                      </div>

                      <div>
                        <span className="text-[11px] text-slate-500 font-semibold block">Bukti Kepemilikan:</span>
                        <p className="font-mono font-bold text-indigo-900 text-xs mt-0.5 flex items-center gap-1">
                          <BadgeCheck className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
                          {unitData.ownership_proof || 'Buku Inventaris Desa & SK Kades Blederan'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Lease / Rental Proof Box */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                      <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <FileCheck className="w-4 h-4 text-emerald-700" />
                        Status & Bukti Sewa Aktif
                      </h4>
                      <span className="text-[11px] font-mono font-bold text-slate-600">
                        {unitData.merchantName ? 'Aktif Disewa' : 'Tersedia'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-[11px] text-slate-500 font-semibold block">Penyewa / Pedagang Aktif:</span>
                        <p className="font-bold text-slate-900 mt-0.5">
                          {unitData.merchantName || '— (Belum ada pedagang penyewa) —'}
                        </p>
                        {unitData.merchantPhone && (
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-emerald-600" />
                            {unitData.merchantPhone}
                          </p>
                        )}
                      </div>

                      <div>
                        <span className="text-[11px] text-slate-500 font-semibold block">Bukti Dokumen Sewa:</span>
                        <p className="font-mono font-bold text-slate-800 text-xs mt-0.5 flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                          {unitData.rental_proof || unitData.occupancyAgreementNumber || '006/SP-SR/CKM/08/2026 (Surat Perjanjian Sewa Ruko)'}
                        </p>
                        {unitData.rateAgreed && (
                          <span className="text-[11px] text-emerald-700 font-bold block mt-0.5">
                            Tarif Kontrak: {formatRupiah(unitData.rateAgreed)}/bln
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Location & Specs */}
                  <div className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Dimensi Fisik</span>
                      <span className="font-bold text-slate-800">{unitData.area_m2} m² ({unitData.width} × {unitData.height} px denah)</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Tarif Harian (Retribusi)</span>
                      <span className="font-bold text-slate-800">{formatRupiah(unitData.daily_rate || 5000)} / hari</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">Posisi Koordinat Denah</span>
                      <span className="font-mono font-bold text-indigo-700">X: {Math.round(unitData.coord_x)}, Y: {Math.round(unitData.coord_y)}</span>
                    </div>
                  </div>
                </div>
              ) : (
                /* EDIT FORM */
                <form onSubmit={handleSaveUnit} className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                      <Edit className="w-4 h-4 text-indigo-600" />
                      Edit Detil Kios & Kepemilikan ({unitData.unit_code})
                    </h4>
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                    >
                      Batal
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Nama Pemilik *</label>
                      <input
                        type="text"
                        required
                        value={editOwnerName}
                        onChange={(e) => setEditOwnerName(e.target.value)}
                        placeholder="Contoh: Pemerintah Desa Blederan / BUMDesa"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold focus:bg-white focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Status Hak Kepemilikan *</label>
                      <select
                        value={editOwnershipStatus}
                        onChange={(e) => setEditOwnershipStatus(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:bg-white focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="aset_desa_bumdes">Aset Desa / BUMDesa</option>
                        <option value="hak_pakai">Hak Pakai Pedagang</option>
                        <option value="perorangan">Hak Milik Perorangan</option>
                        <option value="sewa_murni">Sewa Murni BUMDesa</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Bukti Kepemilikan (No. Sertifikat / SK) *</label>
                      <input
                        type="text"
                        value={editOwnershipProof}
                        onChange={(e) => setEditOwnershipProof(e.target.value)}
                        placeholder="Contoh: SHP No. 12/2021 atau Buku Inventaris Desa"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono focus:bg-white focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Bukti Sewa (No. Kontrak / Kuitansi)</label>
                      <input
                        type="text"
                        value={editRentalProof}
                        onChange={(e) => setEditRentalProof(e.target.value)}
                        placeholder="Contoh: 006/SP-SR/CKM/08/2026"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono focus:bg-white focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Status Operasional Kios *</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as any)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold focus:bg-white focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="tersedia">🔵 Tersedia (Siap Disewa)</option>
                        <option value="terisi">🟢 Terisi (Ada Pedagang)</option>
                        <option value="menunggak">🔴 Menunggak (Tunggakan Sewa)</option>
                        <option value="pemeliharaan">🟡 Pemeliharaan (Renovasi)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Luas Tempat Usaha (m²)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={editAreaM2}
                        onChange={(e) => setEditAreaM2(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Harga Beli / Nilai Aset (Rp)</label>
                      <input
                        type="number"
                        step="50000"
                        value={editPurchasePrice}
                        onChange={(e) => setEditPurchasePrice(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold font-mono text-emerald-700"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Harga Sewa Bulanan (Rp) *</label>
                      <input
                        type="number"
                        step="5000"
                        value={editMonthlyRate}
                        onChange={(e) => setEditMonthlyRate(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Harga Sewa Tahunan (Rp)</label>
                      <input
                        type="number"
                        step="50000"
                        value={editAnnualRate}
                        onChange={(e) => setEditAnnualRate(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Harga Sewa Harian / Retribusi (Rp)</label>
                      <input
                        type="number"
                        step="1000"
                        value={editDailyRate}
                        onChange={(e) => setEditDailyRate(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold transition-colors"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingUnit}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                    >
                      <Save className="w-4 h-4" />
                      {isSavingUnit ? 'Menyimpan...' : 'Simpan Perubahan Kios'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 2: RIWAYAT KEPEMILIKAN & SEWA (TIMELINE LOG) */}
          {/* ========================================================================= */}
          {activeTab === 'riwayat' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                    <History className="w-4 h-4 text-emerald-700" />
                    Buku Riwayat Kepemilikan, Sewa & Peralihan Hak
                  </h4>
                  <p className="text-xs text-slate-500">
                    Catatan historis lengkap pihak pemegang hak dan penyewa kios dari masa ke masa.
                  </p>
                </div>

                {!showAddHistory && (
                  <button
                    onClick={() => setShowAddHistory(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    + Tambah Riwayat Baru
                  </button>
                )}
              </div>

              {/* Form Tambah Riwayat Baru */}
              {showAddHistory && (
                <form onSubmit={handleAddHistory} className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-200 space-y-3 text-xs">
                  <div className="flex items-center justify-between pb-1.5 border-b border-emerald-200">
                    <h5 className="font-bold text-emerald-950 flex items-center gap-1">
                      <Plus className="w-4 h-4 text-emerald-700" />
                      Catat Riwayat Baru untuk Kios {unitData.unit_code}
                    </h5>
                    <button
                      type="button"
                      onClick={() => setShowAddHistory(false)}
                      className="text-slate-400 hover:text-slate-600 font-semibold"
                    >
                      Batal
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Jenis Peristiwa / Hubungan *</label>
                      <select
                        value={newHistType}
                        onChange={(e) => setNewHistType(e.target.value as any)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold"
                      >
                        <option value="sewa">Sewa Menyewa (Kontrak Pedagang)</option>
                        <option value="kepemilikan">Kepemilikan / Hak Pakai Awal</option>
                        <option value="peralihan">Peralihan Hak / Take Over</option>
                        <option value="pemeliharaan">Renovasi / Pemeliharaan Besar</option>
                      </select>
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="font-bold text-slate-700">Nama Pihak (Pemilik / Penyewa) *</label>
                      <input
                        type="text"
                        required
                        value={newHistParty}
                        onChange={(e) => setNewHistParty(e.target.value)}
                        placeholder="Contoh: H. Samsul Arifin / Toko Barokah"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-600">NIK / Nomor KTP</label>
                      <input
                        type="text"
                        value={newHistIdNum}
                        onChange={(e) => setNewHistIdNum(e.target.value)}
                        placeholder="3302xxxxxxxx"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-600">No. HP / WA</label>
                      <input
                        type="text"
                        value={newHistPhone}
                        onChange={(e) => setNewHistPhone(e.target.value)}
                        placeholder="0812xxxx"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-600">Nomor Bukti Dokumen</label>
                      <input
                        type="text"
                        value={newHistProof}
                        onChange={(e) => setNewHistProof(e.target.value)}
                        placeholder="Contoh: 006/SP-SR/CKM/08/2026"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Tanggal Mulai Berlaku *</label>
                      <input
                        type="date"
                        required
                        value={newHistStartDate}
                        onChange={(e) => setNewHistStartDate(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-600">Tanggal Berakhir (Opsional)</label>
                      <input
                        type="date"
                        value={newHistEndDate}
                        onChange={(e) => setNewHistEndDate(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Nilai Transaksi (Rp)</label>
                      <input
                        type="number"
                        value={newHistPrice || ''}
                        onChange={(e) => setNewHistPrice(Number(e.target.value))}
                        placeholder="0"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-600">Catatan Tambahan / Keterangan</label>
                    <input
                      type="text"
                      value={newHistNotes}
                      onChange={(e) => setNewHistNotes(e.target.value)}
                      placeholder="Contoh: Sewa 1 tahun lunas di awal, fasilitas rolling door baik"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddHistory(false)}
                      className="px-3 py-1.5 bg-slate-200 text-slate-700 rounded-xl font-semibold"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingHistory}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-sm disabled:opacity-50"
                    >
                      {isSavingHistory ? 'Menyimpan...' : 'Simpan Riwayat'}
                    </button>
                  </div>
                </form>
              )}

              {/* History Timeline List */}
              {loadingHistories ? (
                <div className="py-8 text-center text-slate-400 text-xs">Memuat riwayat tempat usaha...</div>
              ) : histories.length > 0 ? (
                <div className="space-y-3">
                  {histories.map((h, idx) => (
                    <div key={h.id || idx} className="p-4 bg-slate-50 hover:bg-slate-100/70 rounded-2xl border border-slate-200 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                            h.change_type === 'kepemilikan' ? 'bg-indigo-100 text-indigo-800 border border-indigo-200' :
                            h.change_type === 'peralihan' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                            h.change_type === 'pemeliharaan' ? 'bg-slate-200 text-slate-700' :
                            'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}>
                            {h.change_type.toUpperCase()}
                          </span>
                          <span className="font-extrabold text-slate-900 text-sm">{h.party_name}</span>
                          {h.phone && <span className="text-slate-500 font-mono text-[11px]">({h.phone})</span>}
                        </div>

                        <div className="text-slate-600 flex flex-wrap items-center gap-3 text-[11px]">
                          <span>
                            📅 Periode: <strong>{formatTanggal(h.start_date)}</strong> s/d <strong>{h.end_date ? formatTanggal(h.end_date) : 'Sekarang'}</strong>
                          </span>
                          {h.proof_document && (
                            <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                              📄 {h.proof_document}
                            </span>
                          )}
                          {h.price && h.price > 0 && (
                            <span className="font-bold text-emerald-700 font-mono">
                              💰 {formatRupiah(h.price)}
                            </span>
                          )}
                        </div>

                        {h.notes && (
                          <p className="text-[11px] text-slate-500 italic mt-0.5">
                            "{h.notes}"
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => handleDeleteHistory(h.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors self-end sm:self-auto"
                        title="Hapus riwayat ini"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                /* Empty state with auto-generated initial history record recommendation */
                <div className="p-6 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-center space-y-2">
                  <History className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">Belum ada catatan riwayat manual untuk tempat usaha ini.</p>
                  <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                    Kios ini tercatat berpemilik resmi <strong>{unitData.owner_name || 'Pemerintah Desa Blederan / BUMDesa'}</strong> dengan bukti <strong>{unitData.ownership_proof || 'Buku Inventaris Desa'}</strong>.
                  </p>
                  <button
                    onClick={() => {
                      setShowAddHistory(true);
                      setNewHistType('kepemilikan');
                      setNewHistParty(unitData.owner_name || 'Pemerintah Desa Blederan');
                      setNewHistProof(unitData.ownership_proof || 'Buku Inventaris Desa No. INV-ASET-042');
                      setNewHistStartDate('2021-01-01');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold border border-indigo-200 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Catat Kepemilikan Awal
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 3: PENYEWA & KASIR BAYAR LAPANGAN */}
          {/* ========================================================================= */}
          {activeTab === 'bayar' && (
            <div className="space-y-4">
              {unitData.merchantName ? (
                <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 space-y-3 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-emerald-200/80">
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Pedagang Penyewa Aktif</span>
                      <h4 className="font-extrabold text-slate-900 text-sm">{unitData.merchantName}</h4>
                      <p className="text-[11px] text-slate-500">Kode Pedagang: {unitData.merchantCode || '-'}</p>
                    </div>
                    {unitData.merchantPhone && (
                      <a
                        href={`https://wa.me/${unitData.merchantPhone.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-sm transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Hubungi WA
                      </a>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Tarif Sewa Kesepakatan:</span>
                      <span className="font-bold text-slate-900">{formatRupiah(unitData.rateAgreed || unitData.monthly_rate)} / bulan</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Nomor Surat Kontrak:</span>
                      <span className="font-mono font-bold text-slate-800">{unitData.occupancyAgreementNumber || unitData.rental_proof || '006/SP-SR/CKM/08/2026'}</span>
                    </div>
                  </div>

                  {unitData.totalDue !== undefined && unitData.totalDue > 0 && (
                    <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 flex items-center justify-between text-rose-700">
                      <span className="font-bold flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4" />
                        Total Tunggakan Sewa:
                      </span>
                      <span className="font-black text-sm">{formatRupiah(unitData.totalDue)}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-6 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-500 space-y-1">
                  <Store className="w-8 h-8 text-slate-400 mx-auto mb-1" />
                  <p className="font-bold text-slate-700">Tempat Usaha Sedang Kosong / Belum Ada Kontrak Sewa</p>
                  <p className="text-[11px]">Untuk menyewakan tempat ini, silakan buat kontrak melalui menu Persuratan atau daftarkan hunian baru.</p>
                </div>
              )}

              {/* Form Bayar Cepat */}
              {unitData.merchantName && (
                <form onSubmit={handlePay} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 text-xs">
                  <h5 className="font-extrabold text-slate-800 flex items-center gap-1.5 pb-1 border-b border-slate-200">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    Form Bayar Cepat Sewa / Retribusi di Lapangan
                  </h5>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Nominal Pembayaran Diterima (Rp) *</label>
                    <input
                      type="number"
                      required
                      value={payAmount}
                      onChange={(e) => setPayAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold font-mono text-emerald-800 focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-700">Metode Pembayaran</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['tunai', 'transfer', 'qris'] as const).map((m) => (
                        <button
                          type="button"
                          key={m}
                          onClick={() => setPayMethod(m)}
                          className={`py-2 text-xs font-extrabold rounded-xl border transition-all ${
                            payMethod === m
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {m.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Catatan Pembayaran / Kuitansi</label>
                    <input
                      type="text"
                      placeholder="Contoh: Pembayaran sewa kios Oktober 2026 lunas"
                      value={payNotes}
                      onChange={(e) => setPayNotes(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingPay}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <DollarSign className="w-4 h-4" />
                    {isSubmittingPay ? 'Mencatat Pembayaran...' : 'Simpan Pembayaran & Buat Kwitansi'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-400 font-mono">
            ID Kios: {unitData.id.slice(0, 12)}...
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 font-bold text-slate-700 bg-slate-200 hover:bg-slate-300 rounded-xl transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
export default UnitDetailsModal;
