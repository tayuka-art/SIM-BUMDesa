import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { InfoButton } from '../../components/common/InfoButton';
import { ChartOfAccount, BusinessUnit } from '../../types';
import { formatRupiah } from '../../utils/formatters';
import { 
  Layers, 
  Plus, 
  Search, 
  Filter, 
  X, 
  Pencil, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle, 
  Building2, 
  ShieldAlert 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

export function ChartOfAccountsPage() {
  const [accounts, setAccounts] = useState<ChartOfAccount[]>([]);
  const [businessUnits, setBusinessUnits] = useState<BusinessUnit[]>([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterUnit, setFilterUnit] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<ChartOfAccount | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<ChartOfAccount | null>(null);
  const [loading, setLoading] = useState(true);

  // Form states
  const [accountCode, setAccountCode] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountType, setAccountType] = useState<'aset' | 'kewajiban' | 'ekuitas' | 'pendapatan' | 'beban'>('aset');
  const [normalBalance, setNormalBalance] = useState<'debit' | 'credit'>('debit');
  const [businessUnitId, setBusinessUnitId] = useState<string>('');
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user } = useAuth();
  const { success, error } = useToast();

  const loadCOA = async () => {
    try {
      setLoading(true);
      const [cRes, oRes] = await Promise.all([
        api.get('/accounting/coa?include_inactive=true'),
        api.get('/organization')
      ]);
      setAccounts(cRes.accounts || []);
      setBusinessUnits(oRes.businessUnits || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCOA();
  }, []);

  const handleOpenAdd = () => {
    setAccountCode('');
    setAccountName('');
    setAccountType('aset');
    setNormalBalance('debit');
    setBusinessUnitId('');
    setIsActive(true);
    setShowAddModal(true);
  };

  const handleOpenEdit = (a: ChartOfAccount) => {
    setEditingAccount(a);
    setAccountCode(a.account_code);
    setAccountName(a.account_name);
    setAccountType(a.account_type);
    setNormalBalance(a.normal_balance);
    setBusinessUnitId(a.business_unit_id || '');
    setIsActive(a.is_active !== undefined ? Boolean(a.is_active) : true);
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountCode.trim() || !accountName.trim()) {
      error('Lengkapi kode dan nama akun');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post('/accounting/coa', {
        account_code: accountCode.trim(),
        account_name: accountName.trim(),
        account_type: accountType,
        normal_balance: normalBalance,
        business_unit_id: businessUnitId || null
      });
      success(`Akun ${accountCode} - ${accountName} berhasil ditambahkan`);
      setShowAddModal(false);
      loadCOA();
    } catch (err: any) {
      error(err.message || 'Gagal menambahkan akun');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    if (!accountCode.trim() || !accountName.trim()) {
      error('Lengkapi kode dan nama akun');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.put(`/accounting/coa/${editingAccount.id}`, {
        account_code: accountCode.trim(),
        account_name: accountName.trim(),
        account_type: accountType,
        normal_balance: normalBalance,
        business_unit_id: businessUnitId || null,
        is_active: isActive
      });
      success(res.message || `Akun ${accountCode} berhasil diperbarui`);
      setEditingAccount(null);
      loadCOA();
    } catch (err: any) {
      error(err.message || 'Gagal memperbarui akun');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletingAccount) return;
    setIsSubmitting(true);
    try {
      const res = await api.delete(`/accounting/coa/${deletingAccount.id}`);
      success(res.message || `Akun ${deletingAccount.account_code} berhasil dihapus`);
      setDeletingAccount(null);
      loadCOA();
    } catch (err: any) {
      error(err.message || 'Gagal menghapus akun');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = accounts.filter((a) => {
    if (filterType && a.account_type !== filterType) return false;
    if (filterUnit && a.business_unit_id !== filterUnit) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        a.account_code.toLowerCase().includes(q) ||
        a.account_name.toLowerCase().includes(q) ||
        (a.businessUnitName && a.businessUnitName.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const {
    currentPage,
    setCurrentPage,
    paginatedItems: paginatedAccounts,
    totalItems,
    pageSize
  } = usePagination(filtered, 50);

  const getAccountTypeBadge = (type: string) => {
    switch (type) {
      case 'aset':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'kewajiban':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'ekuitas':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'pendapatan':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'beban':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Bagan Akun Standar BUMDesa (COA)</h2>
            <p className="text-xs text-slate-500">
              Klasifikasi Akun Standar SAK Entitas Privat & Permendesa No. 3/2021: Aset, Kewajiban, Ekuitas, Pendapatan, dan Beban.
            </p>
          </div>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Tambah Akun COA
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-3 items-center text-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari kode akun, nama rekening, atau unit usaha..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-900"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-slate-700"
        >
          <option value="">Semua Golongan Akun</option>
          <option value="aset">1. Aset</option>
          <option value="kewajiban">2. Kewajiban</option>
          <option value="ekuitas">3. Ekuitas</option>
          <option value="pendapatan">4. Pendapatan</option>
          <option value="beban">5. Beban</option>
        </select>

        <select
          value={filterUnit}
          onChange={(e) => setFilterUnit(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-slate-700"
        >
          <option value="">Semua Unit Usaha</option>
          {businessUnits.map((u) => (
            <option key={u.id} value={u.id}>
              {u.code} - {u.name}
            </option>
          ))}
        </select>
      </div>

      {/* COA Accounts Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 text-[11px]">
              <tr>
                <th className="py-3 px-4">Kode Akun</th>
                <th className="py-3 px-4">Nama Rekening / Akun</th>
                <th className="py-3 px-4">Golongan</th>
                <th className="py-3 px-4">Unit Usaha BUMDes</th>
                <th className="py-3 px-4 text-center">Saldo Normal</th>
                <th className="py-3 px-4 text-right">Saldo Berjalan</th>
                <th className="py-3 px-4 text-center w-28">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedAccounts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Tidak ada akun COA ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedAccounts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4 font-mono font-bold text-blue-700">
                      {a.account_code}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">
                      <div className="flex items-center gap-1.5">
                        <span>{a.account_name}</span>
                        {a.is_active === 0 && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-200 text-slate-600">
                            NONAKTIF
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase ${getAccountTypeBadge(a.account_type)}`}>
                        {a.account_type}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {a.businessUnitName ? (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[10px] border border-slate-200">
                          {a.businessUnitName}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[10px] italic">
                          Umum / Konsolidasi
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        a.normal_balance === 'debit' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'
                      }`}>
                        {a.normal_balance.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                      {formatRupiah(a.currentBalance || 0)}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(a)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[11px] font-bold transition-colors shadow-2xs"
                          title="Edit Akun COA"
                        >
                          <Pencil className="w-3 h-3 text-amber-600" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingAccount(a)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Hapus Akun"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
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

      {/* MODAL TAMBAH AKUN COA */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-blue-50/70">
              <div className="flex items-center gap-2 text-blue-900">
                <div className="p-1.5 rounded-lg bg-blue-600 text-white shadow-xs">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2"><h3 className="font-bold text-slate-900 text-sm">Tambah Akun COA Baru</h3><InfoButton helpKey="form-coa" /></div>
                  <p className="text-[11px] text-slate-500">Bagan Akun Standar BUMDesa</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddAccount} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Kode Akun *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 1.1.01.05 atau 4.1.02.01"
                  value={accountCode}
                  onChange={(e) => setAccountCode(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Rekening / Akun *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Kas Kecil Operasional Lapangan"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Golongan Akun
                  </label>
                  <select
                    value={accountType}
                    onChange={(e) => {
                      const t = e.target.value as any;
                      setAccountType(t);
                      if (t === 'aset' || t === 'beban') setNormalBalance('debit');
                      else setNormalBalance('credit');
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800"
                  >
                    <option value="aset">1. Aset</option>
                    <option value="kewajiban">2. Kewajiban</option>
                    <option value="ekuitas">3. Ekuitas</option>
                    <option value="pendapatan">4. Pendapatan</option>
                    <option value="beban">5. Beban</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Saldo Normal
                  </label>
                  <select
                    value={normalBalance}
                    onChange={(e) => setNormalBalance(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                  >
                    <option value="debit">DEBIT</option>
                    <option value="credit">KREDIT</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Unit Usaha (Opsional)
                </label>
                <select
                  value={businessUnitId}
                  onChange={(e) => setBusinessUnitId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-800"
                >
                  <option value="">-- Umum / Konsolidasi BUMDesa --</option>
                  {businessUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} - {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors disabled:opacity-50 shadow-sm"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Akun'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT AKUN COA */}
      {editingAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-amber-50/70">
              <div className="flex items-center gap-2 text-amber-900">
                <div className="p-1.5 rounded-lg bg-amber-600 text-white shadow-xs">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Edit Akun COA</h3>
                  <p className="text-[11px] text-slate-500 font-mono">{editingAccount.account_code}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateAccount} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Kode Akun *
                </label>
                <input
                  type="text"
                  required
                  value={accountCode}
                  onChange={(e) => setAccountCode(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Rekening / Akun *
                </label>
                <input
                  type="text"
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Golongan Akun
                  </label>
                  <select
                    value={accountType}
                    onChange={(e) => {
                      const t = e.target.value as any;
                      setAccountType(t);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800"
                  >
                    <option value="aset">1. Aset</option>
                    <option value="kewajiban">2. Kewajiban</option>
                    <option value="ekuitas">3. Ekuitas</option>
                    <option value="pendapatan">4. Pendapatan</option>
                    <option value="beban">5. Beban</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Saldo Normal
                  </label>
                  <select
                    value={normalBalance}
                    onChange={(e) => setNormalBalance(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                  >
                    <option value="debit">DEBIT</option>
                    <option value="credit">KREDIT</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Unit Usaha
                </label>
                <select
                  value={businessUnitId}
                  onChange={(e) => setBusinessUnitId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-800"
                >
                  <option value="">-- Umum / Konsolidasi BUMDesa --</option>
                  {businessUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} - {u.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Aktif */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                  />
                  <span className="font-semibold text-slate-800">
                    Status Akun Aktif (Dapat digunakan dalam Jurnal)
                  </span>
                </label>
                <p className="text-[10px] text-slate-400 mt-1 pl-6">
                  Jika dinonaktifkan, akun ini tidak akan muncul pada pilihan pencatatan jurnal umum baru.
                </p>
              </div>

              {/* Info saldo berjalan */}
              {editingAccount.currentBalance !== undefined && editingAccount.currentBalance !== 0 && (
                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-[11px] flex items-center justify-between">
                  <span>Saldo Berjalan Saat Ini:</span>
                  <strong className="font-mono">{formatRupiah(editingAccount.currentBalance)}</strong>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold transition-colors disabled:opacity-50 shadow-sm"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS */}
      {deletingAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 text-xs">
            <div className="flex items-center gap-3 text-rose-600 pb-3 border-b border-slate-100">
              <AlertTriangle className="w-6 h-6" />
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Hapus Akun COA?</h4>
                <p className="text-[11px] text-slate-500 font-mono">{deletingAccount.account_code}</p>
              </div>
            </div>

            <p className="text-slate-600 leading-relaxed">
              Apakah Anda yakin ingin menghapus akun <strong className="text-slate-800">{deletingAccount.account_code} - {deletingAccount.account_name}</strong>?
            </p>
            <p className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
              Catatan: Akun yang sudah memiliki riwayat mutasi transaksi jurnal tidak dapat dihapus untuk menjaga keutuhan laporan keuangan.
            </p>

            <div className="pt-2 flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setDeletingAccount(null)}
                className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isSubmitting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold transition-colors disabled:opacity-50 shadow-sm"
              >
                {isSubmitting ? 'Menghapus...' : 'Ya, Hapus Akun'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
