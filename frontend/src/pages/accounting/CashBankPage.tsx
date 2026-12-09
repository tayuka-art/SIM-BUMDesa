import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { InfoButton } from '../../components/common/InfoButton';
import { formatRupiah, formatTanggal } from '../../utils/formatters';
import {
  Wallet,
  Building,
  Building2,
  ArrowUpRight,
  ArrowDownLeft,
  SlidersHorizontal,
  CheckSquare,
  Square,
  Search,
  Filter,
  Printer,
  Plus,
  X,
  Copy,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  RefreshCw,
  FileText,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  HelpCircle,
  Landmark
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';

interface CashAccount {
  id: string;
  account_id: string;
  accountCode: string;
  accountName: string;
  name: string;
  account_number?: string;
  bank_name?: string;
  business_unit_id?: string;
  businessUnitName?: string;
  businessUnitCode?: string;
  account_category: 'kas' | 'bank';
  current_balance: number;
  registered_balance?: number;
  journal_balance?: number;
  transaction_count?: number;
  last_transaction_date?: string;
}

interface AvailableCoa {
  id: string;
  accountCode: string;
  accountName: string;
  accountType: string;
}

interface BusinessUnit {
  id: string;
  code: string;
  name: string;
}

interface MutationLine {
  id: string;
  journal_entry_id: string;
  journalNumber: string;
  journalDate: string;
  journalDescription: string;
  description?: string;
  debit: number;
  credit: number;
  runningBalance: number;
}

const STORAGE_KEY = 'sim_bumdesa_selected_cash_bank_accounts';

export function CashBankPage() {
  const { user, hasRole } = useAuth();
  const { success, error, info } = useToast();

  const [accounts, setAccounts] = useState<CashAccount[]>([]);
  const [availableCoa, setAvailableCoa] = useState<AvailableCoa[]>([]);
  const [businessUnits, setBusinessUnits] = useState<BusinessUnit[]>([]);
  const [loading, setLoading] = useState(true);

  // Form selection state: which accounts should be displayed
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return [];
  });

  // Toggle open/close of the selection form panel
  const [isFormOpen, setIsFormOpen] = useState(true);

  // Form internal filtering & search
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'kas' | 'bank'>('all');
  const [unitFilter, setUnitFilter] = useState<string>('all');

  // Copy indicator
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Mutation modal state
  const [activeAccountForMutation, setActiveAccountForMutation] = useState<CashAccount | null>(null);
  const [mutations, setMutations] = useState<MutationLine[]>([]);
  const [mutationSummary, setMutationSummary] = useState<{ totalDebit: number; totalCredit: number; endingBalance: number }>({
    totalDebit: 0,
    totalCredit: 0,
    endingBalance: 0
  });
  const [loadingMutations, setLoadingMutations] = useState(false);

  // Add Account Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submittingAdd, setSubmittingAdd] = useState(false);
  const [newAccountForm, setNewAccountForm] = useState({
    account_id: '',
    name: '',
    account_number: '',
    bank_name: '',
    business_unit_id: '',
    current_balance: 0
  });

  // Load cash accounts from API
  const loadAccounts = async () => {
    try {
      setLoading(true);
      const res = await api.get('/accounting/cash-bank');
      const fetchedAccounts: CashAccount[] = res.accounts || [];
      setAccounts(fetchedAccounts);
      setAvailableCoa(res.availableCoa || []);
      setBusinessUnits(res.businessUnits || []);

      // If user hasn't saved preferences yet, select all by default
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        const allIds = fetchedAccounts.map((a) => a.id);
        setSelectedIds(allIds);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(allIds));
        } catch (_) {}
      } else {
        // Validate saved against existing IDs
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            // Keep valid ones
            const existingIdSet = new Set(fetchedAccounts.map((a) => a.id));
            const validIds = parsed.filter((id) => existingIdSet.has(id));
            setSelectedIds(validIds.length > 0 ? validIds : fetchedAccounts.map((a) => a.id));
          } else {
            setSelectedIds(fetchedAccounts.map((a) => a.id));
          }
        } catch (_) {
          setSelectedIds(fetchedAccounts.map((a) => a.id));
        }
      }
    } catch (err) {
      console.error(err);
      error('Gagal memuat daftar akun kas dan bank');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  // Update localStorage when selection changes
  const updateSelection = (newIds: string[]) => {
    setSelectedIds(newIds);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newIds));
    } catch (_) {}
  };

  // Toggle single account selection
  const handleToggleAccount = (id: string) => {
    const next = selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id];
    updateSelection(next);
  };

  // Quick selection handlers
  const handleSelectAll = () => {
    const allIds = accounts.map((a) => a.id);
    updateSelection(allIds);
    info(`Semua akun kas & bank (${allIds.length}) telah dipilih`);
  };

  const handleSelectOnlyCash = () => {
    const cashIds = accounts.filter((a) => a.account_category === 'kas').map((a) => a.id);
    updateSelection(cashIds);
    info(`Menampilkan hanya akun Kas Tunai (${cashIds.length} akun)`);
  };

  const handleSelectOnlyBank = () => {
    const bankIds = accounts.filter((a) => a.account_category === 'bank').map((a) => a.id);
    updateSelection(bankIds);
    info(`Menampilkan hanya Rekening Bank (${bankIds.length} akun)`);
  };

  const handleClearSelection = () => {
    updateSelection([]);
    info('Semua pilihan akun telah dikosongkan');
  };

  const handleResetDefault = () => {
    const allIds = accounts.map((a) => a.id);
    updateSelection(allIds);
    setSearchQuery('');
    setCategoryFilter('all');
    setUnitFilter('all');
    info('Tampilan telah direset ke seluruh akun default');
  };

  // Copy account number
  const handleCopyNumber = (num: string, id: string) => {
    if (!num) return;
    navigator.clipboard.writeText(num);
    setCopiedId(id);
    success(`Nomor rekening/kasir "${num}" disalin ke clipboard`);
    setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 2500);
  };

  // Open mutations modal
  const handleOpenMutations = async (acc: CashAccount) => {
    setActiveAccountForMutation(acc);
    setMutations([]);
    setLoadingMutations(true);
    try {
      const res = await api.get(`/accounting/cash-bank/${acc.id}/mutations`);
      setMutations(res.mutations || []);
      setMutationSummary({
        totalDebit: res.totalDebit || 0,
        totalCredit: res.totalCredit || 0,
        endingBalance: res.endingBalance || 0
      });
    } catch (err) {
      console.error(err);
      error('Gagal mengambil riwayat mutasi buku kas');
    } finally {
      setLoadingMutations(false);
    }
  };

  // Handle Add Account
  const handleOpenAddModal = () => {
    const firstCoa = availableCoa.find((c) => !accounts.some((a) => a.account_id === c.id));
    setNewAccountForm({
      account_id: firstCoa ? firstCoa.id : availableCoa[0]?.id || '',
      name: firstCoa ? firstCoa.accountName : '',
      account_number: '',
      bank_name: '',
      business_unit_id: businessUnits[0]?.id || '',
      current_balance: 0
    });
    setIsAddModalOpen(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccountForm.account_id || !newAccountForm.name.trim()) {
      error('Harap pilih akun COA dan isi nama kas/bank');
      return;
    }

    try {
      setSubmittingAdd(true);
      await api.post('/accounting/cash-bank', newAccountForm);
      success('Akun kas/bank baru berhasil didaftarkan');
      setIsAddModalOpen(false);
      await loadAccounts();
    } catch (err: any) {
      console.error(err);
      error(err?.response?.data?.message || 'Gagal menambahkan akun kas/bank');
    } finally {
      setSubmittingAdd(false);
    }
  };

  // Filter accounts inside the selection form
  const filteredAccountsForSelection = accounts.filter((acc) => {
    const matchesSearch =
      acc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.accountCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (acc.bank_name && acc.bank_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (acc.account_number && acc.account_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (acc.businessUnitName && acc.businessUnitName.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory =
      categoryFilter === 'all' ? true : acc.account_category === categoryFilter;

    const matchesUnit =
      unitFilter === 'all'
        ? true
        : acc.business_unit_id === unitFilter ||
          (unitFilter === 'pusat' && (!acc.business_unit_id || acc.businessUnitCode === 'BUMDES'));

    return matchesSearch && matchesCategory && matchesUnit;
  });

  // Accounts that are chosen by the user to be displayed on the page
  const displayedAccounts = accounts.filter((acc) => selectedIds.includes(acc.id));

  // Dynamic summary stats of displayed accounts
  const totalDisplayedBalance = displayedAccounts.reduce(
    (sum, a) => sum + (Number(a.current_balance) || 0),
    0
  );
  const totalCashBalance = displayedAccounts
    .filter((a) => a.account_category === 'kas')
    .reduce((sum, a) => sum + (Number(a.current_balance) || 0), 0);
  const totalBankBalance = displayedAccounts
    .filter((a) => a.account_category === 'bank')
    .reduce((sum, a) => sum + (Number(a.current_balance) || 0), 0);
  const countCashDisplayed = displayedAccounts.filter((a) => a.account_category === 'kas').length;
  const countBankDisplayed = displayedAccounts.filter((a) => a.account_category === 'bank').length;

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-md shadow-emerald-700/20">
            <Wallet className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900">Buku Kas & Rekening Bank BUMDesa</h2>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                SAK Entitas Privat
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Monitoring posisi saldo riil kas tunai unit pasar, kas operasional ketahanan pangan, dan rekening giro/tabungan bank desa.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap self-start md:self-auto no-print">
          <button
            onClick={() => setIsFormOpen(!isFormOpen)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
              isFormOpen
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
            <span>Form Pilihan Akun</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-emerald-600 text-white">
              {selectedIds.length}/{accounts.length}
            </span>
            {isFormOpen ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
          </button>

          {hasRole('admin', 'bendahara', 'direktur') && (
            <button
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" /> Tambah Akun
            </button>
          )}

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
          >
            <Printer className="w-4 h-4" /> Cetak Naskah
          </button>
        </div>
      </div>

      {/* Dynamic Summary Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Saldo Terpilih */}
        <div className="bg-gradient-to-br from-emerald-900 to-teal-950 text-white p-5 rounded-2xl shadow-sm border border-emerald-800 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-10">
            <Landmark className="w-24 h-24 text-white" />
          </div>
          <div className="relative z-10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-emerald-200">
                Total Saldo Ditampilkan
              </span>
              <span className="text-[10px] bg-emerald-500/30 text-emerald-100 px-2 py-0.5 rounded-full border border-emerald-400/30">
                {displayedAccounts.length} Akun
              </span>
            </div>
            <h3 className="text-2xl font-black text-white">{formatRupiah(totalDisplayedBalance)}</h3>
            <p className="text-[11px] text-emerald-200/80">
              Saldo gabungan dari seluruh akun kas & bank yang dipilih
            </p>
          </div>
        </div>

        {/* Total Kas Fisik Terpilih */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg">
                <Wallet className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-slate-700">Kas Tunai (Fisik)</span>
            </div>
            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
              {countCashDisplayed} Kasir
            </span>
          </div>
          <h3 className="text-xl font-black text-emerald-700">{formatRupiah(totalCashBalance)}</h3>
          <p className="text-[11px] text-slate-400">Kas operasional unit pasar, pangan, & kantor</p>
        </div>

        {/* Total Rekening Bank Terpilih */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
                <Building className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-slate-700">Rekening Bank Desa</span>
            </div>
            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
              {countBankDisplayed} Rekening
            </span>
          </div>
          <h3 className="text-xl font-black text-blue-800">{formatRupiah(totalBankBalance)}</h3>
          <p className="text-[11px] text-slate-400">Giro BPD Jateng, BRI, Bank Wonosobo, dll</p>
        </div>

        {/* Filter Coverage & Status */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-indigo-100 text-indigo-700 rounded-lg">
                <CheckSquare className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-slate-700">Status Filter Tampilan</span>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                selectedIds.length === accounts.length
                  ? 'bg-emerald-100 text-emerald-800'
                  : selectedIds.length === 0
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {selectedIds.length === accounts.length
                ? 'Semua Ditampilkan'
                : selectedIds.length === 0
                ? 'Semua Tersembunyi'
                : 'Filter Kustom'}
            </span>
          </div>
          <h3 className="text-xl font-black text-slate-900">
            {selectedIds.length} <span className="text-sm font-semibold text-slate-400">/ {accounts.length} Akun</span>
          </h3>
          <p className="text-[11px] text-slate-400">
            {accounts.length > 0
              ? `${Math.round((selectedIds.length / accounts.length) * 100)}% akun aktif pada monitoring`
              : 'Memuat akun...'}
          </p>
        </div>
      </div>

      {/* FORM PILIHAN AKUN KAS DAN BANK YANG AKAN DITAMPILKAN */}
      {isFormOpen && (
        <div className="bg-white rounded-2xl border-2 border-emerald-500/30 shadow-md p-5 space-y-5 transition-all no-print">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    Form Pilihan Akun Kas & Bank yang Ditampilkan
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {selectedIds.length} Dipilih
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Centang akun kas atau rekening bank yang ingin Anda tampilkan pada daftar ringkasan di bawah. Pilihan tersimpan secara otomatis.
                </p>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={handleSelectAll}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                title="Centang seluruh akun kas dan bank"
              >
                Pilih Semua
              </button>
              <button
                type="button"
                onClick={handleSelectOnlyCash}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors"
                title="Centang hanya akun kas tunai"
              >
                Hanya Kas
              </button>
              <button
                type="button"
                onClick={handleSelectOnlyBank}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors"
                title="Centang hanya rekening bank"
              >
                Hanya Bank
              </button>
              <button
                type="button"
                onClick={handleClearSelection}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors"
                title="Hilangkan semua centang"
              >
                Kosongkan
              </button>
              <button
                type="button"
                onClick={handleResetDefault}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200 inline-flex items-center gap-1 transition-colors"
                title="Kembalikan ke seluruh akun default"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>
          </div>

          {/* Search & Filter Toolbar inside Form */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari akun kas/bank (nama, kode COA, no. rekening, bank)..."
                className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto border border-slate-200/60">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  categoryFilter === 'all'
                    ? 'bg-white text-emerald-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua ({accounts.length})
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('kas')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                  categoryFilter === 'kas'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                Kas ({accounts.filter((a) => a.account_category === 'kas').length})
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('bank')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                  categoryFilter === 'bank'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building className="w-3.5 h-3.5" />
                Bank ({accounts.filter((a) => a.account_category === 'bank').length})
              </button>
            </div>

            {/* Business Unit Filter */}
            <div className="sm:w-56">
              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-700"
              >
                <option value="all">Semua Unit Usaha</option>
                {businessUnits.map((bu) => (
                  <option key={bu.id} value={bu.id}>
                    {bu.name}
                  </option>
                ))}
                <option value="pusat">BUMDesa Induk / Kantor Sekretariat</option>
              </select>
            </div>
          </div>

          {/* Checkbox Grid (Selectable Cards) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pr-1">
            {filteredAccountsForSelection.map((acc) => {
              const isSelected = selectedIds.includes(acc.id);
              const isBank = acc.account_category === 'bank';

              return (
                <div
                  key={acc.id}
                  onClick={() => handleToggleAccount(acc.id)}
                  className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer select-none flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/60 shadow-sm ring-1 ring-emerald-400'
                      : 'border-slate-200 bg-white hover:border-slate-300 opacity-60 hover:opacity-90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors ${
                          isSelected ? 'bg-emerald-600 text-white' : 'border border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {acc.accountCode}
                      </span>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                        isBank
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {isBank ? <Building className="w-3 h-3" /> : <Wallet className="w-3 h-3" />}
                      {isBank ? 'Rekening Bank' : 'Kas Tunai'}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-900 text-xs leading-snug">{acc.name}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {acc.bank_name || 'Kas Tunai Kantor'}
                      {acc.account_number && ` • ${acc.account_number}`}
                    </p>
                    <span className="inline-block mt-1 text-[10px] font-semibold text-slate-600 bg-slate-100/80 px-2 py-0.5 rounded">
                      {acc.businessUnitName || 'BUMDesa Induk'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs">
                    <span className="text-[10px] text-slate-500 font-medium">Saldo:</span>
                    <span className={`font-mono font-bold ${isSelected ? 'text-emerald-900' : 'text-slate-600'}`}>
                      {formatRupiah(acc.current_balance)}
                    </span>
                  </div>
                </div>
              );
            })}

            {filteredAccountsForSelection.length === 0 && (
              <div className="col-span-full p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
                <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700">Tidak ada akun yang sesuai kriteria pencarian</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Coba ubah kata kunci pencarian atau ganti filter kategori/unit usaha.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('all');
                    setUnitFilter('all');
                  }}
                  className="mt-3 px-3 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Reset Filter
                </button>
              </div>
            )}
          </div>

          {/* Form Footer Status & Helper */}
          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="text-slate-600 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>
                Sedang menampilkan <strong>{displayedAccounts.length}</strong> dari{' '}
                <strong>{accounts.length}</strong> akun kas & bank (Total Saldo:{' '}
                <strong className="text-emerald-800 font-mono font-bold">
                  {formatRupiah(totalDisplayedBalance)}
                </strong>
                )
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all inline-flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" /> Terapkan & Sembunyikan Form
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION DAFTAR KARTU AKUN KAS DAN BANK YANG DITAMPILKAN */}
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">
              Daftar Akun Kas & Bank Terpilih
            </h3>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {displayedAccounts.length} Akun Aktif
            </span>
          </div>

          {!isFormOpen && (
            <button
              onClick={() => setIsFormOpen(true)}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 no-print"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Ubah Pilihan Akun yang Ditampilkan
            </button>
          )}
        </div>

        {/* Empty State when no accounts are chosen */}
        {displayedAccounts.length === 0 && (
          <div className="bg-white rounded-2xl border-2 border-dashed border-amber-300 p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Tidak Ada Akun yang Dipilih</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Anda sedang tidak mencentang akun kas atau bank manapun pada Form Pilihan Akun di atas. Silakan centang akun yang ingin ditampilkan atau klik tombol di bawah.
              </p>
            </div>
            <button
              onClick={handleSelectAll}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all inline-flex items-center gap-1.5"
            >
              <CheckSquare className="w-4 h-4" /> Pilih & Tampilkan Seluruh Akun Kas & Bank
            </button>
          </div>
        )}

        {/* Display Grid of Selected Accounts */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedAccounts.map((acc) => {
            const isBank = acc.account_category === 'bank';

            return (
              <div
                key={acc.id}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 hover:shadow-md transition-shadow relative flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Card Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        {acc.accountCode}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                          isBank
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {isBank ? <Building className="w-3 h-3" /> : <Wallet className="w-3 h-3" />}
                        {isBank ? 'Rekening Bank' : 'Kas Fisik'}
                      </span>
                    </div>

                    <span className="text-[11px] font-semibold text-slate-500 truncate max-w-[140px]" title={acc.businessUnitName}>
                      {acc.businessUnitName || 'BUMDesa Induk'}
                    </span>
                  </div>

                  {/* Account Name & Bank/Account details */}
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{acc.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{acc.bank_name || 'Kas Tunai Operasional'}</p>

                    {acc.account_number && (
                      <div className="flex items-center gap-1.5 mt-2">
                        <span className="text-xs font-mono font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                          No. Rek: {acc.account_number}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyNumber(acc.account_number || '', acc.id)}
                          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors no-print"
                          title="Salin nomor rekening"
                        >
                          {copiedId === acc.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Balance Display Box */}
                  <div className="p-4 bg-gradient-to-br from-slate-50 to-slate-100/70 rounded-xl border border-slate-200/80">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] text-slate-500 font-medium">Saldo Kas / Bank Saat Ini</p>
                      {acc.transaction_count !== undefined && acc.transaction_count > 0 && (
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                          {acc.transaction_count} Mutasi
                        </span>
                      )}
                    </div>
                    <h4 className="text-2xl font-black text-emerald-800 mt-1 font-mono">
                      {formatRupiah(acc.current_balance)}
                    </h4>
                    {acc.last_transaction_date && (
                      <p className="text-[10px] text-slate-400 mt-1">
                        Mutasi terakhir: {formatTanggal(acc.last_transaction_date)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => handleOpenMutations(acc)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold border border-emerald-200 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Buku Kas / Mutasi</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <Link
                      to="/accounting/ledger"
                      className="px-2.5 py-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-colors"
                      title="Lihat di Buku Besar Umum"
                    >
                      Buku Besar
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleToggleAccount(acc.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Sembunyikan dari daftar tampilan"
                    >
                      <EyeOff className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL MUTASI BUKU KAS & REKENING BANK */}
      {activeAccountForMutation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in no-print">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-start justify-between gap-3 bg-slate-50/80">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-sm">
                  {activeAccountForMutation.account_category === 'bank' ? (
                    <Building className="w-5 h-5" />
                  ) : (
                    <Wallet className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold text-slate-900">
                      Buku Kas: {activeAccountForMutation.name}
                    </h3>
                    <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {activeAccountForMutation.accountCode}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {activeAccountForMutation.bank_name || 'Kas Tunai'}
                    {activeAccountForMutation.account_number && ` • No. Rek: ${activeAccountForMutation.account_number}`}
                    {activeAccountForMutation.businessUnitName && ` • ${activeAccountForMutation.businessUnitName}`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveAccountForMutation(null)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Summary Ribbon */}
            <div className="p-4 bg-emerald-50/50 border-b border-emerald-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-white rounded-xl border border-emerald-100 shadow-xs">
                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">Total Penerimaan (Debit)</p>
                <p className="text-base font-black text-emerald-700 font-mono mt-0.5">
                  {formatRupiah(mutationSummary.totalDebit)}
                </p>
              </div>
              <div className="p-3 bg-white rounded-xl border border-rose-100 shadow-xs">
                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">Total Pengeluaran (Kredit)</p>
                <p className="text-base font-black text-rose-700 font-mono mt-0.5">
                  {formatRupiah(mutationSummary.totalCredit)}
                </p>
              </div>
              <div className="p-3 bg-white rounded-xl border border-blue-100 shadow-xs">
                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">Saldo Akhir Buku Kas</p>
                <p className="text-base font-black text-blue-900 font-mono mt-0.5">
                  {formatRupiah(mutationSummary.endingBalance)}
                </p>
              </div>
            </div>

            {/* Mutations Table */}
            <div className="p-5 overflow-y-auto flex-1">
              {loadingMutations ? (
                <div className="p-12 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
                  <span>Memuat riwayat mutasi buku kas...</span>
                </div>
              ) : mutations.length === 0 ? (
                <div className="p-12 text-center text-slate-400 space-y-2">
                  <FileText className="w-10 h-10 mx-auto text-slate-300" />
                  <p className="text-sm font-bold text-slate-700">Belum Ada Riwayat Mutasi Jurnal</p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Belum terdapat transaksi jurnal umum yang diposting ke akun ini. Saldo terdaftar saat ini adalah{' '}
                    <strong>{formatRupiah(activeAccountForMutation.current_balance)}</strong>.
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                      <tr>
                        <th className="p-3">Tanggal</th>
                        <th className="p-3">No. Jurnal</th>
                        <th className="p-3">Keterangan Transaksi</th>
                        <th className="p-3 text-right">Penerimaan (Debit)</th>
                        <th className="p-3 text-right">Pengeluaran (Kredit)</th>
                        <th className="p-3 text-right">Saldo Berjalan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                      {mutations.map((m, idx) => (
                        <tr key={m.id || idx} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 text-slate-600 whitespace-nowrap">{formatTanggal(m.journalDate)}</td>
                          <td className="p-3 font-mono font-bold text-emerald-700 whitespace-nowrap">
                            {m.journalNumber}
                          </td>
                          <td className="p-3 text-slate-900">
                            {m.description || m.journalDescription || '-'}
                          </td>
                          <td className="p-3 text-right font-mono text-emerald-700">
                            {Number(m.debit) > 0 ? formatRupiah(m.debit) : '-'}
                          </td>
                          <td className="p-3 text-right font-mono text-rose-700">
                            {Number(m.credit) > 0 ? formatRupiah(m.credit) : '-'}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-slate-900">
                            {formatRupiah(m.runningBalance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50">
              <span className="text-xs text-slate-500">
                Total <strong>{mutations.length}</strong> transaksi jurnal tercatat
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Cetak Naskah
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAccountForMutation(null)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH / HUBUNGKAN AKUN KAS & BANK BARU */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in no-print">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2"><h3 className="font-bold text-slate-900 text-base">Tambah / Daftarkan Akun Kas/Bank</h3><InfoButton helpKey="form-kas" /></div>
                  <p className="text-xs text-slate-500">Hubungkan akun COA ke register kas & rekening BUMDesa</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Pilih Akun dari Bagan Akun (COA) <span className="text-rose-500">*</span>
                </label>
                <select
                  value={newAccountForm.account_id}
                  onChange={(e) => {
                    const selId = e.target.value;
                    const found = availableCoa.find((c) => c.id === selId);
                    setNewAccountForm((prev) => ({
                      ...prev,
                      account_id: selId,
                      name: found ? found.accountName : prev.name
                    }));
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  required
                >
                  <option value="">-- Pilih Akun COA (Kas & Bank 1.1.01.xx) --</option>
                  {availableCoa.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.accountCode} - {c.accountName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Register Akun Kas / Bank <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={newAccountForm.name}
                  onChange={(e) => setNewAccountForm({ ...newAccountForm, name: e.target.value })}
                  placeholder="Contoh: Rekening Giro Bank Jateng Unit Pasar"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Bank / Kas Fisik</label>
                  <input
                    type="text"
                    value={newAccountForm.bank_name}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, bank_name: e.target.value })}
                    placeholder="Contoh: Bank BPD Jateng"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomor Rekening / Kasir</label>
                  <input
                    type="text"
                    value={newAccountForm.account_number}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, account_number: e.target.value })}
                    placeholder="Contoh: 102-938-4721"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Unit Usaha BUMDesa</label>
                  <select
                    value={newAccountForm.business_unit_id}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, business_unit_id: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="">BUMDesa Induk / Kantor Sekretariat</option>
                    {businessUnits.map((bu) => (
                      <option key={bu.id} value={bu.id}>
                        {bu.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Saldo Awal Terdaftar (Rp)</label>
                  <input
                    type="number"
                    value={newAccountForm.current_balance}
                    onChange={(e) =>
                      setNewAccountForm({ ...newAccountForm, current_balance: Number(e.target.value) || 0 })
                    }
                    placeholder="0"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-mono"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingAdd}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-sm transition-all"
                >
                  {submittingAdd ? 'Menyimpan...' : 'Simpan Akun'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
