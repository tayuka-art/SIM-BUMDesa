import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../../services/api';
import { InfoButton } from '../../components/common/InfoButton';
import { FixedAsset, AssetDepreciation, BusinessUnit, ChartOfAccount } from '../../types';
import { formatRupiah, formatTanggal } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  Package,
  Plus,
  Search,
  Calculator,
  History,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  RotateCcw,
  RefreshCw,
  Building2,
  MapPin,
  TrendingDown,
  ShieldCheck,
  Info
} from 'lucide-react';

const ASSET_CATEGORIES = [
  { value: 'tanah', label: 'Tanah & Lahan', defaultAssetCode: '1.2.01.01', defaultAccumCode: '', defaultExpenseCode: '', noDepreciation: true },
  { value: 'gedung_pasar', label: 'Bangunan / Kios & Los Pasar', defaultAssetCode: '1.2.01.02', defaultAccumCode: '1.2.02.01', defaultExpenseCode: '5.4.01.01', noDepreciation: false },
  { value: 'kandang', label: 'Bangunan Kandang Ternak', defaultAssetCode: '1.2.01.03', defaultAccumCode: '1.2.02.02', defaultExpenseCode: '5.4.01.02', noDepreciation: false },
  { value: 'kolam', label: 'Sarana Kolam Bioflok & Aerasi', defaultAssetCode: '1.2.01.04', defaultAccumCode: '1.2.02.03', defaultExpenseCode: '5.4.01.03', noDepreciation: false },
  { value: 'mesin_alat', label: 'Mesin, Chopper & Peralatan Usaha', defaultAssetCode: '1.2.01.05', defaultAccumCode: '1.2.02.04', defaultExpenseCode: '5.4.01.04', noDepreciation: false },
  { value: 'kendaraan', label: 'Kendaraan Angkutan Niaga', defaultAssetCode: '1.2.01.06', defaultAccumCode: '1.2.02.04', defaultExpenseCode: '5.4.01.04', noDepreciation: false },
  { value: 'peralatan_kantor', label: 'Peralatan Kantor & Komputer', defaultAssetCode: '1.2.01.07', defaultAccumCode: '1.2.02.04', defaultExpenseCode: '5.4.01.04', noDepreciation: false },
  { value: 'lainnya', label: 'Aset Tetap / Biologis Lainnya', defaultAssetCode: '1.3.01.01', defaultAccumCode: '1.2.02.04', defaultExpenseCode: '5.4.01.04', noDepreciation: false }
];

const ACQUISITION_SOURCES = [
  { value: 'pembelian_kas', label: 'Pembelian Tunai / Transfer Bank (Kredit Kas/Bank)' },
  { value: 'saldo_awal', label: 'Saldo Awal Tahun / Penyertaan Modal (Kredit Modal/Laba Ditahan)' },
  { value: 'pembelian_kredit', label: 'Pengadaan Kredit / Cicilan (Kredit Utang)' },
  { value: 'hibah', label: 'Hibah / Bantuan Aset Desa (Kredit Ekuitas/Modal)' },
  { value: 'sudah_dijurnal', label: 'Sudah Pernah Dijurnal Sebelumnya (Hanya Catat Inventaris)' }
];

const CONDITIONS = [
  { value: 'baik', label: 'Baik', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'rusak_ringan', label: 'Rusak Ringan', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'rusak_berat', label: 'Rusak Berat', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
];

function getCategoryLabel(val: string) {
  return ASSET_CATEGORIES.find((c) => c.value === val)?.label || val;
}

function getConditionBadge(val?: string) {
  return CONDITIONS.find((c) => c.value === val) || CONDITIONS[0];
}

export function FixedAssetsPage() {
  const [assets, setAssets] = useState<FixedAsset[]>([]);
  const [summary, setSummary] = useState({
    totalCount: 0,
    activeCount: 0,
    totalAcquisitionCost: 0,
    totalAccumulatedDepreciation: 0,
    totalBookValue: 0,
    totalMonthlyDepreciation: 0
  });
  const [refs, setRefs] = useState<{
    businessUnits: BusinessUnit[];
    assetAccounts: ChartOfAccount[];
    accumulatedAccounts: ChartOfAccount[];
    expenseAccounts: ChartOfAccount[];
    fundingAccounts: ChartOfAccount[];
  }>({
    businessUnits: [],
    assetAccounts: [],
    accumulatedAccounts: [],
    expenseAccounts: [],
    fundingAccounts: []
  });

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState<FixedAsset | null>(null);
  const [deletingAsset, setDeletingAsset] = useState<FixedAsset | null>(null);
  const [showDepreciateModal, setShowDepreciateModal] = useState<{ asset?: FixedAsset | null } | null>(null);
  const [historyModalAsset, setHistoryModalAsset] = useState<FixedAsset | null>(null);
  const [historyItems, setHistoryItems] = useState<AssetDepreciation[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user } = useAuth();
  const { success, error } = useToast();
  const isAuthorized = ['admin', 'bendahara', 'direktur'].includes(user?.role || '');

  // Form states for Add Asset
  const todayStr = new Date().toISOString().split('T')[0];
  const [addForm, setAddForm] = useState({
    business_unit_id: '',
    asset_code: '',
    name: '',
    category: 'peralatan_kantor',
    acquisition_date: todayStr,
    acquisition_cost: 0,
    useful_life_months: 60,
    salvage_value: 0,
    depreciation_method: 'garis_lurus',
    acquisition_source: 'pembelian_kas',
    asset_account_id: '',
    accumulated_account_id: '',
    expense_account_id: '',
    funding_account_id: '',
    initial_accumulated_depreciation: 0,
    location: '',
    condition: 'baik',
    notes: ''
  });

  // Form state for Edit Asset
  const [editForm, setEditForm] = useState({
    name: '',
    category: 'peralatan_kantor',
    business_unit_id: '',
    useful_life_months: 60,
    salvage_value: 0,
    depreciation_method: 'garis_lurus',
    accumulated_account_id: '',
    expense_account_id: '',
    location: '',
    condition: 'baik',
    status: 'aktif',
    notes: ''
  });

  // Form state for Depreciate Modal
  const now = new Date();
  const defaultYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [depPeriodYm, setDepPeriodYm] = useState(defaultYm);
  const [depDate, setDepDate] = useState(todayStr);
  const [depNotes, setDepNotes] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/assets');
      setAssets(res.assets || []);
      if (res.summary) setSummary(res.summary);
      if (res.references) {
        setRefs(res.references);
      }
    } catch (err: any) {
      error(err.message || 'Gagal memuat data aset tetap');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const pickDefaultAccountsForCategory = (
    catValue: string,
    sourceValue: string,
    refData = refs
  ) => {
    const meta = ASSET_CATEGORIES.find((c) => c.value === catValue) || ASSET_CATEGORIES[6];
    const assetAcc =
      refData.assetAccounts.find((a) => a.account_code === meta.defaultAssetCode) ||
      refData.assetAccounts[0];
    const accumAcc =
      refData.accumulatedAccounts.find((a) => a.account_code === meta.defaultAccumCode) ||
      refData.accumulatedAccounts[0];
    const expAcc =
      refData.expenseAccounts.find((a) => a.account_code === meta.defaultExpenseCode) ||
      refData.expenseAccounts[0];

    let fundAcc: ChartOfAccount | undefined;
    if (sourceValue === 'saldo_awal' || sourceValue === 'hibah') {
      fundAcc =
        refData.fundingAccounts.find((a) => a.account_code === '3.1.01.01') ||
        refData.fundingAccounts.find((a) => a.account_code === '3.1.02.02') ||
        refData.fundingAccounts.find((a) => a.account_type === 'ekuitas');
    } else if (sourceValue === 'pembelian_kredit') {
      fundAcc =
        refData.fundingAccounts.find((a) => a.account_code.startsWith('2.1.01')) ||
        refData.fundingAccounts.find((a) => a.account_type === 'kewajiban');
    } else {
      fundAcc =
        refData.fundingAccounts.find((a) => a.account_code === '1.1.01.04') ||
        refData.fundingAccounts.find((a) => a.account_type === 'aset');
    }

    return {
      asset_account_id: assetAcc?.id || '',
      accumulated_account_id: meta.noDepreciation ? '' : accumAcc?.id || '',
      expense_account_id: meta.noDepreciation ? '' : expAcc?.id || '',
      funding_account_id: fundAcc?.id || refData.fundingAccounts[0]?.id || '',
      depreciation_method: meta.noDepreciation ? 'tanpa_penyusutan' : 'garis_lurus',
      useful_life_months: meta.noDepreciation ? 0 : 60
    };
  };

  const handleOpenAddModal = () => {
    const defaults = pickDefaultAccountsForCategory('peralatan_kantor', 'pembelian_kas');
    setAddForm({
      business_unit_id: refs.businessUnits[0]?.id || '',
      asset_code: '',
      name: '',
      category: 'peralatan_kantor',
      acquisition_date: todayStr,
      acquisition_cost: 0,
      salvage_value: 0,
      initial_accumulated_depreciation: 0,
      acquisition_source: 'pembelian_kas',
      location: '',
      condition: 'baik',
      notes: '',
      ...defaults
    });
    setShowAddModal(true);
  };

  const handleCategoryChangeInAdd = (newCat: string) => {
    const defaults = pickDefaultAccountsForCategory(newCat, addForm.acquisition_source);
    setAddForm((prev) => ({
      ...prev,
      category: newCat,
      asset_account_id: defaults.asset_account_id,
      accumulated_account_id: defaults.accumulated_account_id,
      expense_account_id: defaults.expense_account_id,
      depreciation_method: defaults.depreciation_method,
      useful_life_months: defaults.useful_life_months
    }));
  };

  const handleSourceChangeInAdd = (newSource: string) => {
    const defaults = pickDefaultAccountsForCategory(addForm.category, newSource);
    setAddForm((prev) => ({
      ...prev,
      acquisition_source: newSource,
      funding_account_id: defaults.funding_account_id
    }));
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await api.post('/assets', addForm);
      success(res.message || 'Aset tetap berhasil ditambahkan');
      setShowAddModal(false);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal menambahkan aset tetap');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEditModal = (asset: FixedAsset) => {
    setEditingAsset(asset);
    setEditForm({
      name: asset.name,
      category: asset.category,
      business_unit_id: asset.business_unit_id,
      useful_life_months: asset.useful_life_months || 0,
      salvage_value: asset.salvage_value || 0,
      depreciation_method: asset.depreciation_method || 'garis_lurus',
      accumulated_account_id: asset.accumulated_account_id || refs.accumulatedAccounts[0]?.id || '',
      expense_account_id: asset.expense_account_id || refs.expenseAccounts[0]?.id || '',
      location: asset.location || '',
      condition: asset.condition || 'baik',
      status: asset.status || 'aktif',
      notes: asset.notes || ''
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAsset) return;
    setIsSubmitting(true);
    try {
      const res = await api.put(`/assets/${editingAsset.id}`, editForm);
      success(res.message || 'Data aset berhasil diperbarui');
      setEditingAsset(null);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal memperbarui aset');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenDepreciateModal = (asset?: FixedAsset | null) => {
    const [y, m] = defaultYm.split('-');
    const lastDay = new Date(Number(y), Number(m), 0).getDate();
    setDepPeriodYm(defaultYm);
    setDepDate(`${defaultYm}-${String(lastDay).padStart(2, '0')}`);
    setDepNotes('');
    setShowDepreciateModal({ asset: asset || null });
  };

  const handleDepPeriodChange = (ym: string) => {
    setDepPeriodYm(ym);
    if (/^\d{4}-\d{2}$/.test(ym)) {
      const [y, m] = ym.split('-');
      const lastDay = new Date(Number(y), Number(m), 0).getDate();
      setDepDate(`${ym}-${String(lastDay).padStart(2, '0')}`);
    }
  };

  const handleDepreciateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await api.post('/assets/depreciate', {
        asset_id: showDepreciateModal?.asset?.id || undefined,
        period_ym: depPeriodYm,
        depreciation_date: depDate,
        notes: depNotes || undefined
      });
      success(res.message);
      setShowDepreciateModal(null);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal memposting penyusutan aset');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenHistory = async (asset: FixedAsset) => {
    setHistoryModalAsset(asset);
    setLoadingHistory(true);
    try {
      const res = await api.get(`/assets/${asset.id}/history`);
      setHistoryItems(res.depreciations || []);
    } catch (err: any) {
      error(err.message || 'Gagal memuat riwayat penyusutan');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleReverseDepreciation = async (dep: AssetDepreciation) => {
    if (!historyModalAsset) return;
    setIsSubmitting(true);
    try {
      const res = await api.post(`/assets/depreciations/${dep.id}/reverse`, {
        reason: `Koreksi penyusutan periode ${dep.period_ym}`
      });
      success(res.message);
      const histRes = await api.get(`/assets/${historyModalAsset.id}/history`);
      setHistoryItems(histRes.depreciations || []);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal membalik jurnal penyusutan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAsset = async () => {
    if (!deletingAsset) return;
    setIsSubmitting(true);
    try {
      const res = await api.delete(`/assets/${deletingAsset.id}`);
      success(res.message);
      setDeletingAsset(null);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal menghapus aset');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      const matchSearch =
        !search.trim() ||
        a.asset_code.toLowerCase().includes(search.toLowerCase()) ||
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        (a.location && a.location.toLowerCase().includes(search.toLowerCase())) ||
        (a.businessUnitName && a.businessUnitName.toLowerCase().includes(search.toLowerCase()));
      const matchUnit = unitFilter === 'all' || a.business_unit_id === unitFilter;
      const matchCat = categoryFilter === 'all' || a.category === categoryFilter;
      return matchSearch && matchUnit && matchCat;
    });
  }, [assets, search, unitFilter, categoryFilter]);

  // Live preview of eligible assets for Depreciation Modal
  const depreciablePreview = useMemo(() => {
    if (!showDepreciateModal) return [];
    const targetList = showDepreciateModal.asset ? [showDepreciateModal.asset] : assets;
    return targetList
      .filter(
        (a) =>
          (a.status || 'aktif') === 'aktif' &&
          a.depreciation_method === 'garis_lurus' &&
          a.category !== 'tanah' &&
          a.useful_life_months > 0 &&
          a.acquisition_date <= depDate &&
          !a.isFullyDepreciated &&
          a.accumulated_account_id &&
          a.expense_account_id
      )
      .map((a) => ({
        ...a,
        estimatedAmount: Math.min(a.monthlyDepreciation || 0, a.depreciableRemaining || 0)
      }))
      .filter((a) => a.estimatedAmount > 0);
  }, [showDepreciateModal, assets, depDate]);

  // Helper lookup for live journal preview in Add modal
  const selectedAssetAccount = refs.assetAccounts.find((a) => a.id === addForm.asset_account_id);
  const selectedFundingAccount = refs.fundingAccounts.find((a) => a.id === addForm.funding_account_id);
  const selectedAccumAccount = refs.accumulatedAccounts.find((a) => a.id === addForm.accumulated_account_id);
  const estimatedMonthlyAdd =
    addForm.depreciation_method === 'garis_lurus' && addForm.useful_life_months > 0 && addForm.acquisition_cost > addForm.salvage_value
      ? Math.round((addForm.acquisition_cost - addForm.salvage_value) / addForm.useful_life_months)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">Manajemen Aset Tetap &amp; Penyusutan</h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                <ShieldCheck className="w-3 h-3" /> Terintegrasi Jurnal, Neraca &amp; CALK
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Setiap penambahan aset &amp; penyusutan otomatis memposting jurnal seimbang ke Jurnal Umum, Buku Besar, Neraca Saldo, Neraca, Laba Rugi, Arus Kas &amp; CALK-05.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAuthorized && (
            <>
              <button
                type="button"
                onClick={() => handleOpenDepreciateModal(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-xl text-xs font-bold transition-colors shadow-2xs"
              >
                <Calculator className="w-4 h-4 text-amber-600" />
                Posting Penyusutan Bulanan
              </button>
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Tambah Aset Tetap
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Harga Perolehan</p>
          <p className="text-xl font-black text-slate-900 mt-1 font-mono">{formatRupiah(summary.totalAcquisitionCost)}</p>
          <p className="text-[11px] text-slate-500 mt-1">{summary.activeCount} unit aset aktif terdaftar</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Akumulasi Penyusutan</p>
          <p className="text-xl font-black text-amber-700 mt-1 font-mono">{formatRupiah(summary.totalAccumulatedDepreciation)}</p>
          <p className="text-[11px] text-slate-500 mt-1">Akun kontra aset (1.2.02.xx)</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/30 shadow-sm">
          <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">Nilai Buku Bersih (Neto)</p>
          <p className="text-xl font-black text-emerald-800 mt-1 font-mono">{formatRupiah(summary.totalBookValue)}</p>
          <p className="text-[11px] text-emerald-700/80 mt-1">Harga Perolehan - Akum. Penyusutan</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Estimasi Beban Susut / Bulan</p>
          <p className="text-xl font-black text-blue-700 mt-1 font-mono">{formatRupiah(summary.totalMonthlyDepreciation)}</p>
          <p className="text-[11px] text-slate-500 mt-1">Metode Garis Lurus (5.4.01.xx)</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center gap-3 text-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Cari kode aset, nama barang, lokasi, atau unit usaha..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
        >
          <option value="all">Semua Unit Usaha</option>
          {refs.businessUnits.map((u) => (
            <option key={u.id} value={u.id}>{u.code} - {u.name}</option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
        >
          <option value="all">Semua Kategori Aset</option>
          {ASSET_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>

        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Muat Ulang
        </button>
      </div>

      {/* Assets Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">Memuat daftar aset tetap...</div>
        ) : filteredAssets.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Belum Ada Aset Tetap Terdaftar</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Klik tombol <strong>Tambah Aset Tetap</strong> untuk mencatat inventaris tanah, bangunan, mesin, kendaraan, atau peralatan kantor sekaligus memposting jurnal akuntansinya.
              </p>
            </div>
            {isAuthorized && (
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                <Plus className="w-4 h-4" /> Tambah Aset Pertama
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                  <th className="py-3 px-4">Kode &amp; Nama Aset</th>
                  <th className="py-3 px-4">Unit &amp; Akun COA</th>
                  <th className="py-3 px-4">Perolehan</th>
                  <th className="py-3 px-4 text-right">Harga Perolehan</th>
                  <th className="py-3 px-4 text-right">Akum. Penyusutan</th>
                  <th className="py-3 px-4 text-right">Nilai Buku</th>
                  <th className="py-3 px-4">Susut / Bln</th>
                  <th className="py-3 px-4 text-center">Kondisi</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAssets.map((a) => {
                  const condBadge = getConditionBadge(a.condition);
                  const pctDepreciated =
                    a.acquisition_cost > 0
                      ? Math.min(100, Math.round((a.accumulated_depreciation / a.acquisition_cost) * 100))
                      : 0;

                  return (
                    <tr key={a.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono font-bold text-[11px]">
                            {a.asset_code}
                          </span>
                          <span className="font-bold text-slate-900">{a.name}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500">
                          <span>{getCategoryLabel(a.category)}</span>
                          {a.location && (
                            <span className="inline-flex items-center gap-0.5">
                              • <MapPin className="w-3 h-3" /> {a.location}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          {a.businessUnitName || '-'}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {a.assetAccountCode ? `${a.assetAccountCode} - ${a.assetAccountName}` : 'Belum ditautkan COA'}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{formatTanggal(a.acquisition_date)}</div>
                        {a.acquisitionJournalNumber ? (
                          <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[10px] font-bold">
                            <BookOpen className="w-3 h-3" /> {a.acquisitionJournalNumber}
                          </span>
                        ) : (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                            Inventaris saja
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900">
                        {formatRupiah(a.acquisition_cost)}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="font-mono font-semibold text-amber-700">
                          {formatRupiah(a.accumulated_depreciation)}
                        </div>
                        {a.depreciation_method === 'garis_lurus' && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {pctDepreciated}% ({a.depreciatedPeriodsCount || 0}/{a.useful_life_months} bln)
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-black text-emerald-700">
                        {formatRupiah(a.current_value)}
                      </td>

                      <td className="py-3 px-4">
                        {a.depreciation_method === 'tanpa_penyusutan' || a.category === 'tanah' ? (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                            Tidak Disusutkan
                          </span>
                        ) : a.isFullyDepreciated ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            Susut Penuh
                          </span>
                        ) : (
                          <div>
                            <div className="font-mono font-bold text-blue-700">
                              {formatRupiah(a.monthlyDepreciation)}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Umur {a.useful_life_months} bln
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${condBadge.cls}`}>
                          {condBadge.label}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {isAuthorized && a.depreciation_method === 'garis_lurus' && !a.isFullyDepreciated && (
                            <button
                              type="button"
                              onClick={() => handleOpenDepreciateModal(a)}
                              title="Posting penyusutan bulan ini untuk aset ini"
                              className="p-1.5 text-amber-700 hover:bg-amber-50 rounded-lg transition-colors border border-transparent hover:border-amber-200"
                            >
                              <TrendingDown className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenHistory(a)}
                            title="Riwayat Penyusutan & Jurnal"
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-transparent hover:border-blue-200"
                          >
                            <History className="w-4 h-4" />
                          </button>
                          {isAuthorized && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(a)}
                                title="Edit Data Aset"
                                className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingAsset(a)}
                                title="Hapus Aset (Otomatis Balik Jurnal)"
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: TAMBAH ASET TETAP */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-emerald-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-600 text-white">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2"><h3 className="font-bold text-slate-900 text-sm">Tambah Aset Tetap &amp; Posting Jurnal</h3><InfoButton helpKey="form-aset" /></div>
                  <p className="text-[11px] text-slate-500">Otomatis tersambung ke Jurnal Umum, Buku Besar, Neraca &amp; CALK-05</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit Usaha Pemilik *</label>
                  <select
                    required
                    value={addForm.business_unit_id}
                    onChange={(e) => setAddForm({ ...addForm, business_unit_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  >
                    <option value="">-- Pilih Unit Usaha --</option>
                    {refs.businessUnits.map((u) => (
                      <option key={u.id} value={u.id}>{u.code} - {u.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kategori Aset *</label>
                  <select
                    required
                    value={addForm.category}
                    onChange={(e) => handleCategoryChangeInAdd(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  >
                    {ASSET_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kode Aset (Opsional)</label>
                  <input
                    type="text"
                    placeholder="Otomatis: AST-0001"
                    value={addForm.asset_code}
                    onChange={(e) => setAddForm({ ...addForm, asset_code: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Nama Aset / Barang *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Motor Roda Tiga Viar Karya 200cc"
                    value={addForm.name}
                    onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tanggal Perolehan *</label>
                  <input
                    type="date"
                    required
                    value={addForm.acquisition_date}
                    onChange={(e) => setAddForm({ ...addForm, acquisition_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Harga Perolehan (Rp) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={addForm.acquisition_cost || ''}
                    onChange={(e) => setAddForm({ ...addForm, acquisition_cost: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-right"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Lokasi / Penempatan</label>
                  <input
                    type="text"
                    placeholder="Misal: Kantor BUMDesa / Pasar"
                    value={addForm.location}
                    onChange={(e) => setAddForm({ ...addForm, location: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  />
                </div>
              </div>

              {/* Cara Pencatatan Akuntansi */}
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-3">
                <div className="font-bold text-blue-900 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  Integrasi Akuntansi &amp; Jurnal Umum
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Sumber / Metode Pencatatan *</label>
                    <select
                      value={addForm.acquisition_source}
                      onChange={(e) => handleSourceChangeInAdd(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-blue-200 rounded-xl font-semibold"
                    >
                      {ACQUISITION_SOURCES.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Akun Aset Tetap (Debit) *</label>
                    <select
                      required
                      value={addForm.asset_account_id}
                      onChange={(e) => setAddForm({ ...addForm, asset_account_id: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold"
                    >
                      <option value="">-- Pilih Akun Aset (1.2 / 1.3) --</option>
                      {refs.assetAccounts.map((a) => (
                        <option key={a.id} value={a.id}>{a.account_code} - {a.account_name}</option>
                      ))}
                    </select>
                  </div>

                  {addForm.acquisition_source !== 'sudah_dijurnal' && (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Akun Lawan / Sumber Dana (Kredit) *</label>
                      <select
                        required
                        value={addForm.funding_account_id}
                        onChange={(e) => setAddForm({ ...addForm, funding_account_id: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold"
                      >
                        <option value="">-- Pilih Kas/Bank, Utang, atau Modal --</option>
                        {refs.fundingAccounts.map((a) => (
                          <option key={a.id} value={a.id}>{a.account_code} - {a.account_name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {addForm.acquisition_source === 'saldo_awal' && (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Akumulasi Penyusutan Awal s.d. Sekarang (Opsional, Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={addForm.acquisition_cost}
                      value={addForm.initial_accumulated_depreciation || ''}
                      onChange={(e) => setAddForm({ ...addForm, initial_accumulated_depreciation: Number(e.target.value) })}
                      placeholder="0 jika aset masih baru"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono font-bold text-right"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Isi jika ini aset lama dari tahun-tahun sebelumnya yang sudah memiliki saldo akumulasi penyusutan.
                    </p>
                  </div>
                )}

                {/* Preview Jurnal Otomatis */}
                {addForm.acquisition_source !== 'sudah_dijurnal' && addForm.acquisition_cost > 0 ? (
                  <div className="p-2.5 rounded-lg bg-white border border-blue-200 text-[11px] space-y-1">
                    <div className="font-bold text-slate-700">Preview Jurnal Otomatis (Debit = Kredit):</div>
                    <div className="flex justify-between text-emerald-800">
                      <span>(D) {selectedAssetAccount ? `${selectedAssetAccount.account_code} - ${selectedAssetAccount.account_name}` : 'Akun Aset'}</span>
                      <span className="font-mono font-bold">{formatRupiah(addForm.acquisition_cost)}</span>
                    </div>
                    {addForm.initial_accumulated_depreciation > 0 && (
                      <div className="flex justify-between text-amber-800">
                        <span>(K) {selectedAccumAccount ? `${selectedAccumAccount.account_code} - ${selectedAccumAccount.account_name}` : 'Akumulasi Penyusutan'}</span>
                        <span className="font-mono font-bold">{formatRupiah(addForm.initial_accumulated_depreciation)}</span>
                      </div>
                    )}
                    {addForm.acquisition_cost - addForm.initial_accumulated_depreciation > 0 && (
                      <div className="flex justify-between text-blue-800">
                        <span>(K) {selectedFundingAccount ? `${selectedFundingAccount.account_code} - ${selectedFundingAccount.account_name}` : 'Sumber Dana / Modal'}</span>
                        <span className="font-mono font-bold">
                          {formatRupiah(addForm.acquisition_cost - addForm.initial_accumulated_depreciation)}
                        </span>
                      </div>
                    )}
                  </div>
                ) : addForm.acquisition_source === 'sudah_dijurnal' ? (
                  <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-center gap-1.5">
                    <Info className="w-4 h-4 flex-shrink-0" />
                    <span>Tidak ada jurnal baru yang dibuat pada saat simpan (mencegah pencatatan ganda). Penyusutan bulanan ke depan tetap bisa dijurnal otomatis.</span>
                  </div>
                ) : null}
              </div>

              {/* Pengaturan Penyusutan */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Pengaturan Penyusutan (Depresiasi)</span>
                  <select
                    value={addForm.depreciation_method}
                    onChange={(e) => setAddForm({ ...addForm, depreciation_method: e.target.value })}
                    className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                  >
                    <option value="garis_lurus">Garis Lurus (Straight-Line)</option>
                    <option value="tanpa_penyusutan">Tanpa Penyusutan (mis. Tanah)</option>
                  </select>
                </div>

                {addForm.depreciation_method === 'garis_lurus' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Umur Ekonomis (Bulan) *</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={addForm.useful_life_months || ''}
                        onChange={(e) => setAddForm({ ...addForm, useful_life_months: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono font-bold"
                      />
                      <span className="text-[10px] text-slate-500">
                        = {(addForm.useful_life_months / 12).toFixed(1)} tahun • Est. Susut/Bln:{' '}
                        <strong className="text-blue-700">{formatRupiah(estimatedMonthlyAdd)}</strong>
                      </span>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Nilai Residu / Sisa (Rp)</label>
                      <input
                        type="number"
                        min={0}
                        value={addForm.salvage_value || ''}
                        onChange={(e) => setAddForm({ ...addForm, salvage_value: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono font-bold text-right"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Akun Akumulasi Penyusutan (Kredit) *</label>
                      <select
                        required
                        value={addForm.accumulated_account_id}
                        onChange={(e) => setAddForm({ ...addForm, accumulated_account_id: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold"
                      >
                        <option value="">-- Pilih Akun Akumulasi --</option>
                        {refs.accumulatedAccounts.map((a) => (
                          <option key={a.id} value={a.id}>{a.account_code} - {a.account_name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Akun Beban Penyusutan (Debit) *</label>
                      <select
                        required
                        value={addForm.expense_account_id}
                        onChange={(e) => setAddForm({ ...addForm, expense_account_id: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold"
                      >
                        <option value="">-- Pilih Akun Beban --</option>
                        {refs.expenseAccounts.map((a) => (
                          <option key={a.id} value={a.id}>{a.account_code} - {a.account_name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kondisi Fisik</label>
                  <select
                    value={addForm.condition}
                    onChange={(e) => setAddForm({ ...addForm, condition: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  >
                    {CONDITIONS.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Keterangan / Nomor Seri / Dokumen</label>
                  <input
                    type="text"
                    placeholder="Nomor BPKB, Sertifikat, atau catatan tambahan..."
                    value={addForm.notes}
                    onChange={(e) => setAddForm({ ...addForm, notes: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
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
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Aset & Posting Jurnal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT ASET TETAP */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Edit Data Aset ({editingAsset.asset_code})</h3>
                <p className="text-[11px] text-slate-500">Perubahan metadata tidak mengubah histori jurnal perolehan yang telah diposting.</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-3.5 overflow-y-auto text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Aset *</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit Usaha</label>
                  <select
                    value={editForm.business_unit_id}
                    onChange={(e) => setEditForm({ ...editForm, business_unit_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  >
                    {refs.businessUnits.map((u) => (
                      <option key={u.id} value={u.id}>{u.code} - {u.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  >
                    {ASSET_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Lokasi</label>
                  <input
                    type="text"
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kondisi</label>
                  <select
                    value={editForm.condition}
                    onChange={(e) => setEditForm({ ...editForm, condition: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  >
                    {CONDITIONS.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Umur Ekonomis (Bulan)</label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.useful_life_months}
                    onChange={(e) => setEditForm({ ...editForm, useful_life_months: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nilai Residu (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.salvage_value}
                    onChange={(e) => setEditForm({ ...editForm, salvage_value: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-right"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Akun Akumulasi Penyusutan</label>
                  <select
                    value={editForm.accumulated_account_id}
                    onChange={(e) => setEditForm({ ...editForm, accumulated_account_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  >
                    <option value="">-- Tidak Ada --</option>
                    {refs.accumulatedAccounts.map((a) => (
                      <option key={a.id} value={a.id}>{a.account_code} - {a.account_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Akun Beban Penyusutan</label>
                  <select
                    value={editForm.expense_account_id}
                    onChange={(e) => setEditForm({ ...editForm, expense_account_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  >
                    <option value="">-- Tidak Ada --</option>
                    {refs.expenseAccounts.map((a) => (
                      <option key={a.id} value={a.id}>{a.account_code} - {a.account_name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Catatan</label>
                <textarea
                  rows={2}
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAsset(null)}
                  className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: POSTING PENYUSUTAN BULANAN */}
      {showDepreciateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-amber-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-600 text-white">
                  <Calculator className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    {showDepreciateModal.asset
                      ? `Posting Penyusutan: ${showDepreciateModal.asset.asset_code}`
                      : 'Posting Penyusutan Bulanan (Semua Aset Layak)'}
                  </h3>
                  <p className="text-[11px] text-slate-500">Otomatis memposting Debit Beban Penyusutan (5.4.01) &amp; Kredit Akumulasi (1.2.02)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDepreciateModal(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDepreciateSubmit} className="p-6 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Periode Bulan (YYYY-MM) *</label>
                  <input
                    type="month"
                    required
                    value={depPeriodYm}
                    onChange={(e) => handleDepPeriodChange(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tanggal Jurnal Penyusutan *</label>
                  <input
                    type="date"
                    required
                    value={depDate}
                    onChange={(e) => setDepDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Catatan (Opsional)</label>
                <input
                  type="text"
                  placeholder={`Penyusutan rutin periode ${depPeriodYm}`}
                  value={depNotes}
                  onChange={(e) => setDepNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                />
              </div>

              {/* Preview Eligible Assets */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex justify-between items-center font-bold text-slate-800">
                  <span>Daftar Aset yang Akan Disusutkan ({depreciablePreview.length} unit)</span>
                  <span className="font-mono text-amber-700">
                    Total: {formatRupiah(depreciablePreview.reduce((s, a) => s + a.estimatedAmount, 0))}
                  </span>
                </div>
                {depreciablePreview.length === 0 ? (
                  <p className="text-[11px] text-slate-500 italic py-2">
                    Tidak ada aset aktif yang memenuhi syarat pada tanggal {depDate}.
                  </p>
                ) : (
                  <div className="max-h-44 overflow-y-auto divide-y divide-slate-200 bg-white rounded-lg border border-slate-200 px-3">
                    {depreciablePreview.map((a) => (
                      <div key={a.id} className="py-2 flex justify-between items-center text-[11px]">
                        <div>
                          <span className="font-mono font-bold text-slate-700">{a.asset_code}</span>{' '}
                          <span className="font-semibold text-slate-900">{a.name}</span>
                        </div>
                        <span className="font-mono font-bold text-amber-700">{formatRupiah(a.estimatedAmount)}</span>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-[10px] text-slate-500">
                  * Aset yang sudah disusutkan pada periode {depPeriodYm} akan otomatis dilewati oleh sistem agar tidak ganda.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDepreciateModal(null)}
                  className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || depreciablePreview.length === 0}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? 'Memposting...' : 'Posting Penyusutan ke Jurnal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RIWAYAT PENYUSUTAN & JURNAL */}
      {historyModalAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-blue-50/70">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Riwayat Penyusutan &amp; Jurnal ({historyModalAsset.asset_code} - {historyModalAsset.name})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Perolehan: {formatRupiah(historyModalAsset.acquisition_cost)} • Nilai Buku Saat Ini:{' '}
                  <strong className="text-emerald-700">{formatRupiah(historyModalAsset.current_value)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalAsset(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto text-xs">
              {historyModalAsset.acquisitionJournalNumber && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-800">Jurnal Perolehan Aset:</span>{' '}
                    <span className="font-mono font-bold text-blue-700">{historyModalAsset.acquisitionJournalNumber}</span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Tanggal {formatTanggal(historyModalAsset.acquisition_date)} • Status: {historyModalAsset.acquisitionJournalStatus || 'posted'}
                    </p>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
              )}

              {loadingHistory ? (
                <p className="text-center py-6 text-slate-500">Memuat riwayat penyusutan...</p>
              ) : historyItems.length === 0 ? (
                <p className="text-center py-6 text-slate-500 italic">Belum ada riwayat penyusutan yang diposting untuk aset ini.</p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                      <th className="py-2 px-3">Periode</th>
                      <th className="py-2 px-3">No. Jurnal</th>
                      <th className="py-2 px-3 text-right">Beban Susut</th>
                      <th className="py-2 px-3 text-right">Nilai Buku Akhir</th>
                      <th className="py-2 px-3 text-center">Status</th>
                      {isAuthorized && <th className="py-2 px-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {historyItems.map((h) => (
                      <tr key={h.id}>
                        <td className="py-2 px-3 font-bold text-slate-800">{h.period_ym}</td>
                        <td className="py-2 px-3 font-mono text-blue-700 font-semibold">
                          {h.journalNumber || '-'}
                          {h.reversalJournalNumber && (
                            <div className="text-[10px] text-rose-600">Rev: {h.reversalJournalNumber}</div>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-amber-700">
                          {formatRupiah(h.amount)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                          {formatRupiah(h.book_value_after)}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              h.status === 'posted'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {h.status === 'posted' ? 'Posted' : 'Dibalik'}
                          </span>
                        </td>
                        {isAuthorized && (
                          <td className="py-2 px-3 text-right">
                            {h.status === 'posted' && (
                              <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={() => handleReverseDepreciation(h)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg"
                              >
                                <RotateCcw className="w-3 h-3" /> Balik Jurnal
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: KONFIRMASI HAPUS ASET */}
      {deletingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center gap-3 bg-rose-50/70">
              <div className="p-2 rounded-xl bg-rose-600 text-white">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Hapus Aset Tetap?</h3>
                <p className="text-[11px] text-rose-700 font-semibold">{deletingAsset.asset_code} - {deletingAsset.name}</p>
              </div>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-700">
              {deletingAsset.acquisitionJournalNumber && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                  Jurnal perolehan <strong>{deletingAsset.acquisitionJournalNumber}</strong> akan otomatis dibuatkan{' '}
                  <strong>Jurnal Pembalik (Reversal)</strong> agar Neraca, Buku Besar, dan CALK tetap seimbang.
                </div>
              )}
              {(deletingAsset.depreciatedPeriodsCount || 0) > 0 && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                  Aset ini memiliki {deletingAsset.depreciatedPeriodsCount} riwayat penyusutan aktif. Anda wajib membalik (reverse) penyusutan di menu Riwayat terlebih dahulu sebelum menghapus.
                </div>
              )}
              <p>Apakah Anda yakin ingin menghapus aset ini?</p>
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setDeletingAsset(null)}
                className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmitting || (deletingAsset.depreciatedPeriodsCount || 0) > 0}
                onClick={handleDeleteAsset}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold disabled:opacity-50"
              >
                {isSubmitting ? 'Memproses...' : 'Ya, Hapus & Balik Jurnal'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
