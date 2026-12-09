import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Merchant } from '../../types';
import { formatRupiah, getStatusBadgeClass } from '../../utils/formatters';
import { Users, Plus, Search, Phone, CreditCard, AlertCircle, CheckCircle, X, Pencil, Trash2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

export function MerchantList() {
  const { hasRole } = useAuth();
  const canManageMerchants = hasRole('admin', 'direktur', 'bendahara', 'petugas_pasar');
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMerchantId, setEditingMerchantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const {
    currentPage,
    setCurrentPage,
    paginatedItems: paginatedMerchants,
    totalItems,
    pageSize
  } = usePagination(merchants, 50);

  // Form states
  const [fullName, setFullName] = useState('');
  const [nik, setNik] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [businessType, setBusinessType] = useState('sembako');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { success, error } = useToast();

  const loadMerchants = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/market/merchants?search=${encodeURIComponent(search)}`);
      setMerchants(res.merchants || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMerchants();
  }, [search]);

  const resetForm = () => {
    setFullName('');
    setNik('');
    setPhone('');
    setAddress('');
    setBusinessType('sembako');
  };

  const handleOpenAddMerchant = () => {
    setEditingMerchantId(null);
    resetForm();
    setShowAddModal(true);
  };

  const handleOpenEditMerchant = (m: Merchant) => {
    setEditingMerchantId(m.id);
    setFullName(m.full_name);
    setNik(m.nik || '');
    setPhone(m.phone || '');
    setAddress(m.address || '');
    setBusinessType(m.business_type || 'sembako');
    setShowAddModal(true);
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setEditingMerchantId(null);
    resetForm();
  };

  const handleSubmitMerchant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName) {
      error('Nama lengkap pedagang wajib diisi');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingMerchantId) {
        await api.put(`/market/merchants/${editingMerchantId}`, {
          full_name: fullName,
          nik,
          phone,
          address,
          business_type: businessType
        });
        success(`Pedagang ${fullName} berhasil diperbarui`);
      } else {
        await api.post('/market/merchants', {
          full_name: fullName,
          nik,
          phone,
          address,
          business_type: businessType
        });
        success(`Pedagang ${fullName} berhasil didaftarkan`);
      }
      setShowAddModal(false);
      setEditingMerchantId(null);
      // Reset form
      resetForm();
      loadMerchants();
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan data pedagang');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteMerchant = async (m: Merchant) => {
    if (
      !window.confirm(
        `Apakah Anda yakin ingin menghapus pedagang "${m.full_name}" (${m.merchant_code})? Pedagang dengan okupansi aktif atau tagihan yang belum lunas tidak dapat dihapus.`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/market/merchants/${m.id}`);
      success(`Pedagang ${m.full_name} berhasil dihapus`);
      loadMerchants();
    } catch (err: any) {
      error(err.message || 'Gagal menghapus pedagang');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Data Pedagang Pasar Desa</h2>
            <p className="text-xs text-slate-500">
              Registrasi pedagang, nomor identitas KTP (NIK), kontak, dan status kepemilikan sewa kios.
            </p>
          </div>
        </div>

        <button
          onClick={handleOpenAddMerchant}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Daftar Pedagang Baru
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama pedagang, NIK, atau nomor registrasi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">No. Registrasi</th>
                <th className="py-3 px-4">Nama Pedagang</th>
                <th className="py-3 px-4">NIK (KTP)</th>
                <th className="py-3 px-4">No. WhatsApp / HP</th>
                <th className="py-3 px-4">Alamat Domisili</th>
                <th className="py-3 px-4 text-center">Tempat Usaha</th>
                <th className="py-3 px-4 text-right">Tunggakan</th>
                <th className="py-3 px-4 text-center">Status</th>
                {canManageMerchants && <th className="py-3 px-4 text-center">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedMerchants.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">{m.merchant_code}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{m.full_name}</td>
                  <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">{m.nik || '-'}</td>
                  <td className="py-3 px-4">
                    {m.phone ? (
                      <span className="flex items-center gap-1 text-slate-700 font-medium">
                        <Phone className="w-3 h-3 text-emerald-600" />
                        {m.phone}
                      </span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-600 truncate max-w-xs">{m.address || '-'}</td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                      {m.activeUnitsCount || 0} Unit
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-rose-600">
                    {m.totalArrears && m.totalArrears > 0 ? formatRupiah(m.totalArrears) : '-'}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(m.status)}`}>
                      {m.status.toUpperCase()}
                    </span>
                  </td>
                  {canManageMerchants && (
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEditMerchant(m)}
                          title={`Ubah data ${m.full_name}`}
                          className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 border border-emerald-200 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMerchant(m)}
                          title={`Hapus ${m.full_name}`}
                          className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 border border-rose-200 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  )}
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

      {/* Add Merchant Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">{editingMerchantId ? 'Ubah Data Pedagang' : 'Registrasi Pedagang Baru'}</h3>
              <button
                onClick={handleCloseModal}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitMerchant} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap Pedagang *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Bpk. H. Slamet Riyadi"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-semibold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor Induk Kependudukan (NIK KTP)</label>
                <input
                  type="text"
                  maxLength={16}
                  placeholder="16 digit NIK"
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor WhatsApp / Telepon</label>
                <input
                  type="text"
                  placeholder="Contoh: 08123456789"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jenis Dagangan / Usaha</label>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="sembako">Sembako & Kelontong</option>
                  <option value="kuliner">Warung Makan & Minuman</option>
                  <option value="sayur_mayur">Sayur-Mayur & Buah</option>
                  <option value="daging_ikan">Daging & Ikan Segar</option>
                  <option value="pakaian">Pakaian & Konveksi</option>
                  <option value="lainnya">Jasa & Lain-lain</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Alamat Tempat Tinggal</label>
                <textarea
                  rows={2}
                  placeholder="RT/RW dan nama dusun/desa"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-3 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'Menyimpan...' : editingMerchantId ? 'Simpan Perubahan' : 'Simpan Data Pedagang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
