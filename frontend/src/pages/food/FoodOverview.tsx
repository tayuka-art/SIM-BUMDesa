import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { FoodProgram } from '../../types';
import { formatRupiah, formatTanggal, getStatusBadgeClass } from '../../utils/formatters';
import { StatCard } from '../../components/common/StatCard';
import {
  Sprout,
  Layers,
  Fish,
  Users,
  Plus,
  ArrowUpRight,
  DollarSign,
  Calendar,
  Search,
  Filter,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  Building2,
  Check,
  RotateCcw
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

export function FoodOverview() {
  const { hasRole } = useAuth();
  const { success, error, info } = useToast();

  const [stats, setStats] = useState<any>(null);
  const [programs, setPrograms] = useState<FoodProgram[]>([]);
  const [partners, setPartners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Program Filter & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'peternakan' | 'pertanian' | 'perikanan' | 'kemitraan'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Program Modal State
  const [showProgramModal, setShowProgramModal] = useState(false);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [isSubmittingProgram, setIsSubmittingProgram] = useState(false);
  const [programForm, setProgramForm] = useState({
    name: '',
    code: '',
    program_type: 'peternakan' as 'peternakan' | 'pertanian' | 'perikanan' | 'kemitraan',
    description: '',
    budget_allocated: 0,
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    status: 'aktif' as 'perencanaan' | 'aktif' | 'panen' | 'selesai'
  });

  // Partner Modal State
  const [showPartnerModal, setShowPartnerModal] = useState(false);
  const [isSubmittingPartner, setIsSubmittingPartner] = useState(false);
  const [partnerForm, setPartnerForm] = useState({
    program_id: '',
    partner_name: '',
    leader_name: '',
    contact_phone: '',
    village_rt_rw: '',
    member_count: 5,
    initial_capital: 10000000,
    profit_share_bumdes_percent: 50,
    notes: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [sRes, pRes, ptRes] = await Promise.all([
        api.get('/food/stats'),
        api.get('/food/programs'),
        api.get('/food/partners')
      ]);
      setStats(sRes);
      setPrograms(pRes.programs || []);
      setPartners(ptRes.partners || []);
    } catch (err: any) {
      console.error(err);
      error(err.message || 'Gagal memuat data ketahanan pangan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Helper Auto-generate Program Code
  const generateProgramCode = (type: string) => {
    const prefixMap: Record<string, string> = {
      peternakan: 'PROG-KMB',
      perikanan: 'PROG-IKN',
      pertanian: 'PROG-TNI',
      kemitraan: 'PROG-MTR'
    };
    const prefix = prefixMap[type] || 'PROG-PNG';
    const existingCount = programs.filter((p) => p.program_type === type).length;
    const num = String(existingCount + 1).padStart(2, '0');
    return `${prefix}-${num}`;
  };

  // Open Create Program Modal
  const handleOpenCreateProgram = () => {
    const initialType = 'peternakan';
    setEditingProgramId(null);
    setProgramForm({
      name: '',
      code: generateProgramCode(initialType),
      program_type: initialType,
      description: '',
      budget_allocated: 50000000,
      start_date: new Date().toISOString().split('T')[0],
      end_date: '',
      status: 'aktif'
    });
    setShowProgramModal(true);
  };

  // Open Edit Program Modal
  const handleOpenEditProgram = (prog: FoodProgram) => {
    setEditingProgramId(prog.id);
    setProgramForm({
      name: prog.name,
      code: prog.code,
      program_type: prog.program_type,
      description: prog.description || '',
      budget_allocated: prog.budget_allocated || 0,
      start_date: prog.start_date ? prog.start_date.split('T')[0] : new Date().toISOString().split('T')[0],
      end_date: prog.end_date ? prog.end_date.split('T')[0] : '',
      status: prog.status
    });
    setShowProgramModal(true);
  };

  // Submit Program (Create or Update)
  const handleSubmitProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!programForm.name.trim()) {
      error('Nama program ketahanan pangan wajib diisi');
      return;
    }

    try {
      setIsSubmittingProgram(true);
      if (editingProgramId) {
        await api.put(`/food/programs/${editingProgramId}`, programForm);
        success('Program ketahanan pangan berhasil diperbarui');
      } else {
        await api.post('/food/programs', programForm);
        success('Program ketahanan pangan baru berhasil ditambahkan');
      }
      setShowProgramModal(false);
      await loadData();
    } catch (err: any) {
      console.error(err);
      error(err.message || 'Gagal menyimpan program ketahanan pangan');
    } finally {
      setIsSubmittingProgram(false);
    }
  };

  // Delete Program
  const handleDeleteProgram = async (prog: FoodProgram) => {
    if (
      !window.confirm(
        `Apakah Anda yakin ingin menghapus program "${prog.name}" (${prog.code})? Data yang sudah memiliki catatan ternak/kolam terkait tidak dapat dihapus.`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/food/programs/${prog.id}`);
      success(`Program "${prog.name}" berhasil dihapus`);
      await loadData();
    } catch (err: any) {
      console.error(err);
      error(err.message || 'Gagal menghapus program ketahanan pangan');
    }
  };

  // Open Create Partner Modal
  const handleOpenCreatePartner = () => {
    setPartnerForm({
      program_id: programs[0]?.id || '',
      partner_name: '',
      leader_name: '',
      contact_phone: '',
      village_rt_rw: 'RT 01/RW 02 Sukamaju',
      member_count: 5,
      initial_capital: 15000000,
      profit_share_bumdes_percent: 50,
      notes: 'Bagi hasil 50% BUMDesa dan 50% kelompok'
    });
    setShowPartnerModal(true);
  };

  // Submit Partner Group
  const handleSubmitPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerForm.program_id || !partnerForm.partner_name.trim() || !partnerForm.leader_name.trim()) {
      error('Harap pilih program, isi nama kelompok dan ketua kelompok');
      return;
    }

    try {
      setIsSubmittingPartner(true);
      await api.post('/food/partners', partnerForm);
      success('Mitra kelompok tani/ternak berhasil didaftarkan');
      setShowPartnerModal(false);
      await loadData();
    } catch (err: any) {
      console.error(err);
      error(err.message || 'Gagal mendaftarkan mitra kelompok');
    } finally {
      setIsSubmittingPartner(false);
    }
  };

  // Filtered Programs list
  const filteredPrograms = programs.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType = typeFilter === 'all' ? true : p.program_type === typeFilter;
    const matchesStatus = statusFilter === 'all' ? true : p.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  const totalProgramBudget = programs.reduce((sum, p) => sum + (Number(p.budget_allocated) || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-800 text-white shadow-md shadow-purple-700/20">
            <Sprout className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900">Ketahanan Pangan Terpadu Desa</h2>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                20% Dana Desa & BUMDes
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Penggemukan Kambing Etawa, Kolam Bioflok Lele/Nila, Pertanian Padi Organik, dan Kemitraan Kelompok Tani Desa.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap self-start md:self-auto">
          <button
            type="button"
            onClick={handleOpenCreateProgram}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" /> Input Program Manual
          </button>

          <button
            type="button"
            onClick={handleOpenCreatePartner}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold border border-slate-200 transition-all"
          >
            <Users className="w-4 h-4 text-purple-700" /> Tambah Mitra
          </button>

          <Link
            to="/food/livestock"
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
          >
            Catat Ternak
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Ternak Kambing"
          value={`${stats?.livestock?.totalCount || 0} Ekor`}
          subtitle={`+${stats?.livestock?.births} Lahir • ${stats?.livestock?.deaths} Mati`}
          icon={Layers}
          color="purple"
          badge="38.5 kg Rata-rata"
        />
        <StatCard
          title="Kolam Bioflok"
          value={`${stats?.fishery?.activePonds || 0} Kolam`}
          subtitle={`${stats?.fishery?.totalFish || 0} Ekor Lele & Nila`}
          icon={Fish}
          color="blue"
          badge="Panen Nov 2026"
        />
        <StatCard
          title="Pertanian Padi"
          value={`${stats?.crops?.totalYieldKg || 0} kg`}
          subtitle={`Realisasi panen dari ${stats?.crops?.totalAreaHa || 0} Ha sawah`}
          icon={Sprout}
          color="emerald"
          badge="MT-1 Selesai"
        />
        <StatCard
          title="Mitra Kelompok Tani"
          value={`${stats?.totalPartners || 0} Kelompok`}
          subtitle={`Modal bergulir: ${formatRupiah(stats?.totalCapitalDisbursed)}`}
          icon={Users}
          color="amber"
          badge={`${stats?.totalPartnerMembers || 0} Peternak/Tani`}
        />
      </div>

      {/* SECTION: PROGRAM KERJA KETAHANAN PANGAN (DENGAN INPUT MANUAL & FILTER) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">Program Kerja Ketahanan Pangan</h3>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-purple-100 text-purple-800 border border-purple-200">
                {programs.length} Program
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Total Alokasi Anggaran Terdaftar:{' '}
              <strong className="text-purple-800 font-mono font-bold">{formatRupiah(totalProgramBudget)}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreateProgram}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" /> Tambah Program Baru
          </button>
        </div>

        {/* Toolbar: Search & Filter Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari program ketahanan pangan (nama program, kode PROG-...)..."
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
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

          {/* Type Filter Pills */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto border border-slate-200/60 overflow-x-auto">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                typeFilter === 'all'
                  ? 'bg-white text-purple-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({programs.length})
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('peternakan')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 whitespace-nowrap ${
                typeFilter === 'peternakan'
                  ? 'bg-purple-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3 h-3" />
              Ternak ({programs.filter((p) => p.program_type === 'peternakan').length})
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('perikanan')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 whitespace-nowrap ${
                typeFilter === 'perikanan'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Fish className="w-3 h-3" />
              Ikan ({programs.filter((p) => p.program_type === 'perikanan').length})
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('pertanian')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 whitespace-nowrap ${
                typeFilter === 'pertanian'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sprout className="w-3 h-3" />
              Tani ({programs.filter((p) => p.program_type === 'pertanian').length})
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('kemitraan')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 whitespace-nowrap ${
                typeFilter === 'kemitraan'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3 h-3" />
              Mitra ({programs.filter((p) => p.program_type === 'kemitraan').length})
            </button>
          </div>

          {/* Status Filter */}
          <div className="sm:w-44">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 text-slate-700"
            >
              <option value="all">Semua Status</option>
              <option value="aktif">Status: Aktif</option>
              <option value="perencanaan">Status: Perencanaan</option>
              <option value="panen">Status: Panen</option>
              <option value="selesai">Status: Selesai</option>
            </select>
          </div>
        </div>

        {/* Program Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4.5">
          {filteredPrograms.map((p) => {
            let typeBadgeColor = 'bg-purple-50 text-purple-700 border-purple-200';
            let TypeIcon = Layers;
            let typeLabel = 'Peternakan';
            let linkTarget = '/food/livestock';

            if (p.program_type === 'perikanan') {
              typeBadgeColor = 'bg-blue-50 text-blue-700 border-blue-200';
              TypeIcon = Fish;
              typeLabel = 'Perikanan Bioflok';
              linkTarget = '/food/fishery';
            } else if (p.program_type === 'pertanian') {
              typeBadgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
              TypeIcon = Sprout;
              typeLabel = 'Pertanian Organik';
              linkTarget = '/food/crops';
            } else if (p.program_type === 'kemitraan') {
              typeBadgeColor = 'bg-amber-50 text-amber-700 border-amber-200';
              TypeIcon = Users;
              typeLabel = 'Kemitraan Modal';
              linkTarget = '/food/overview';
            }

            return (
              <div
                key={p.id}
                className="p-5 rounded-2xl border border-slate-200 bg-white hover:shadow-md transition-all flex flex-col justify-between space-y-4 relative group"
              >
                <div className="space-y-3">
                  {/* Top Bar Card */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200">
                        {p.code}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${typeBadgeColor}`}
                      >
                        <TypeIcon className="w-3 h-3" /> {typeLabel}
                      </span>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(p.status)}`}>
                      {p.status.toUpperCase()}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm leading-snug">{p.name}</h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {p.description || 'Tidak ada deskripsi rinci untuk program ini.'}
                    </p>
                  </div>

                  {/* Metrics Box */}
                  <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 text-xs space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 text-[11px]">Alokasi Anggaran:</span>
                      <span className="font-bold text-purple-900 font-mono text-sm">
                        {formatRupiah(p.budget_allocated)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 text-[11px]">Mulai Pelaksanaan:</span>
                      <span className="text-slate-700 font-medium">{formatTanggal(p.start_date)}</span>
                    </div>
                    {p.partnerCount !== undefined && p.partnerCount > 0 && (
                      <div className="flex justify-between items-center pt-1 border-t border-slate-200/60">
                        <span className="text-slate-500 text-[11px]">Mitra Terkait:</span>
                        <span className="font-semibold text-slate-800">
                          {p.partnerCount} Kelompok ({formatRupiah(p.capitalUsed || 0)})
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEditProgram(p)}
                      className="p-1.5 text-slate-500 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors"
                      title="Edit program ini"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteProgram(p)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Hapus program ini"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <Link
                    to={linkTarget}
                    className="inline-flex items-center gap-1 text-xs font-bold text-purple-700 hover:text-purple-900 hover:underline"
                  >
                    <span>Buka Kegiatan</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}

          {filteredPrograms.length === 0 && (
            <div className="col-span-full p-10 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-3">
              <Sprout className="w-10 h-10 text-slate-300 mx-auto" />
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Tidak ada program yang sesuai kriteria</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-0.5">
                  Coba ubah kata kunci pencarian atau klik tombol di bawah untuk menambahkan program baru.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenCreateProgram}
                className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" /> Input Program Manual Sekarang
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SECTION: MITRA KELOMPOK TANI & PETERNAK */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">Kemitraan Kelompok Peternak & Petani Desa</h3>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 border border-amber-200">
                {partners.length} Mitra
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Pengelolaan dana modal bergulir kelompok masyarakat dan pembagian hasil usaha BUMDesa.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreatePartner}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" /> Tambah Mitra Kelompok
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Nama Kelompok Mitra</th>
                <th className="py-3 px-4">Ketua Kelompok</th>
                <th className="py-3 px-4">Kontak / Dusun</th>
                <th className="py-3 px-4 text-center">Anggota</th>
                <th className="py-3 px-4">Program Terkait</th>
                <th className="py-3 px-4 text-right">Modal Dikelola</th>
                <th className="py-3 px-4 text-center">Bagi Hasil BUMDes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {partners.map((pt) => (
                <tr key={pt.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">{pt.partner_name}</td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{pt.leader_name}</td>
                  <td className="py-3 px-4 text-slate-600">
                    <p>{pt.contact_phone || '-'}</p>
                    <p className="text-[10px] text-slate-400">{pt.village_rt_rw}</p>
                  </td>
                  <td className="py-3 px-4 text-center font-semibold text-slate-700">{pt.member_count} Orang</td>
                  <td className="py-3 px-4 text-slate-700 font-medium">{pt.programName}</td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900 font-mono">
                    {formatRupiah(pt.initial_capital)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {pt.profit_share_bumdes_percent}% BUMDes
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL INPUT / EDIT PROGRAM KETAHANAN PANGAN MANUAL */}
      {showProgramModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-purple-50/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-700 text-white">
                  <Sprout className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    {editingProgramId ? 'Edit Program Ketahanan Pangan' : 'Input Program Ketahanan Pangan Manual'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pencatatan alokasi dana 20% ketahanan pangan desa atau unit usaha BUMDesa
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowProgramModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitProgram} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Program Ketahanan Pangan <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={programForm.name}
                  onChange={(e) => setProgramForm({ ...programForm, name: e.target.value })}
                  placeholder="Contoh: Sentra Penggemukan Sapi Potong / Kebun Jagung Hibrida Desa"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 font-medium text-slate-900"
                  required
                />
              </div>

              {/* Jenis Program Selection */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Jenis Program</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setProgramForm((prev) => ({
                        ...prev,
                        program_type: 'peternakan',
                        code: !editingProgramId ? generateProgramCode('peternakan') : prev.code
                      }));
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center gap-1 ${
                      programForm.program_type === 'peternakan'
                        ? 'border-purple-600 bg-purple-50 text-purple-900 font-bold ring-1 ring-purple-400'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    <Layers className="w-4 h-4 text-purple-700" />
                    <span>Peternakan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProgramForm((prev) => ({
                        ...prev,
                        program_type: 'perikanan',
                        code: !editingProgramId ? generateProgramCode('perikanan') : prev.code
                      }));
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center gap-1 ${
                      programForm.program_type === 'perikanan'
                        ? 'border-blue-600 bg-blue-50 text-blue-900 font-bold ring-1 ring-blue-400'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    <Fish className="w-4 h-4 text-blue-600" />
                    <span>Perikanan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProgramForm((prev) => ({
                        ...prev,
                        program_type: 'pertanian',
                        code: !editingProgramId ? generateProgramCode('pertanian') : prev.code
                      }));
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center gap-1 ${
                      programForm.program_type === 'pertanian'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold ring-1 ring-emerald-400'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    <Sprout className="w-4 h-4 text-emerald-600" />
                    <span>Pertanian</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProgramForm((prev) => ({
                        ...prev,
                        program_type: 'kemitraan',
                        code: !editingProgramId ? generateProgramCode('kemitraan') : prev.code
                      }));
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center gap-1 ${
                      programForm.program_type === 'kemitraan'
                        ? 'border-amber-600 bg-amber-50 text-amber-900 font-bold ring-1 ring-amber-400'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    <Users className="w-4 h-4 text-amber-600" />
                    <span>Kemitraan</span>
                  </button>
                </div>
              </div>

              {/* Kode Program & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700">Kode Program</label>
                    <button
                      type="button"
                      onClick={() =>
                        setProgramForm((prev) => ({
                          ...prev,
                          code: generateProgramCode(prev.program_type)
                        }))
                      }
                      className="text-[10px] text-purple-700 hover:underline inline-flex items-center gap-0.5"
                    >
                      <RotateCcw className="w-2.5 h-2.5" /> Auto-Code
                    </button>
                  </div>
                  <input
                    type="text"
                    value={programForm.code}
                    onChange={(e) => setProgramForm({ ...programForm, code: e.target.value.toUpperCase() })}
                    placeholder="Contoh: PROG-TRN-02"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 font-mono font-bold text-purple-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status Pelaksanaan</label>
                  <select
                    value={programForm.status}
                    onChange={(e) =>
                      setProgramForm({
                        ...programForm,
                        status: e.target.value as any
                      })
                    }
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 font-semibold text-slate-800"
                  >
                    <option value="perencanaan">Perencanaan (Proposal/RAB)</option>
                    <option value="aktif">Aktif (Sedang Berjalan)</option>
                    <option value="panen">Tahap Panen / Penggemukan Akhir</option>
                    <option value="selesai">Selesai (Pertanggungjawaban)</option>
                  </select>
                </div>
              </div>

              {/* Alokasi Anggaran */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">
                    Alokasi Anggaran Biaya (RAB) <span className="text-rose-500">*</span>
                  </label>
                  <span className="font-mono text-purple-800 font-bold text-[11px]">
                    {formatRupiah(programForm.budget_allocated)}
                  </span>
                </div>
                <input
                  type="number"
                  value={programForm.budget_allocated}
                  onChange={(e) =>
                    setProgramForm({ ...programForm, budget_allocated: Number(e.target.value) || 0 })
                  }
                  step={1000000}
                  placeholder="0"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 font-mono font-bold text-slate-900"
                  required
                />
              </div>

              {/* Tanggal Pelaksanaan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Mulai Pelaksanaan <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={programForm.start_date}
                    onChange={(e) => setProgramForm({ ...programForm, start_date: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estimasi Tanggal Selesai / Panen</label>
                  <input
                    type="date"
                    value={programForm.end_date}
                    onChange={(e) => setProgramForm({ ...programForm, end_date: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>
              </div>

              {/* Deskripsi & Sasaran */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Deskripsi & Sasaran Program</label>
                <textarea
                  rows={2}
                  value={programForm.description}
                  onChange={(e) => setProgramForm({ ...programForm, description: e.target.value })}
                  placeholder="Jelaskan target populasi ternak, kapasitas kolam, luas sawah kas desa, atau kelompok petani penerima manfaat..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                ></textarea>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowProgramModal(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingProgram}
                  className="px-5 py-2 bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white rounded-xl font-bold shadow-sm transition-all inline-flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  {isSubmittingProgram ? 'Menyimpan...' : editingProgramId ? 'Simpan Perubahan' : 'Simpan Program Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH MITRA KELOMPOK */}
      {showPartnerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-amber-50/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-600 text-white">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Tambah Mitra Kelompok Tani/Ternak</h3>
                  <p className="text-xs text-slate-500">Pendaftaran kelompok penerima modal bergulir ketahanan pangan</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPartnerModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPartner} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Program Ketahanan Pangan Terkait <span className="text-rose-500">*</span>
                </label>
                <select
                  value={partnerForm.program_id}
                  onChange={(e) => setPartnerForm({ ...partnerForm, program_id: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 font-medium text-slate-900"
                  required
                >
                  <option value="">-- Pilih Program Pangan --</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.code}] {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama Kelompok Mitra <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={partnerForm.partner_name}
                    onChange={(e) => setPartnerForm({ ...partnerForm, partner_name: e.target.value })}
                    placeholder="Contoh: Kelompok Tani Berkah Jaya"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama Ketua Kelompok <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={partnerForm.leader_name}
                    onChange={(e) => setPartnerForm({ ...partnerForm, leader_name: e.target.value })}
                    placeholder="Contoh: Bpk. H. Sukirno"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">No. Kontak / WhatsApp</label>
                  <input
                    type="text"
                    value={partnerForm.contact_phone}
                    onChange={(e) => setPartnerForm({ ...partnerForm, contact_phone: e.target.value })}
                    placeholder="Contoh: 081234567890"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Lokasi Dusun / RT / RW</label>
                  <input
                    type="text"
                    value={partnerForm.village_rt_rw}
                    onChange={(e) => setPartnerForm({ ...partnerForm, village_rt_rw: e.target.value })}
                    placeholder="Contoh: Dusun Krajan RT 02/RW 01"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jumlah Anggota</label>
                  <input
                    type="number"
                    min={1}
                    value={partnerForm.member_count}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, member_count: Number(e.target.value) || 1 })
                    }
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 font-bold"
                  />
                </div>
                <div className="col-span-2">
                  <div className="flex justify-between mb-1">
                    <label className="font-bold text-slate-700">Modal Dikelola (Rp)</label>
                    <span className="font-mono text-amber-800 font-bold text-[10px]">
                      {formatRupiah(partnerForm.initial_capital)}
                    </span>
                  </div>
                  <input
                    type="number"
                    step={1000000}
                    value={partnerForm.initial_capital}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, initial_capital: Number(e.target.value) || 0 })
                    }
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Bagi Hasil untuk BUMDesa (%)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={10}
                    max={90}
                    step={5}
                    value={partnerForm.profit_share_bumdes_percent}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        profit_share_bumdes_percent: Number(e.target.value) || 50
                      })
                    }
                    className="flex-1 accent-amber-600"
                  />
                  <span className="font-mono font-bold text-amber-900 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 text-xs">
                    {partnerForm.profit_share_bumdes_percent}% BUMDesa ({100 - partnerForm.profit_share_bumdes_percent}% Mitra)
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPartnerModal(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPartner}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-sm transition-all inline-flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  {isSubmittingPartner ? 'Menyimpan...' : 'Daftarkan Mitra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
