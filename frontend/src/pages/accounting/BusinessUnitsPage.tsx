import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../../services/api';
import { BusinessUnit } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  Building2,
  Store,
  Sprout,
  Fish,
  ShoppingBag,
  Briefcase,
  Palmtree,
  Droplets,
  Coins,
  Recycle,
  Search,
  Filter,
  Plus,
  Pencil,
  Trash2,
  Phone,
  Mail,
  User,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  LayoutGrid,
  List,
  RefreshCw,
  X,
  ShieldAlert,
  ArrowRight,
  Layers
} from 'lucide-react';

export const UNIT_TYPES = [
  { value: 'pasar', label: 'Pasar Desa / Kios & Los', icon: Store, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { value: 'peternakan', label: 'Peternakan Ternak', icon: Briefcase, color: 'text-amber-700 bg-amber-50 border-amber-200' },
  { value: 'pertanian', label: 'Pertanian & Perkebunan', icon: Sprout, color: 'text-green-700 bg-green-50 border-green-200' },
  { value: 'perikanan', label: 'Perikanan & Bioflok', icon: Fish, color: 'text-cyan-700 bg-cyan-50 border-cyan-200' },
  { value: 'perdagangan', label: 'Perdagangan & Toko Saprodi', icon: ShoppingBag, color: 'text-blue-700 bg-blue-50 border-blue-200' },
  { value: 'jasa', label: 'Jasa & Penyewaan Alat', icon: Briefcase, color: 'text-purple-700 bg-purple-50 border-purple-200' },
  { value: 'pariwisata', label: 'Pariwisata & Edukasi Desa', icon: Palmtree, color: 'text-rose-700 bg-rose-50 border-rose-200' },
  { value: 'air_bersih', label: 'Air Bersih & Sanitasi (HIPPAM)', icon: Droplets, color: 'text-sky-700 bg-sky-50 border-sky-200' },
  { value: 'keuangan_mikro', label: 'Keuangan Mikro & USP BUMDesa', icon: Coins, color: 'text-teal-700 bg-teal-50 border-teal-200' },
  { value: 'pengolahan_sampah', label: 'Pengolahan Sampah (TPS3R)', icon: Recycle, color: 'text-lime-700 bg-lime-50 border-lime-200' },
  { value: 'lainnya', label: 'Sektor Usaha Lainnya', icon: Building2, color: 'text-slate-700 bg-slate-50 border-slate-200' }
];

export function getUnitTypeMeta(type: string) {
  const match = UNIT_TYPES.find((t) => t.value === type);
  return (
    match || {
      value: type,
      label: type.toUpperCase(),
      icon: Building2,
      color: 'text-slate-700 bg-slate-50 border-slate-200'
    }
  );
}

export function BusinessUnitsPage() {
  const [units, setUnits] = useState<BusinessUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUnit, setEditingUnit] = useState<BusinessUnit | null>(null);
  const [deletingUnit, setDeletingUnit] = useState<BusinessUnit | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Fields
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    unit_type: 'pasar',
    description: '',
    manager_name: '',
    phone: '',
    email: '',
    is_active: true
  });
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);

  const { user } = useAuth();
  const { success, error } = useToast();

  const isAuthorized = user?.role === 'admin' || user?.role === 'bendahara' || user?.role === 'direktur';

  const loadBusinessUnits = async () => {
    try {
      setLoading(true);
      const res = await api.get('/accounting/business-units');
      setUnits(res.units || []);
    } catch (err: any) {
      error(err.message || 'Gagal memuat daftar unit usaha');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBusinessUnits();
  }, []);

  // Filtered Business Units
  const filteredUnits = useMemo(() => {
    return units.filter((u) => {
      const matchSearch =
        search.trim() === '' ||
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.code.toLowerCase().includes(search.toLowerCase()) ||
        (u.manager_name && u.manager_name.toLowerCase().includes(search.toLowerCase())) ||
        (u.description && u.description.toLowerCase().includes(search.toLowerCase()));

      const matchType = selectedType === 'all' || u.unit_type === selectedType;

      const isActive = typeof u.is_active === 'number' ? u.is_active === 1 : Boolean(u.is_active);
      const matchStatus =
        selectedStatus === 'all' ||
        (selectedStatus === 'active' && isActive) ||
        (selectedStatus === 'inactive' && !isActive);

      return matchSearch && matchType && matchStatus;
    });
  }, [units, search, selectedType, selectedStatus]);

  // Statistics
  const stats = useMemo(() => {
    const total = units.length;
    const active = units.filter((u) => (typeof u.is_active === 'number' ? u.is_active === 1 : Boolean(u.is_active))).length;
    const inactive = total - active;
    const uniqueTypes = new Set(units.map((u) => u.unit_type)).size;
    return { total, active, inactive, uniqueTypes };
  }, [units]);

  // Handle open Add Modal
  const handleOpenAdd = () => {
    const defaultType = 'pariwisata';
    const prefix = defaultType.slice(0, 4).toUpperCase();
    const nextNum = String(units.length + 1).padStart(2, '0');
    setFormData({
      code: `${prefix}-${nextNum}`,
      name: '',
      unit_type: defaultType,
      description: '',
      manager_name: '',
      phone: '',
      email: '',
      is_active: true
    });
    setCodeManuallyEdited(false);
    setShowAddModal(true);
  };

  // Change type in Add Modal & auto-suggest code
  const handleTypeChange = (newType: string) => {
    if (!codeManuallyEdited) {
      const prefix = newType.slice(0, 4).toUpperCase();
      const existingOfThisType = units.filter((u) => u.unit_type === newType).length;
      const nextNum = String(existingOfThisType + 1).padStart(2, '0');
      setFormData((prev) => ({
        ...prev,
        unit_type: newType,
        code: `${prefix}-${nextNum}`
      }));
    } else {
      setFormData((prev) => ({ ...prev, unit_type: newType }));
    }
  };

  // Handle open Edit Modal
  const handleOpenEdit = (unit: BusinessUnit) => {
    setEditingUnit(unit);
    setFormData({
      code: unit.code,
      name: unit.name,
      unit_type: unit.unit_type,
      description: unit.description || '',
      manager_name: unit.manager_name || '',
      phone: unit.phone || '',
      email: unit.email || '',
      is_active: typeof unit.is_active === 'number' ? unit.is_active === 1 : Boolean(unit.is_active)
    });
  };

  // Submit Add
  const handleSubmitAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      error('Nama unit usaha wajib diisi');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.post('/accounting/business-units', {
        ...formData,
        code: formData.code.trim().toUpperCase()
      });
      success(`Unit usaha "${formData.name.trim()}" berhasil ditambahkan`);
      setShowAddModal(false);
      loadBusinessUnits();
    } catch (err: any) {
      error(err.message || 'Gagal menambahkan unit usaha');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Edit
  const handleSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUnit) return;
    if (!formData.name.trim()) {
      error('Nama unit usaha wajib diisi');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.put(`/accounting/business-units/${editingUnit.id}`, {
        ...formData,
        code: formData.code.trim().toUpperCase()
      });
      success(`Unit usaha "${formData.name.trim()}" berhasil diperbarui`);
      setEditingUnit(null);
      loadBusinessUnits();
    } catch (err: any) {
      error(err.message || 'Gagal memperbarui unit usaha');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Active Status
  const handleToggleStatus = async (unit: BusinessUnit) => {
    try {
      const res = await api.patch(`/accounting/business-units/${unit.id}/status`);
      success(res.message || 'Status unit usaha berhasil diubah');
      loadBusinessUnits();
    } catch (err: any) {
      error(err.message || 'Gagal mengubah status unit usaha');
    }
  };

  // Submit Delete or Deactivate
  const handleDeleteConfirm = async () => {
    if (!deletingUnit) return;

    try {
      setIsSubmitting(true);
      const res = await api.delete(`/accounting/business-units/${deletingUnit.id}`);
      success(res.message || 'Unit usaha berhasil dihapus');
      setDeletingUnit(null);
      loadBusinessUnits();
    } catch (err: any) {
      error(err.message || 'Gagal menghapus unit usaha');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner / Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 flex-shrink-0">
            <Building2 className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Unit Usaha BUMDesa</h1>
            <p className="text-sm text-slate-500 mt-1">
              Kelola master unit usaha, sektor bisnis otonom, penanggung jawab operasional, dan pemetaan pembukuan akuntansi terpadu.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            onClick={loadBusinessUnits}
            disabled={loading}
            className="p-2.5 text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors"
            title="Segarkan Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>

          {isAuthorized && (
            <button
              onClick={handleOpenAdd}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm rounded-xl shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Unit Usaha</span>
            </button>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Unit Usaha</p>
            <p className="text-xl font-bold text-slate-900">{stats.total} Unit</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Unit Usaha Aktif</p>
            <p className="text-xl font-bold text-emerald-600">{stats.active} Unit</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-slate-100 text-slate-600 rounded-lg">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Unit Non-Aktif</p>
            <p className="text-xl font-bold text-slate-600">{stats.inactive} Unit</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-purple-600 rounded-lg">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Sektor Terdaftar</p>
            <p className="text-xl font-bold text-purple-600">{stats.uniqueTypes} Sektor</p>
          </div>
        </div>
      </div>

      {/* Filter and View Options */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex flex-1 flex-col sm:flex-row items-center gap-3 w-full">
          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari kode, nama unit, penanggung jawab..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sektor Filter */}
          <div className="relative w-full sm:w-56">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-700"
            >
              <option value="all">Semua Sektor Bisnis</option>
              {UNIT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg w-full sm:w-auto">
            <button
              onClick={() => setSelectedStatus('all')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                selectedStatus === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Semua
            </button>
            <button
              onClick={() => setSelectedStatus('active')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                selectedStatus === 'active' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Aktif ({stats.active})
            </button>
            <button
              onClick={() => setSelectedStatus('inactive')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                selectedStatus === 'inactive' ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Non-Aktif ({stats.inactive})
            </button>
          </div>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-end sm:self-auto">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-md transition-all ${
              viewMode === 'grid' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
            title="Tampilan Grid Card"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded-md transition-all ${
              viewMode === 'table' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
            title="Tampilan Tabel"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="bg-white p-16 rounded-2xl border border-slate-200 text-center">
          <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-500 font-medium">Memuat data unit usaha...</p>
        </div>
      ) : filteredUnits.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-dashed border-slate-300 text-center">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">Tidak ada unit usaha ditemukan</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
            {search || selectedType !== 'all' || selectedStatus !== 'all'
              ? 'Coba sesuaikan kata kunci atau filter pencarian Anda.'
              : 'Belum ada unit usaha yang dibuat. Silakan tambahkan unit usaha baru.'}
          </p>
          {isAuthorized && (
            <button
              onClick={handleOpenAdd}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm rounded-xl transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Unit Usaha</span>
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredUnits.map((unit) => {
            const meta = getUnitTypeMeta(unit.unit_type);
            const IconComponent = meta.icon;
            const isActive = typeof unit.is_active === 'number' ? unit.is_active === 1 : Boolean(unit.is_active);

            return (
              <div
                key={unit.id}
                className={`bg-white rounded-2xl border transition-all duration-200 flex flex-col justify-between shadow-sm hover:shadow-md ${
                  isActive ? 'border-slate-200' : 'border-slate-200/60 bg-slate-50/50 opacity-80'
                }`}
              >
                <div className="p-5">
                  {/* Card Header: Code & Sector Badge */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 bg-slate-900 text-white rounded-lg tracking-wider">
                      {unit.code}
                    </span>

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border ${meta.color}`}
                      >
                        <IconComponent className="w-3.5 h-3.5" />
                        <span>{meta.label.split('/')[0].trim()}</span>
                      </span>

                      <button
                        onClick={() => handleToggleStatus(unit)}
                        disabled={!isAuthorized}
                        title={isActive ? 'Klik untuk nonaktifkan' : 'Klik untuk aktifkan'}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-colors ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        {isActive ? 'Aktif' : 'Non-Aktif'}
                      </button>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-base font-bold text-slate-900 tracking-tight leading-snug mb-2">
                    {unit.name}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                    {unit.description || 'Tidak ada catatan deskripsi atau ruang lingkup spesifik.'}
                  </p>

                  {/* Manager & Contact */}
                  <div className="space-y-1.5 py-3 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-2 text-slate-600">
                      <User className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="text-slate-400">PJ:</span>
                      <span className="font-medium text-slate-800">
                        {unit.manager_name || 'Belum ditunjuk'}
                      </span>
                    </div>

                    {unit.phone && (
                      <div className="flex items-center gap-2 text-slate-600">
                        <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <a
                          href={`https://wa.me/${unit.phone.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-emerald-600 hover:underline"
                        >
                          {unit.phone}
                        </a>
                      </div>
                    )}

                    {unit.email && (
                      <div className="flex items-center gap-2 text-slate-600">
                        <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="text-slate-600">{unit.email}</span>
                      </div>
                    )}
                  </div>

                  {/* Related Data Badges */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                    {(unit.totalMarketUnits ?? 0) > 0 && (
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[11px] font-medium rounded-md border border-blue-100">
                        {unit.totalMarketUnits} Lapak Pasar
                      </span>
                    )}
                    {(unit.totalFoodPrograms ?? 0) > 0 && (
                      <span className="px-2 py-0.5 bg-green-50 text-green-700 text-[11px] font-medium rounded-md border border-green-100">
                        {unit.totalFoodPrograms} Program Pangan
                      </span>
                    )}
                    {(unit.totalCashAccounts ?? 0) > 0 && (
                      <span className="px-2 py-0.5 bg-purple-50 text-purple-700 text-[11px] font-medium rounded-md border border-purple-100">
                        {unit.totalCashAccounts} Akun Kas/Bank
                      </span>
                    )}
                    {(unit.totalJournals ?? 0) > 0 && (
                      <span className="px-2 py-0.5 bg-amber-50 text-amber-700 text-[11px] font-medium rounded-md border border-amber-100">
                        {unit.totalJournals} Jurnal
                      </span>
                    )}
                    {(unit.totalAssets ?? 0) > 0 && (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[11px] font-medium rounded-md border border-slate-200">
                        {unit.totalAssets} Aset
                      </span>
                    )}
                    {(unit.totalMarketUnits ?? 0) === 0 &&
                      (unit.totalFoodPrograms ?? 0) === 0 &&
                      (unit.totalCashAccounts ?? 0) === 0 &&
                      (unit.totalJournals ?? 0) === 0 && (
                        <span className="px-2 py-0.5 bg-slate-50 text-slate-400 text-[11px] rounded-md">
                          Belum ada transaksi tertaut
                        </span>
                      )}
                  </div>
                </div>

                {/* Card Actions */}
                {isAuthorized && (
                  <div className="p-3 bg-slate-50/80 border-t border-slate-100 rounded-b-2xl flex items-center justify-between gap-2">
                    <button
                      onClick={() => handleToggleStatus(unit)}
                      className={`text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors ${
                        isActive
                          ? 'text-slate-600 bg-white border-slate-200 hover:bg-slate-100'
                          : 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(unit)}
                        className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-all"
                        title="Edit Unit Usaha"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeletingUnit(unit)}
                        className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-all"
                        title="Hapus Unit Usaha"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-700 border-b border-slate-200 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Kode & Nama Unit</th>
                  <th className="py-3 px-4">Sektor Usaha</th>
                  <th className="py-3 px-4">Penanggung Jawab</th>
                  <th className="py-3 px-4">Data Tertaut</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  {isAuthorized && <th className="py-3 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUnits.map((unit) => {
                  const meta = getUnitTypeMeta(unit.unit_type);
                  const IconComponent = meta.icon;
                  const isActive = typeof unit.is_active === 'number' ? unit.is_active === 1 : Boolean(unit.is_active);

                  return (
                    <tr key={unit.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 bg-slate-900 text-white rounded">
                            {unit.code}
                          </span>
                          <span className="font-semibold text-slate-900">{unit.name}</span>
                        </div>
                        {unit.description && (
                          <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{unit.description}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-md border ${meta.color}`}
                        >
                          <IconComponent className="w-3.5 h-3.5" />
                          <span>{meta.label.split('/')[0].trim()}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-xs font-medium text-slate-800">
                          {unit.manager_name || '-'}
                        </div>
                        {unit.phone && <div className="text-[11px] text-emerald-600">{unit.phone}</div>}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1 text-[11px]">
                          {(unit.totalMarketUnits ?? 0) > 0 && (
                            <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded border border-blue-100">
                              {unit.totalMarketUnits} Lapak
                            </span>
                          )}
                          {(unit.totalFoodPrograms ?? 0) > 0 && (
                            <span className="px-1.5 py-0.5 bg-green-50 text-green-700 rounded border border-green-100">
                              {unit.totalFoodPrograms} Pangan
                            </span>
                          )}
                          {(unit.totalCashAccounts ?? 0) > 0 && (
                            <span className="px-1.5 py-0.5 bg-purple-50 text-purple-700 rounded border border-purple-100">
                              {unit.totalCashAccounts} Kas
                            </span>
                          )}
                          {(unit.totalJournals ?? 0) > 0 && (
                            <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded border border-amber-100">
                              {unit.totalJournals} Jurnal
                            </span>
                          )}
                          {(unit.totalMarketUnits ?? 0) === 0 &&
                            (unit.totalFoodPrograms ?? 0) === 0 &&
                            (unit.totalCashAccounts ?? 0) === 0 &&
                            (unit.totalJournals ?? 0) === 0 && (
                              <span className="text-slate-400">-</span>
                            )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <button
                          onClick={() => handleToggleStatus(unit)}
                          disabled={!isAuthorized}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-full border transition-colors ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          {isActive ? 'Aktif' : 'Non-Aktif'}
                        </button>
                      </td>
                      {isAuthorized && (
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenEdit(unit)}
                              className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Edit"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeletingUnit(unit)}
                              className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Hapus"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH UNIT USAHA */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">Tambah Unit Usaha BUMDesa</h3>
                  <p className="text-xs text-slate-500">Daftarkan entitas atau lini usaha otonom baru</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitAdd} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Sektor Bisnis */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sektor / Jenis Unit <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.unit_type}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
                  >
                    {UNIT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Kode Unit */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kode Unit Usaha <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => {
                      setCodeManuallyEdited(true);
                      setFormData({ ...formData, code: e.target.value });
                    }}
                    placeholder="Contoh: WISATA-01"
                    className="w-full px-3 py-2 text-sm font-mono uppercase bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    required
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Kode unik untuk jurnal & pembukuan</p>
                </div>
              </div>

              {/* Nama Unit Usaha */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Resmi Unit Usaha <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Unit Pengelolaan Air Bersih Desa (HIPPAM Sukamaju)"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  required
                />
              </div>

              {/* Penanggung Jawab & Kontak */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kepala / Penanggung Jawab Unit
                  </label>
                  <input
                    type="text"
                    value={formData.manager_name}
                    onChange={(e) => setFormData({ ...formData, manager_name: e.target.value })}
                    placeholder="Nama lengkap kepala unit"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. Telepon / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="081234567890"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Operasional (Opsional)
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="unit.usaha@sukamaju.bumdes.id"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              {/* Deskripsi */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deskripsi & Ruang Lingkup Usaha
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Jelaskan kegiatan utama, fasilitas yang dikelola, target pendapatan, dll."
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
                />
              </div>

              {/* Status Aktif */}
              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="add_is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                />
                <label htmlFor="add_is_active" className="text-xs font-medium text-slate-700 select-none cursor-pointer">
                  Unit usaha langsung berstatus <strong>Aktif</strong> (siap digunakan untuk transaksi)
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition-colors flex items-center gap-2"
                >
                  {isSubmitting && <RefreshCw className="w-4 h-4 animate-spin" />}
                  <span>Simpan Unit Usaha</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT UNIT USAHA */}
      {editingUnit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 text-blue-700 rounded-lg">
                  <Pencil className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">Edit Unit Usaha</h3>
                  <p className="text-xs text-slate-500">Perbarui informasi dan penanggung jawab unit</p>
                </div>
              </div>
              <button
                onClick={() => setEditingUnit(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitEdit} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Sektor Bisnis */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sektor / Jenis Unit <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.unit_type}
                    onChange={(e) => setFormData({ ...formData, unit_type: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
                  >
                    {UNIT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Kode Unit */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kode Unit Usaha <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono uppercase bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    required
                  />
                </div>
              </div>

              {/* Nama Unit Usaha */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Resmi Unit Usaha <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  required
                />
              </div>

              {/* Penanggung Jawab & Kontak */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kepala / Penanggung Jawab Unit
                  </label>
                  <input
                    type="text"
                    value={formData.manager_name}
                    onChange={(e) => setFormData({ ...formData, manager_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. Telepon / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Operasional (Opsional)
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              {/* Deskripsi */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deskripsi & Ruang Lingkup Usaha
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
                />
              </div>

              {/* Status Aktif */}
              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="edit_is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                />
                <label htmlFor="edit_is_active" className="text-xs font-medium text-slate-700 select-none cursor-pointer">
                  Unit usaha aktif (dapat dipilih pada pembuatan jurnal dan transaksi)
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingUnit(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition-colors flex items-center gap-2"
                >
                  {isSubmitting && <RefreshCw className="w-4 h-4 animate-spin" />}
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: HAPUS UNIT USAHA */}
      {deletingUnit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-6">
              {/* Check if unit has related data */}
              {((deletingUnit.totalMarketUnits ?? 0) > 0 ||
                (deletingUnit.totalFoodPrograms ?? 0) > 0 ||
                (deletingUnit.totalCashAccounts ?? 0) > 0 ||
                (deletingUnit.totalJournals ?? 0) > 0 ||
                (deletingUnit.totalAssets ?? 0) > 0) ? (
                <div className="space-y-4">
                  <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
                    <ShieldAlert className="w-6 h-6" />
                  </div>

                  <div className="text-center">
                    <h3 className="text-lg font-bold text-slate-900">Unit Usaha Memiliki Riwayat Data</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Unit <strong>{deletingUnit.name}</strong> ({deletingUnit.code}) memiliki keterkaitan data:
                    </p>
                  </div>

                  <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs space-y-1 text-amber-900">
                    {(deletingUnit.totalMarketUnits ?? 0) > 0 && (
                      <p>• {deletingUnit.totalMarketUnits} lapak/kios pasar</p>
                    )}
                    {(deletingUnit.totalFoodPrograms ?? 0) > 0 && (
                      <p>• {deletingUnit.totalFoodPrograms} program ketahanan pangan</p>
                    )}
                    {(deletingUnit.totalCashAccounts ?? 0) > 0 && (
                      <p>• {deletingUnit.totalCashAccounts} akun buku kas/rekening bank</p>
                    )}
                    {(deletingUnit.totalJournals ?? 0) > 0 && (
                      <p>• {deletingUnit.totalJournals} transaksi jurnal umum</p>
                    )}
                    {(deletingUnit.totalAssets ?? 0) > 0 && (
                      <p>• {deletingUnit.totalAssets} inventaris aset</p>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed text-center">
                    Untuk menjaga integritas dan riwayat audit pembukuan keuangan, unit usaha ini <strong>tidak boleh dihapus permanen</strong>. Anda disarankan untuk <strong>menonaktifkannya</strong> agar tidak muncul dalam transaksi baru.
                  </p>

                  <div className="pt-2 flex flex-col gap-2">
                    <button
                      onClick={async () => {
                        await handleToggleStatus(deletingUnit);
                        setDeletingUnit(null);
                      }}
                      className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs rounded-xl transition-colors shadow-sm"
                    >
                      Nonaktifkan Unit Usaha Ini Saja
                    </button>
                    <button
                      onClick={() => setDeletingUnit(null)}
                      className="w-full py-2 px-4 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
                    <AlertTriangle className="w-6 h-6" />
                  </div>

                  <div className="text-center">
                    <h3 className="text-lg font-bold text-slate-900">Hapus Unit Usaha Permanen?</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Apakah Anda yakin ingin menghapus unit usaha{' '}
                      <strong className="text-slate-800">{deletingUnit.name}</strong> ({deletingUnit.code})?
                    </p>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 space-y-1">
                    <p>• Unit ini belum memiliki transaksi atau aset tertaut.</p>
                    <p>• Tindakan penghapusan ini bersifat permanen.</p>
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setDeletingUnit(null)}
                      className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleDeleteConfirm}
                      className="px-4 py-2 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
                    >
                      {isSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                      <span>Hapus Permanen</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
