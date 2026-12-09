import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { InfoButton } from '../../components/common/InfoButton';
import { formatRupiah, formatTanggal } from '../../utils/formatters';
import { 
  Award, 
  Printer, 
  ShieldCheck, 
  CheckCircle2, 
  Calendar, 
  Building2, 
  Users, 
  Scale, 
  FileText, 
  PieChart, 
  Sprout, 
  Coins, 
  Landmark,
  FileCheck2,
  TrendingUp,
  Receipt,
  Edit3,
  Save,
  X,
  BookOpen,
  AlertTriangle,
  Layers,
  HelpCircle,
  Pencil
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ReportHeader } from '../../components/common/ReportHeader';

export function AccountabilityReportPage() {
  const [periodType, setPeriodType] = useState<'tahunan' | 'semesteran'>('tahunan');
  const [year, setYear] = useState('2026');
  const [semester, setSemester] = useState<'1' | '2'>('1');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Edit Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [activeEditTab, setActiveEditTab] = useState<string>('pendahuluan');
  const [editFormData, setEditFormData] = useState<Record<string, { title: string; content: string }>>({});
  const [isSaving, setIsSaving] = useState(false);

  // Direct CALK Edit Modal State
  const [editingCalkNote, setEditingCalkNote] = useState<any | null>(null);
  const [calkNarrative, setCalkNarrative] = useState('');
  const [calkTitle, setCalkTitle] = useState('');
  const [isSavingCalk, setIsSavingCalk] = useState(false);

  const { user } = useAuth();
  const { success, error } = useToast();

  const loadData = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await api.get(
        `/reports/accountability?period_type=${periodType}&year=${year}&semester=${semester}`
      );
      setData(res);

      // Pre-fill edit form state
      if (res.sections) {
        const initialForm: Record<string, { title: string; content: string }> = {};
        Object.keys(res.sections).forEach((k) => {
          initialForm[k] = {
            title: res.sections[k].title || '',
            content: res.sections[k].content || ''
          };
        });
        setEditFormData(initialForm);
      }
    } catch (err: any) {
      console.error(err);
      // v1.4: gagal load tidak lagi diam-diam menampilkan angka Rp 0 dan
      // narasi fallback organisasi contoh.
      setLoadError(err.message || 'Gagal memuat laporan pertanggungjawaban');
      error(err.message || 'Gagal memuat laporan pertanggungjawaban');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [periodType, year, semester]);

  const handleOpenEditSection = (sectionKey: string) => {
    setActiveEditTab(sectionKey);
    setShowEditModal(true);
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    const current = editFormData[activeEditTab];
    if (!current || !current.content.trim()) {
      error('Uraian teks bagian ini tidak boleh kosong');
      return;
    }

    setIsSaving(true);
    try {
      await api.put(`/reports/lpj/sections/${activeEditTab}`, {
        title: current.title,
        content: current.content
      });
      success(`Bagian "${current.title || activeEditTab}" berhasil diperbarui!`);
      setShowEditModal(false);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan perubahan bagian LPJ');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenCalkEdit = (note: any) => {
    setEditingCalkNote(note);
    setCalkTitle(note.title);
    setCalkNarrative(note.narrative);
  };

  const handleSaveCalkNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCalkNote) return;

    setIsSavingCalk(true);
    try {
      await api.put(`/reports/lpj/calk/${editingCalkNote.id}`, {
        title: calkTitle,
        narrative: calkNarrative
      });
      success(`Catatan CALK ${editingCalkNote.note_code} berhasil diperbarui!`);
      setEditingCalkNote(null);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan catatan CALK');
    } finally {
      setIsSavingCalk(false);
    }
  };

  // ---- Ubah Data LPJ per bab (v1.4.2) ----
  // Override isi LPJ: Bab III (kartu angka), Bab V (kartu operasional),
  // Bab XII (3 kartu rencana), Bab XIII (tabel risiko). Nilai override hanya
  // mengubah TAMPILAN LPJ periode ini; jurnal & data operasional tidak berubah.
  type BabKey = 'bab3' | 'bab5' | 'bab12' | 'bab13';
  const BAB_KEYS: Record<BabKey, string[]> = {
    bab3: ['highlights.totalAset', 'highlights.asetLancar', 'highlights.totalPendapatan', 'highlights.labaBersih', 'highlights.pades'],
    bab5: ['market.totalUnits', 'market.kios', 'market.los', 'market.lapak', 'market.terisi', 'market.kosong', 'market.renovasi', 'market.pedagang', 'market.retribusi', 'food.kambing', 'food.kambingLahir', 'food.kolam', 'food.siklusTanam', 'food.penjualanPanen', 'food.surplus'],
    bab12: ['rencana.card1Title', 'rencana.card1Text', 'rencana.card2Title', 'rencana.card2Text', 'rencana.card3Title', 'rencana.card3Text'],
    bab13: ['risiko.rows']
  };
  const [editingBab, setEditingBab] = useState<BabKey | null>(null);
  const [draft, setDraft] = useState<Record<string, any>>({});
  const [savingBab, setSavingBab] = useState(false);
  const canEditLpj = ['admin', 'direktur', 'bendahara'].includes(user?.role || '');
  const overriddenFields: string[] = data?.overriddenFields || [];
  const isOverridden = (key: string) => overriddenFields.includes(key);
  const babHasOverride = (bab: BabKey) => BAB_KEYS[bab].some((k) => isOverridden(k));

  const openBabEditor = (bab: BabKey) => {
    const d: Record<string, any> = {};
    if (bab === 'bab3') {
      const h = data?.highlights || {};
      d['highlights.totalAset'] = String(h.totalAset ?? data?.financial?.posisiKeuangan?.totalAset ?? 0);
      d['highlights.asetLancar'] = String(h.asetLancar ?? data?.financial?.posisiKeuangan?.asetLancar ?? 0);
      d['highlights.totalPendapatan'] = String(h.totalPendapatan ?? data?.financial?.pendapatan?.total ?? 0);
      d['highlights.labaBersih'] = String(h.labaBersih ?? data?.financial?.labaBersih ?? 0);
      d['highlights.pades'] = String(h.pades ?? data?.financial?.profitAllocation?.pades ?? 0);
    } else if (bab === 'bab5') {
      const m = data?.operational?.market || {};
      const f = data?.operational?.food?.summary || {};
      d['market.totalUnits'] = String(m.totalUnits ?? 0);
      d['market.kios'] = String(m.byType?.kios ?? 0);
      d['market.los'] = String(m.byType?.los ?? 0);
      d['market.lapak'] = String(m.byType?.lapak ?? 0);
      d['market.terisi'] = String(m.occupancy?.terisi ?? 0);
      d['market.kosong'] = String(m.occupancy?.kosong ?? 0);
      d['market.renovasi'] = String(m.occupancy?.renovasi ?? 0);
      d['market.pedagang'] = String(m.activeMerchants ?? 0);
      d['market.retribusi'] = String(m.billing?.totalPaid ?? 0);
      d['food.kambing'] = String(f.kambing ?? 0);
      d['food.kambingLahir'] = String(f.kambingLahir ?? 0);
      d['food.kolam'] = String(f.kolam ?? 0);
      d['food.siklusTanam'] = String(f.siklusTanam ?? 0);
      d['food.penjualanPanen'] = String(f.penjualanPanen ?? 0);
      d['food.surplus'] = String(f.surplusPangan ?? 0);
    } else if (bab === 'bab12') {
      const cards = data?.rencana?.cards || [];
      [0, 1, 2].forEach((i) => {
        d[`rencana.card${i + 1}Title`] = cards[i]?.title || '';
        d[`rencana.card${i + 1}Text`] = cards[i]?.text || '';
      });
    } else if (bab === 'bab13') {
      d['risiko.rows'] = (data?.risiko?.rows || []).map((r: any) => ({
        kategori: r.kategori || '', dampak: r.dampak || '', mitigasi: r.mitigasi || ''
      }));
    }
    setDraft(d);
    setEditingBab(bab);
  };

  const saveBab = async (bab: BabKey) => {
    const overrides: Record<string, any> = {};
    for (const key of BAB_KEYS[bab]) {
      if (key === 'risiko.rows') {
        const rows = (draft['risiko.rows'] || [])
          .map((r: any) => ({ kategori: (r.kategori || '').trim(), dampak: (r.dampak || '').trim(), mitigasi: (r.mitigasi || '').trim() }))
          .filter((r: any) => r.kategori || r.dampak || r.mitigasi);
        overrides[key] = rows.length > 0 ? rows : null;
        continue;
      }
      const raw = draft[key];
      if (BAB_KEYS.bab12.includes(key)) {
        overrides[key] = (raw || '').trim() === '' ? null : String(raw).trim();
        continue;
      }
      if (raw === '' || raw === null || raw === undefined) { overrides[key] = null; continue; }
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0) {
        error(`Nilai ${key} harus angka 0 atau lebih.`);
        return;
      }
      overrides[key] = n;
    }
    setSavingBab(true);
    try {
      await api.put('/reports/lpj/overrides', {
        period_type: periodType, year, semester, overrides
      });
      success('Isi LPJ berhasil disimpan.');
      setEditingBab(null);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan isi LPJ');
    } finally {
      setSavingBab(false);
    }
  };

  const resetBab = async (bab: BabKey) => {
    if (!window.confirm('Kembalikan bab ini ke data sistem? Nilai yang diubah manual akan dihapus.')) return;
    setSavingBab(true);
    try {
      const overrides: Record<string, any> = {};
      BAB_KEYS[bab].forEach((k) => { overrides[k] = null; });
      await api.put('/reports/lpj/overrides', {
        period_type: periodType, year, semester, overrides
      });
      success('Bab ini dikembalikan ke data sistem.');
      setEditingBab(null);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal mengembalikan data sistem');
    } finally {
      setSavingBab(false);
    }
  };

  const handleApprove = async () => {    const reportTypeKey = periodType === 'semesteran' ? `lpj_semester_${semester}` : 'lpj_tahunan';
    try {
      const res = await api.post('/reports/approve', {
        report_type: reportTypeKey,
        status: 'approved',
        notes: `Pengesahan Berita Acara ${data?.period?.title || 'LPJ BUMDesa'} Tahun ${year}`,
        document_hash: data?.documentHash
      });
      success(res.message);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal mengesahkan laporan pertanggungjawaban');
    }
  };

  if (loading && !data) {
    return (
      <div className="p-16 text-center text-xs text-slate-500">
        <Award className="w-10 h-10 text-emerald-600 animate-pulse mx-auto mb-3" />
        Menyusun Dokumen Lengkap Laporan Pertanggungjawaban (LPJ) & CALK...
      </div>
    );
  }

  if (loadError && !data) {
    return (
      <div className="p-8">
        <div className="max-w-2xl mx-auto bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto mb-3" />
          <h3 className="font-bold text-rose-900">Dokumen LPJ tidak dapat dimuat</h3>
          <p className="text-xs text-rose-700 mt-1">{loadError}</p>
          <button onClick={() => loadData()} className="mt-4 px-4 py-2 bg-rose-700 text-white rounded-xl text-xs font-bold">
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  const fin = data?.financial;
  const op = data?.operational;
  const period = data?.period;
  const org = data?.organization;
  const officials = data?.officials;
  const meta = data?.meta;
  const sections = data?.sections || {};
  const calkNotes = data?.calk?.notes || [];

  return (
    <div className="space-y-6">
      {/* Top Action Bar (Hidden on Print) */}
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Laporan Pertanggungjawaban (LPJ) & CALK BUMDesa
            </h2>
            <p className="text-xs text-slate-500">
              Dokumen Resmi Musyawarah Desa (Musdes) & Evaluasi Semesteran Sesuai PP No. 11/2021 & SAK EMKM.
            </p>
          </div>
        </div>

        {/* Period Selectors & Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Toggle Jenis: Tahunan vs Semesteran */}
          <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPeriodType('tahunan')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                periodType === 'tahunan'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              LPJ Tahunan (Musdes)
            </button>
            <button
              type="button"
              onClick={() => setPeriodType('semesteran')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                periodType === 'semesteran'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              LPJ Semesteran
            </button>
          </div>

          {/* Sub-toggle Semester jika mode semesteran */}
          {periodType === 'semesteran' && (
            <div className="inline-flex p-1 bg-blue-50 rounded-xl border border-blue-200 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSemester('1')}
                className={`px-2.5 py-1.5 rounded-lg transition-all ${
                  semester === '1'
                    ? 'bg-blue-600 text-white shadow-xs font-bold'
                    : 'text-blue-700 hover:bg-blue-100'
                }`}
              >
                Semester I
              </button>
              <button
                type="button"
                onClick={() => setSemester('2')}
                className={`px-2.5 py-1.5 rounded-lg transition-all ${
                  semester === '2'
                    ? 'bg-blue-600 text-white shadow-xs font-bold'
                    : 'text-blue-700 hover:bg-blue-100'
                }`}
              >
                Semester II
              </button>
            </div>
          )}

          {/* Selector Tahun Buku */}
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500"
          >
            <option value="2026">Tahun 2026</option>
            <option value="2025">Tahun 2025</option>
          </select>

          {/* Tombol Menu Edit Konten Narasi LPJ */}
          {['admin', 'direktur', 'bendahara'].includes(user?.role || '') && (
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
              title="Edit narasi pendahuluan, profil, manajemen, analisa, rencana kerja, dan risiko"
            >
              <Edit3 className="w-4 h-4" />
              Menu Edit LPJ
            </button>
          )}

          {/* Tombol Pengesahan Dokumen */}
          {['admin', 'direktur', 'bendahara'].includes(user?.role || '') && (
            <button
              onClick={handleApprove}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
              title="Sahkan Berita Acara Naskah LPJ"
            >
              <ShieldCheck className="w-4 h-4" />
              Sahkan LPJ
            </button>
          )}

          {/* Tombol Cetak Dokumen Naskah Resmi */}
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-slate-900 hover:bg-slate-800 active:bg-black text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
          >
            <Printer className="w-4 h-4" />
            Cetak Naskah Resmi (PDF)
          </button>
        </div>
      </div>

      {/* Quick Section Jump Navigator (Screen Only) */}
      <div className="no-print bg-slate-100/80 p-3 rounded-2xl border border-slate-200 flex items-center gap-2 overflow-x-auto text-[11px] font-semibold text-slate-600">
        <span className="shrink-0 text-slate-400 font-bold uppercase text-[10px] pl-1">Daftar Isi LPJ:</span>
        <a href="#sec-1" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">1. Pendahuluan</a>
        <a href="#sec-2" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">2. Profil</a>
        <a href="#sec-3" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">3. Ikhtisar Keuangan</a>
        <a href="#sec-4" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">4. Manajemen</a>
        <a href="#sec-5" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">5. Kinerja Usaha</a>
        <a href="#sec-6" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">6. Laba Rugi</a>
        <a href="#sec-7" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">7. Posisi Keuangan</a>
        <a href="#sec-8" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">8. Kewajiban & Ekuitas</a>
        <a href="#sec-9" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">9. Perubahan Ekuitas</a>
        <a href="#sec-10" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">10. Arus Kas</a>
        <a href="#sec-11" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">11. CALK</a>
        <a href="#sec-12" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">12. Rencana Kerja</a>
        <a href="#sec-13" className="hover:text-blue-700 hover:underline shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200">13. Risiko Usaha</a>
      </div>

      {/* Main Document Paper (Print-Ready Canvas) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 max-w-4xl mx-auto space-y-9 print-clean text-slate-800">
        {/* 1. KOP SURAT RESMI LEMBAGA DINAS DESA & BUMDESA */}
        <ReportHeader
          title={period?.title || 'Laporan Pertanggungjawaban (LPJ)'}
          subtitle="Konsolidasi Kinerja Operasional Unit Usaha, Tata Kelola & Catatan atas Laporan Keuangan (CALK)"
          periodText={period?.rangeText}
          reportNumber={period?.docNumber}
          attachmentNotice={period?.attachmentNotice}
          version={meta?.version_number || 1}
          statusBadge={meta?.status ? `STATUS DOKUMEN: ${meta.status.toUpperCase()}` : undefined}
          org={org}
        />

        {/* 1. PENDAHULUAN */}
        <section id="sec-1" className="space-y-3 pt-2">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                BAB I
              </span>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
                1. Pendahuluan & Dasar Hukum
              </h3>
            </div>
            {['admin', 'direktur', 'bendahara'].includes(user?.role || '') && (
              <button
                type="button"
                onClick={() => handleOpenEditSection('pendahuluan')}
                className="no-print inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
              >
                <Pencil className="w-3 h-3" /> Sunting
              </button>
            )}
          </div>

          <p className="text-xs text-slate-800 leading-relaxed text-justify">
            {sections?.pendahuluan?.content ||
              `Laporan Pertanggungjawaban (LPJ) ini disusun sebagai bentuk transparansi, akuntabilitas publik, dan pertanggungjawaban hukum Direksi serta Pengelola Operasional BUMDesa '${org?.name || ''}' kepada masyarakat Desa ${org?.village_name || ''} melalui forum Musyawarah Desa (Musdes). Landasan hukum penyusunan mengacu pada Undang-Undang No. 6 Tahun 2014 tentang Desa, Peraturan Pemerintah No. 11 Tahun 2021 tentang Badan Usaha Milik Desa, Peraturan Menteri Desa PDTT No. 3 Tahun 2021, serta Peraturan Desa ${org?.village_name || ''} No. 04 Tahun 2021 tentang Pendirian dan Pengelolaan BUMDesa.`}
          </p>
        </section>

        {/* 2. PROFIL SINGKAT */}
        <section id="sec-2" className="space-y-3 pt-2">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                BAB II
              </span>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
                2. Profil Singkat BUMDesa & Kepengurusan
              </h3>
            </div>
            {['admin', 'direktur', 'bendahara'].includes(user?.role || '') && (
              <button
                type="button"
                onClick={() => handleOpenEditSection('profil_singkat')}
                className="no-print inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
              >
                <Pencil className="w-3 h-3" /> Sunting
              </button>
            )}
          </div>

          <p className="text-xs text-slate-800 leading-relaxed text-justify">
            {sections?.profil_singkat?.content ||
              `BUMDesa '${org?.name || ''}' Desa ${org?.village_name || ''} berbadan hukum resmi Kementerian Hukum dan HAM RI Nomor ${org?.legal_identity_number || ''}. Visi: Mewujudkan kemandirian ekonomi desa yang berkeadilan, berdaya saing, dan berkesinambungan. Misi: Mengoptimalkan pemanfaatan aset produktif milik desa, memperluas kesempatan berusaha dan lapangan kerja bagi warga desa, serta memberikan kontribusi nyata terhadap Pendapatan Asli Desa (PADes).`}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl print:border-black">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Penasihat</span>
              <strong className="text-slate-900 text-xs block mt-0.5">{officials?.advisor?.name || data?.organization?.advisor_name}</strong>
              <span className="text-[9px] text-slate-500">{data?.organization?.advisor_title || `Kepala Desa ${data?.organization?.village_name || 'Sukamaju'}`}</span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl print:border-black">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Pengawas</span>
              <strong className="text-slate-900 text-xs block mt-0.5">{officials?.supervisor?.name || data?.organization?.supervisor_name}</strong>
              <span className="text-[9px] text-slate-500">{data?.organization?.supervisor_title || 'Ketua Pengawas / BPD'}</span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl print:border-black">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Direktur</span>
              <strong className="text-slate-900 text-xs block mt-0.5">{officials?.director?.name || data?.organization?.director_name || data?.organization?.leader_name}</strong>
              <span className="text-[9px] text-slate-500">{data?.organization?.director_title || 'Pelaksana Operasional'}</span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl print:border-black">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Bendahara</span>
              <strong className="text-slate-900 text-xs block mt-0.5">{officials?.treasurer?.name || data?.organization?.treasurer_name}</strong>
              <span className="text-[9px] text-slate-500">{data?.organization?.treasurer_title || 'Akuntan & Pembukuan'}</span>
            </div>
          </div>
        </section>

        {/* 3. IKHTISAR KEUANGAN */}
        <section id="sec-3" className="space-y-3 pt-2">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                BAB III
              </span>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
                3. Ikhtisar Keuangan (Financial Highlights)
              </h3>
              {babHasOverride('bab3') && (
                <span className="no-print text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">Data diubah manual</span>
              )}
            </div>
            {canEditLpj && editingBab !== 'bab3' && (
              <button
                type="button"
                onClick={() => openBabEditor('bab3')}
                className="no-print inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
              >
                <Pencil className="w-3 h-3" /> Ubah Data
              </button>
            )}
          </div>

          {editingBab === 'bab3' ? (
            <div className="no-print p-4 bg-amber-50/60 border border-amber-300 rounded-2xl space-y-3">
              <p className="text-[11px] text-amber-800 leading-relaxed">
                <InfoButton helpKey="form-lpj-override" /> Angka di bawah ini menggantikan angka sistem <strong>hanya untuk LPJ periode ini</strong>
                (Bab VII–IX tetap memakai angka jurnal). Kosongkan isian untuk kembali ke data sistem.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {([
                  ['highlights.totalAset', 'Total Aset Desa (Rp)'],
                  ['highlights.asetLancar', 'Aset Lancar (Rp)'],
                  ['highlights.totalPendapatan', 'Total Pendapatan (Rp)'],
                  ['highlights.labaBersih', 'Laba Bersih Usaha (Rp)'],
                  ['highlights.pades', `Setoran PADes (${data?.highlights?.padesPercent ?? fin?.profitAllocation?.padesPercent ?? 35}%) (Rp)`]
                ] as const).map(([key, label]) => (
                  <label key={key} className="block">
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      {label}
                      {isOverridden(key) && <span className="text-[9px] bg-amber-200 text-amber-900 font-bold px-1.5 py-0.5 rounded-full">manual</span>}
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={draft[key] ?? ''}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                      placeholder="Kosong = data sistem"
                      className="mt-1 w-full px-3 py-2 bg-white border border-amber-300 rounded-xl font-bold text-right text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => saveBab('bab3')}
                  disabled={savingBab}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" /> {savingBab ? 'Menyimpan...' : 'Simpan'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBab(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                >
                  <X className="w-3.5 h-3.5" /> Batal
                </button>
                <button
                  type="button"
                  onClick={() => resetBab('bab3')}
                  disabled={savingBab}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-amber-300 text-amber-800 rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  Kembalikan ke data sistem
                </button>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-center print:border-black">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Total Aset Desa</span>
              <span className="text-sm sm:text-base font-black text-slate-900 mt-1 block">
                {formatRupiah(data?.highlights?.totalAset ?? fin?.posisiKeuangan?.totalAset ?? 0)}
              </span>
              <span className="text-[9px] text-slate-500">Lancar: {formatRupiah(data?.highlights?.asetLancar ?? fin?.posisiKeuangan?.asetLancar ?? 0)}</span>
            </div>

            <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl text-center print:border-black">
              <span className="text-[10px] font-bold text-blue-700 uppercase block">Total Pendapatan</span>
              <span className="text-sm sm:text-base font-black text-blue-900 mt-1 block">
                {formatRupiah(data?.highlights?.totalPendapatan ?? fin?.pendapatan?.total ?? 0)}
              </span>
              <span className="text-[9px] text-blue-600">Unit Pasar & Ketahanan Pangan</span>
            </div>

            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl text-center print:border-black">
              <span className="text-[10px] font-bold text-emerald-700 uppercase block">Laba Bersih Usaha</span>
              <span className="text-sm sm:text-base font-black text-emerald-900 mt-1 block">
                {formatRupiah(data?.highlights?.labaBersih ?? fin?.labaBersih ?? 0)}
              </span>
              <span className="text-[9px] text-emerald-600">Surplus Bersih Periode Berjalan</span>
            </div>

            <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl text-center print:border-black">
              <span className="text-[10px] font-bold text-amber-700 uppercase block">Setoran PADes ({data?.highlights?.padesPercent ?? fin?.profitAllocation?.padesPercent ?? 35}%)</span>
              <span className="text-sm sm:text-base font-black text-amber-900 mt-1 block">
                {formatRupiah(data?.highlights?.pades ?? fin?.profitAllocation?.pades ?? 0)}
              </span>
              <span className="text-[9px] text-amber-700">Kontribusi Kas Asli Desa</span>
            </div>
          </div>
          )}
        </section>

        {/* 4. LAPORAN MANAGEMENT */}
        <section id="sec-4" className="space-y-3 pt-2">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                BAB IV
              </span>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
                4. Laporan Management (Direksi)
              </h3>
            </div>
            {['admin', 'direktur', 'bendahara'].includes(user?.role || '') && (
              <button
                type="button"
                onClick={() => handleOpenEditSection('laporan_management')}
                className="no-print inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
              >
                <Pencil className="w-3 h-3" /> Sunting
              </button>
            )}
          </div>

          <p className="text-xs text-slate-800 leading-relaxed text-justify">
            {sections?.laporan_management?.content ||
              `Sepanjang periode berjalan, manajemen pelaksana operasional BUMDesa memfokuskan strategi pada tiga pilar utama: penertiban administrasi perikatan sewa dan pemutakhiran data unit kios, los, dan lapak Pasar Desa ${org?.village_name || ''}; perluasan program ketahanan pangan desa melalui pola kemitraan penggemukan kambing, budidaya bioflok lele, dan pertanian organik; serta peningkatan disiplin pembukuan berpasangan berbasis standar akuntansi keuangan. Seluruh kebijakan manajerial senantiasa dikonsultasikan bersama Penasihat (Kepala Desa) dan Badan Pengawas BUMDesa.`}
          </p>
        </section>

        {/* 5. ANALISA KINERJA USAHA */}
        <section id="sec-5" className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                BAB V
              </span>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
                5. Analisa Kinerja Usaha Unit-Unit BUMDesa
              </h3>
              {babHasOverride('bab5') && (
                <span className="no-print text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">Data diubah manual</span>
              )}
            </div>
            <div className="no-print flex items-center gap-3">
              {canEditLpj && editingBab !== 'bab5' && (
                <button
                  type="button"
                  onClick={() => openBabEditor('bab5')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                >
                  <Pencil className="w-3 h-3" /> Ubah Data
                </button>
              )}
              {['admin', 'direktur', 'bendahara'].includes(user?.role || '') && (
                <button
                  type="button"
                  onClick={() => handleOpenEditSection('analisa_kinerja')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                >
                  <Pencil className="w-3 h-3" /> Sunting
                </button>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-800 leading-relaxed text-justify">
            {sections?.analisa_kinerja?.content ||
              "Secara keseluruhan, kinerja operasional BUMDesa menunjukkan tren pertumbuhan yang sehat dan terukur. Rincian kinerja per unit — tingkat okupansi tempat usaha pasar, penerimaan sewa dan retribusi, serta hasil penjualan ternak dan panen — tersaji pada tabel kinerja di bawah ini berdasarkan data operasional yang tercatat pada sistem."}
          </p>

          {editingBab === 'bab5' ? (
            <div className="no-print p-4 bg-amber-50/60 border border-amber-300 rounded-2xl space-y-4">
              <p className="text-[11px] text-amber-800 leading-relaxed">
                <InfoButton helpKey="form-lpj-override" /> Angka di bawah ini menggantikan data operasional <strong>hanya untuk LPJ periode ini</strong>.
                Kosongkan isian untuk kembali ke data sistem. Okupansi dan komoditas aktif dihitung ulang otomatis dari angka yang diisi.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-white rounded-2xl border border-amber-200 space-y-2.5">
                  <strong className="block text-slate-900">Unit Pasar Desa</strong>
                  {([
                    ['market.totalUnits', 'Total Unit Pasar'],
                    ['market.kios', 'Unit Kios'],
                    ['market.los', 'Unit Los'],
                    ['market.lapak', 'Unit Lapak'],
                    ['market.terisi', 'Unit Terisi / Disewa'],
                    ['market.kosong', 'Unit Kosong'],
                    ['market.renovasi', 'Unit Renovasi'],
                    ['market.pedagang', 'Pedagang Aktif'],
                    ['market.retribusi', 'Realisasi Penerimaan Retribusi (Rp)']
                  ] as const).map(([key, label]) => (
                    <label key={key} className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                        {label}
                        {isOverridden(key) && <span className="text-[9px] bg-amber-200 text-amber-900 font-bold px-1.5 py-0.5 rounded-full">manual</span>}
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={draft[key] ?? ''}
                        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                        placeholder="data sistem"
                        className="w-32 px-2 py-1.5 bg-white border border-amber-300 rounded-lg font-bold text-right text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </label>
                  ))}
                  <p className="text-[11px] text-slate-500 pt-1">
                    Okupansi terhitung: <strong className="text-slate-900">
                      {Number(draft['market.totalUnits']) > 0 ? Math.round((Number(draft['market.terisi']) || 0) / Number(draft['market.totalUnits']) * 100) : 0}%
                    </strong>
                  </p>
                </div>
                <div className="p-4 bg-white rounded-2xl border border-amber-200 space-y-2.5">
                  <strong className="block text-slate-900">Unit Ketahanan Pangan & Ternak</strong>
                  {([
                    ['food.kambing', 'Populasi Kambing Etawa (ekor)'],
                    ['food.kambingLahir', 'Kelahiran Kambing (ekor)'],
                    ['food.kolam', 'Kolam Bioflok (kolam)'],
                    ['food.siklusTanam', 'Siklus Tanam Padi'],
                    ['food.penjualanPanen', 'Total Penjualan Panen (Rp)'],
                    ['food.surplus', 'Surplus Usaha Pangan (Rp)']
                  ] as const).map(([key, label]) => (
                    <label key={key} className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                        {label}
                        {isOverridden(key) && <span className="text-[9px] bg-amber-200 text-amber-900 font-bold px-1.5 py-0.5 rounded-full">manual</span>}
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={draft[key] ?? ''}
                        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                        placeholder="data sistem"
                        className="w-32 px-2 py-1.5 bg-white border border-amber-300 rounded-lg font-bold text-right text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </label>
                  ))}
                  <p className="text-[11px] text-slate-500 pt-1">
                    Komoditas aktif terhitung: <strong className="text-slate-900">
                      {((Number(draft['food.kambing']) || 0) > 0 ? 1 : 0) + ((Number(draft['food.kolam']) || 0) > 0 ? 1 : 0) + ((Number(draft['food.siklusTanam']) || 0) > 0 ? 1 : 0)}
                    </strong>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => saveBab('bab5')}
                  disabled={savingBab}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" /> {savingBab ? 'Menyimpan...' : 'Simpan'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBab(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                >
                  <X className="w-3.5 h-3.5" /> Batal
                </button>
                <button
                  type="button"
                  onClick={() => resetBab('bab5')}
                  disabled={savingBab}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-amber-300 text-amber-800 rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  Kembalikan ke data sistem
                </button>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Unit Pasar */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 print:border-black space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-blue-700" />
                  Unit Pasar Desa ({op?.market?.totalUnits || 0} Unit)
                </span>
                <span className="font-semibold text-blue-700">Okupansi: {op?.market?.occupancyRate}%</span>
              </div>
              <div className="space-y-1.5 text-slate-700">
                <div className="flex justify-between">
                  <span>Unit Kios:</span>
                  <span className="font-bold">{op?.market?.byType?.kios} Unit</span>
                </div>
                <div className="flex justify-between">
                  <span>Unit Los:</span>
                  <span className="font-bold">{op?.market?.byType?.los} Unit</span>
                </div>
                <div className="flex justify-between">
                  <span>Unit Lapak:</span>
                  <span className="font-bold">{op?.market?.byType?.lapak} Unit</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-semibold pt-1 border-t border-slate-200">
                  <span>Unit Terisi / Disewa:</span>
                  <span>{op?.market?.occupancy?.terisi} Unit ({op?.market?.activeMerchants} Pedagang)</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Unit Kosong / Renovasi:</span>
                  <span>{op?.market?.occupancy?.kosong + op?.market?.occupancy?.renovasi} Unit</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200 font-bold text-slate-900">
                  <span>Realisasi Penerimaan Retribusi:</span>
                  <span className="text-blue-700">{formatRupiah(op?.market?.billing?.totalPaid || 0)}</span>
                </div>
              </div>
            </div>

            {/* Unit Ketahanan Pangan */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 print:border-black space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Sprout className="w-4 h-4 text-emerald-700" />
                  Unit Ketahanan Pangan & Ternak
                </span>
                <span className="font-semibold text-emerald-700">
                  {op?.food?.summary?.komoditasAktif ?? ((op?.food?.livestock ? 1 : 0) + ((op?.food?.fishBatches?.length || 0) > 0 ? 1 : 0) + ((op?.food?.crops?.length || 0) > 0 ? 1 : 0))} Komoditas Aktif
                </span>
              </div>
              <div className="space-y-1.5 text-slate-700">
                <div className="flex justify-between">
                  <span>Populasi Kambing Etawa:</span>
                  {(op?.food?.summary?.kambing ?? op?.food?.livestock?.current_count ?? 0) > 0 ? (
                    <span className="font-bold">{op?.food?.summary?.kambing ?? op.food.livestock.current_count} Ekor (Lahir: +{op?.food?.summary?.kambingLahir ?? op?.food?.livestock?.birth_count ?? 0})</span>
                  ) : (
                    <span className="font-bold text-slate-500 italic">Belum ada batch ternak</span>
                  )}
                </div>
                <div className="flex justify-between">
                  <span>Budidaya Kolam Bioflok:</span>
                  <span className="font-bold">{(op?.food?.summary?.kolam ?? op?.food?.fishBatches?.length ?? 0) > 0 ? `${op?.food?.summary?.kolam ?? op.food.fishBatches.length} Kolam` : 'Belum ada data kolam'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Sawah Padi Organik:</span>
                  <span className="font-bold">{(op?.food?.summary?.siklusTanam ?? op?.food?.crops?.length ?? 0) > 0 ? `${op?.food?.summary?.siklusTanam ?? op.food.crops.length} Siklus Tanam` : 'Belum ada data tanaman'}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-semibold pt-1 border-t border-slate-200">
                  <span>Total Penjualan Panen:</span>
                  <span className="font-bold">{formatRupiah(op?.food?.summary?.penjualanPanen ?? op?.food?.sales?.totalSales ?? 0)}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200 font-bold text-slate-900">
                  <span>Surplus Usaha Pangan:</span>
                  <span className="text-emerald-700">{formatRupiah(op?.food?.summary?.surplusPangan ?? ((fin?.pendapatan?.pangan || 0) - (fin?.beban?.pangan || 0)))}</span>
                </div>
              </div>
            </div>
          </div>
          )}
        </section>

        {/* 6. LAPORAN LABA RUGI */}
        <section id="sec-6" className="space-y-3 pt-2">
          <div className="flex items-center gap-2 border-b-2 border-slate-900 pb-1.5">
            <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
              BAB VI
            </span>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
              6. Laporan Laba Rugi Komprehensif
            </h3>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 print:border-black">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Uraian Akun Pendapatan & Beban</th>
                  <th className="py-2.5 px-4 text-right w-44">Sub Total (Rp)</th>
                  <th className="py-2.5 px-4 text-right w-44">Jumlah Nominal (Rp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="bg-blue-50/20 font-bold text-slate-900">
                  <td colSpan={3} className="py-2 px-4">I. PENDAPATAN USAHA</td>
                </tr>
                <tr>
                  <td className="py-2 px-4 pl-8 text-slate-700">Pendapatan Unit Pengelola Pasar Desa (Sewa & Retribusi Karcis)</td>
                  <td className="py-2 px-4 text-right text-slate-700">{formatRupiah(fin?.pendapatan?.pasar || 0)}</td>
                  <td></td>
                </tr>
                <tr>
                  <td className="py-2 px-4 pl-8 text-slate-700">Pendapatan Unit Ketahanan Pangan (Penjualan Kambing & Hasil Panen)</td>
                  <td className="py-2 px-4 text-right text-slate-700">{formatRupiah(fin?.pendapatan?.pangan || 0)}</td>
                  <td></td>
                </tr>
                {(fin?.pendapatan?.lain || 0) !== 0 && (
                  <tr>
                    <td className="py-2 px-4 pl-8 text-slate-700">Pendapatan Lain-lain (Bunga Bank & Jasa Giro)</td>
                    <td className="py-2 px-4 text-right text-slate-700">{formatRupiah(fin?.pendapatan?.lain || 0)}</td>
                    <td></td>
                  </tr>
                )}
                <tr className="bg-blue-50/50 font-bold text-blue-950">
                  <td className="py-2.5 px-4 pl-4">TOTAL PENDAPATAN KONSOLIDASI</td>
                  <td></td>
                  <td className="py-2.5 px-4 text-right text-blue-900 font-black">{formatRupiah(fin?.pendapatan?.total || 0)}</td>
                </tr>

                <tr className="bg-rose-50/20 font-bold text-slate-900">
                  <td colSpan={3} className="py-2 px-4">II. BEBAN OPERASIONAL & UMUM</td>
                </tr>
                <tr>
                  <td className="py-2 px-4 pl-8 text-slate-700">Beban Operasional Unit Pasar Desa (Kebersihan, Keamanan, Listrik)</td>
                  <td className="py-2 px-4 text-right text-slate-700">{formatRupiah(fin?.beban?.pasar || 0)}</td>
                  <td></td>
                </tr>
                <tr>
                  <td className="py-2 px-4 pl-8 text-slate-700">Beban Operasional Unit Ketahanan Pangan (Pakan, Pupuk, Perawatan)</td>
                  <td className="py-2 px-4 text-right text-slate-700">{formatRupiah(fin?.beban?.pangan || 0)}</td>
                  <td></td>
                </tr>
                <tr>
                  <td className="py-2 px-4 pl-8 text-slate-700">Beban Administrasi, ATK & Keperluan Umum Kantor</td>
                  <td className="py-2 px-4 text-right text-slate-700">{formatRupiah(fin?.beban?.umum || 0)}</td>
                  <td></td>
                </tr>
                <tr className="bg-rose-50/50 font-bold text-rose-950">
                  <td className="py-2.5 px-4 pl-4">TOTAL BEBAN OPERASIONAL</td>
                  <td></td>
                  <td className="py-2.5 px-4 text-right text-rose-900 font-black">{formatRupiah(fin?.beban?.total || 0)}</td>
                </tr>
              </tbody>
              <tfoot className="bg-emerald-100/70 font-black border-t-2 border-slate-900 text-slate-950 text-xs">
                <tr>
                  <td colSpan={2} className="py-3 px-4">SURPLUS / LABA BERSIH PERIODE BERJALAN:</td>
                  <td className="py-3 px-4 text-right text-emerald-900 font-black text-sm">
                    {formatRupiah(fin?.labaBersih || 0)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* 7. LAPORAN POSISI KEUANGAN (ASET) */}
        <section id="sec-7" className="space-y-3 pt-2">
          <div className="flex items-center gap-2 border-b-2 border-slate-900 pb-1.5">
            <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
              BAB VII
            </span>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
              7. Laporan Posisi Keuangan (Aset Kelolaan)
            </h3>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 print:border-black">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Pos Akun Aset</th>
                  <th className="py-2.5 px-4 text-right w-44">Rincian Saldo (Rp)</th>
                  <th className="py-2.5 px-4 text-right w-44">Sub Total (Rp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="bg-slate-50 font-bold text-slate-900">
                  <td colSpan={3} className="py-2 px-4">A. ASET LANCAR</td>
                </tr>
                {/* v1.4: rincian dari saldo akun periode berjalan — bukan angka contoh */}
                {(fin?.posisiKeuanganDetail?.asetLancar?.items || []).map((a: any) => (
                  <tr key={a.id}>
                    <td className="py-2 px-4 pl-8 text-slate-700">{a.code} {a.name}</td>
                    <td className="py-2 px-4 text-right text-slate-700">{formatRupiah(a.balance)}</td>
                    <td></td>
                  </tr>
                ))}
                <tr className="bg-slate-100/70 font-bold text-slate-900">
                  <td className="py-2.5 px-4 pl-4">TOTAL ASET LANCAR</td>
                  <td></td>
                  <td className="py-2.5 px-4 text-right font-black text-slate-950">{formatRupiah(fin?.posisiKeuangan?.asetLancar || 0)}</td>
                </tr>

                <tr className="bg-slate-50 font-bold text-slate-900">
                  <td colSpan={3} className="py-2 px-4">B. ASET TETAP & INFRASTRUKTUR DESA</td>
                </tr>
                {(fin?.posisiKeuanganDetail?.asetTetap?.items || []).map((a: any) => (
                  <tr key={a.id}>
                    <td className="py-2 px-4 pl-8 text-slate-700">{a.code} {a.name}</td>
                    <td className="py-2 px-4 text-right text-slate-700">{formatRupiah(a.balance)}</td>
                    <td></td>
                  </tr>
                ))}
                <tr className="bg-slate-100/70 font-bold text-slate-900">
                  <td className="py-2.5 px-4 pl-4">TOTAL ASET TETAP BERSIH</td>
                  <td></td>
                  <td className="py-2.5 px-4 text-right font-black text-slate-950">{formatRupiah(fin?.posisiKeuangan?.asetTetap || 0)}</td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-900 text-white font-black text-xs">
                <tr>
                  <td colSpan={2} className="py-3 px-4 uppercase">TOTAL ASET BUMDesa:</td>
                  <td className="py-3 px-4 text-right text-emerald-400 font-black text-sm">
                    {formatRupiah(fin?.posisiKeuangan?.totalAset || 0)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* 8. KEWAJIBAN DAN EKUITAS */}
        <section id="sec-8" className="space-y-3 pt-2">
          <div className="flex items-center gap-2 border-b-2 border-slate-900 pb-1.5">
            <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
              BAB VIII
            </span>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
              8. Kewajiban dan Ekuitas Modal
            </h3>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 print:border-black">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Pos Akun Kewajiban & Ekuitas</th>
                  <th className="py-2.5 px-4 text-right w-44">Rincian Saldo (Rp)</th>
                  <th className="py-2.5 px-4 text-right w-44">Sub Total (Rp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="bg-slate-50 font-bold text-slate-900">
                  <td colSpan={3} className="py-2 px-4">A. KEWAJIBAN (LIABILITAS)</td>
                </tr>
                {/* v1.4: rincian dari saldo akun periode berjalan */}
                {(fin?.posisiKeuanganDetail?.kewajiban?.items || []).map((a: any) => (
                  <tr key={a.id}>
                    <td className="py-2 px-4 pl-8 text-slate-700">{a.code} {a.name}</td>
                    <td className="py-2 px-4 text-right text-slate-700">{formatRupiah(a.balance)}</td>
                    <td></td>
                  </tr>
                ))}
                <tr className="bg-slate-100/70 font-bold text-slate-900">
                  <td className="py-2.5 px-4 pl-4">TOTAL KEWAJIBAN</td>
                  <td></td>
                  <td className="py-2.5 px-4 text-right font-black text-slate-950">{formatRupiah(fin?.posisiKeuangan?.kewajiban || 0)}</td>
                </tr>

                <tr className="bg-slate-50 font-bold text-slate-900">
                  <td colSpan={3} className="py-2 px-4">B. EKUITAS / PERMODALAN DESA</td>
                </tr>
                {(fin?.posisiKeuanganDetail?.ekuitas?.items || []).map((a: any) => (
                  <tr key={a.id}>
                    <td className="py-2 px-4 pl-8 text-slate-700">{a.code} {a.name}</td>
                    <td className="py-2 px-4 text-right text-slate-700">{formatRupiah(a.balance)}</td>
                    <td></td>
                  </tr>
                ))}
                <tr>
                  <td className="py-2 px-4 pl-8 text-slate-700">Surplus / Laba Bersih Tahun Berjalan</td>
                  <td className="py-2 px-4 text-right text-emerald-800 font-bold">{formatRupiah(fin?.labaBersih || 0)}</td>
                  <td></td>
                </tr>
                <tr className="bg-slate-100/70 font-bold text-slate-900">
                  <td className="py-2.5 px-4 pl-4">TOTAL EKUITAS BUMDesa</td>
                  <td></td>
                  <td className="py-2.5 px-4 text-right font-black text-slate-950">{formatRupiah(fin?.posisiKeuangan?.totalEkuitas || 0)}</td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-900 text-white font-black text-xs">
                <tr>
                  <td colSpan={2} className="py-3 px-4 uppercase">TOTAL KEWAJIBAN & EKUITAS (SEIMBANG):</td>
                  <td className="py-3 px-4 text-right text-emerald-400 font-black text-sm">
                    {formatRupiah((fin?.posisiKeuangan?.kewajiban || 0) + (fin?.posisiKeuangan?.totalEkuitas || 0))}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* 9. LAPORAN PERUBAHAN EKUITAS */}
        <section id="sec-9" className="space-y-3 pt-2">
          <div className="flex items-center gap-2 border-b-2 border-slate-900 pb-1.5">
            <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
              BAB IX
            </span>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
              9. Laporan Perubahan Ekuitas
            </h3>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 print:border-black">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Uraian Komponen Ekuitas</th>
                  <th className="py-2.5 px-4 text-right w-44">Modal Desa (Rp)</th>
                  <th className="py-2.5 px-4 text-right w-44">Saldo Laba (Rp)</th>
                  <th className="py-2.5 px-4 text-right w-44">Total Ekuitas (Rp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {/* v1.4: semua baris dihitung dari jurnal periode berjalan;
                    baris-barisnya menjumlah ke saldo akhir. Alokasi SHU hanya
                    usulan (belum dibukukan) sehingga tidak dikurangkan. */}
                <tr>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">Saldo Awal per 1 Januari {year}</td>
                  <td className="py-2.5 px-4 text-right">{formatRupiah(fin?.perubahanEkuitas?.saldoAwalModal || 0)}</td>
                  <td className="py-2.5 px-4 text-right">{formatRupiah(fin?.perubahanEkuitas?.saldoAwalLaba || 0)}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-slate-900">{formatRupiah((fin?.perubahanEkuitas?.saldoAwalModal || 0) + (fin?.perubahanEkuitas?.saldoAwalLaba || 0))}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 pl-8">Tambahan Penyertaan Modal Desa (APBDes)</td>
                  <td className="py-2.5 px-4 text-right">{formatRupiah(fin?.perubahanEkuitas?.penyertaanModalBaru || 0)}</td>
                  <td className="py-2.5 px-4 text-right">-</td>
                  <td className="py-2.5 px-4 text-right">{formatRupiah(fin?.perubahanEkuitas?.penyertaanModalBaru || 0)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 pl-8">Cadangan & Saldo Laba Ditahan</td>
                  <td className="py-2.5 px-4 text-right">{formatRupiah(fin?.perubahanEkuitas?.cadanganDanLabaDitahan || 0)}</td>
                  <td className="py-2.5 px-4 text-right">-</td>
                  <td className="py-2.5 px-4 text-right">{formatRupiah(fin?.perubahanEkuitas?.cadanganDanLabaDitahan || 0)}</td>
                </tr>
                <tr className="bg-emerald-50/40">
                  <td className="py-2.5 px-4 pl-8 text-emerald-900 font-semibold">Laba Bersih Usaha Periode Berjalan</td>
                  <td className="py-2.5 px-4 text-right">-</td>
                  <td className="py-2.5 px-4 text-right text-emerald-800 font-bold">{formatRupiah(fin?.labaBersih || 0)}</td>
                  <td className="py-2.5 px-4 text-right text-emerald-800 font-bold">{formatRupiah(fin?.labaBersih || 0)}</td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-100 font-black border-t-2 border-slate-900 text-slate-950 text-xs">
                <tr>
                  <td className="py-3 px-4">SALDO EKUITAS AKHIR PERIODE:</td>
                  <td className="py-3 px-4 text-right">{formatRupiah(fin?.perubahanEkuitas?.saldoAkhirModal || 0)}</td>
                  <td className="py-3 px-4 text-right text-emerald-900">{formatRupiah(fin?.perubahanEkuitas?.saldoAkhirLaba || 0)}</td>
                  <td className="py-3 px-4 text-right text-emerald-950 font-black text-sm">
                    {formatRupiah(fin?.perubahanEkuitas?.saldoAkhirEkuitas || 0)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Usulan alokasi laba — memo, belum dibukukan sebagai jurnal */}
          {fin?.perubahanEkuitas?.alokasiUsulan && (
            <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-relaxed">
              <strong>Usulan alokasi laba periode berjalan</strong> (sesuai AD/ART & Musdes, belum dibukukan sebagai jurnal sehingga tidak mengurangi saldo ekuitas di atas):
              PADes {fin.perubahanEkuitas.alokasiUsulan.padesPercent}% = {formatRupiah(fin.perubahanEkuitas.alokasiUsulan.pades)};
              Cadangan Modal {fin.perubahanEkuitas.alokasiUsulan.cadanganModalPercent}% = {formatRupiah(fin.perubahanEkuitas.alokasiUsulan.cadanganModal)};
              Jasa Pengurus {fin.perubahanEkuitas.alokasiUsulan.jasaProduksiPercent}% = {formatRupiah(fin.perubahanEkuitas.alokasiUsulan.jasaProduksi)};
              Dana Pendidikan {fin.perubahanEkuitas.alokasiUsulan.danaPendidikanPercent}% = {formatRupiah(fin.perubahanEkuitas.alokasiUsulan.danaPendidikan)};
              Dana Sosial {fin.perubahanEkuitas.alokasiUsulan.danaSosialPercent}% = {formatRupiah(fin.perubahanEkuitas.alokasiUsulan.danaSosial)}.
            </div>
          )}
        </section>

        {/* 10. LAPORAN ARUS KAS */}
        <section id="sec-10" className="space-y-3 pt-2">
          <div className="flex items-center gap-2 border-b-2 border-slate-900 pb-1.5">
            <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
              BAB X
            </span>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
              10. Laporan Arus Kas (Metode Langsung)
            </h3>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 print:border-black">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Aktivitas Arus Kas</th>
                  <th className="py-2.5 px-4 text-right w-44">Arus Masuk (Rp)</th>
                  <th className="py-2.5 px-4 text-right w-44">Arus Keluar (Rp)</th>
                  <th className="py-2.5 px-4 text-right w-44">Arus Kas Bersih (Rp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {/* v1.4: arus kas metode langsung dari jurnal — investasi &
                    pendanaan bukan lagi Rp 0, saldo awal bukan lagi fallback. */}
                <tr>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">A. Arus Kas dari Aktivitas Operasi</td>
                  <td className="py-2.5 px-4 text-right text-emerald-800">{formatRupiah((fin?.arusKas?.operasi?.penerimaanPasar || 0) + (fin?.arusKas?.operasi?.penerimaanPangan || 0) + (fin?.arusKas?.operasi?.penerimaanLain || 0))}</td>
                  <td className="py-2.5 px-4 text-right text-rose-800">{formatRupiah(fin?.arusKas?.operasi?.pengeluaranOperasional || 0)}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-emerald-900">{formatRupiah(fin?.arusKas?.operasi?.netKasOperasi || 0)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">B. Arus Kas dari Aktivitas Investasi</td>
                  <td className="py-2.5 px-4 text-right text-emerald-800">{formatRupiah(fin?.arusKas?.investasi?.penjualanAset || 0)}</td>
                  <td className="py-2.5 px-4 text-right text-rose-800">{formatRupiah(fin?.arusKas?.investasi?.pengadaanAset || 0)}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-slate-900">{formatRupiah(fin?.arusKas?.investasi?.netKasInvestasi || 0)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">C. Arus Kas dari Aktivitas Pendanaan</td>
                  <td className="py-2.5 px-4 text-right text-emerald-800">{formatRupiah(fin?.arusKas?.pendanaan?.penyertaanModalDesa || 0)}</td>
                  <td className="py-2.5 px-4 text-right text-rose-800">{formatRupiah(fin?.arusKas?.pendanaan?.pembayaranBagiHasil || 0)}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-slate-900">{formatRupiah(fin?.arusKas?.pendanaan?.netKasPendanaan || 0)}</td>
                </tr>
                <tr className="bg-slate-50 font-bold text-slate-900">
                  <td colSpan={3} className="py-2 px-4">Kenaikan / (Penurunan) Bersih Kas & Bank Periode Berjalan</td>
                  <td className="py-2 px-4 text-right text-emerald-900">{formatRupiah(fin?.arusKas?.kenaikanKas || 0)}</td>
                </tr>
                <tr>
                  <td colSpan={3} className="py-2 px-4 text-slate-600">Saldo Awal Kas dan Setara Kas per 1 Januari {year}</td>
                  <td className="py-2 px-4 text-right text-slate-700">{formatRupiah(fin?.arusKas?.saldoAwalKas || 0)}</td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-900 text-white font-black text-xs">
                <tr>
                  <td colSpan={3} className="py-3 px-4 uppercase">SALDO AKHIR KAS DAN BANK DI REKENING:</td>
                  <td className="py-3 px-4 text-right text-emerald-400 font-black text-sm">
                    {formatRupiah(fin?.arusKas?.saldoAkhirKas || 0)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* 11. CATATAN ATAS LAPORAN KEUANGAN (CALK) */}
        <section id="sec-11" className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                BAB XI
              </span>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
                11. Catatan atas Laporan Keuangan (CALK) Terintegrasi
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
              Sesuai Pedoman Akuntansi BUMDesa Kemendesa PDTT
            </span>
          </div>

          <p className="text-xs text-slate-700">
            Catatan atas Laporan Keuangan (CALK) merupakan bagian yang tidak terpisahkan dari laporan keuangan pokok 
            untuk memberikan penjelasan kualitatif dan kuantitatif secara memadai atas angka-angka yang disajikan:
          </p>

          {/* CALK Notes List */}
          <div className="space-y-4">
            {calkNotes.map((note: any, idx: number) => (
              <div key={note.id || idx} className="p-4 bg-slate-50/70 rounded-2xl border border-slate-200 print:border-black space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs bg-slate-200 text-slate-800 px-2 py-0.5 rounded">
                      {note.note_code}
                    </span>
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900">
                      {note.title}
                    </h4>
                  </div>
                  {['admin', 'direktur', 'bendahara'].includes(user?.role || '') && (
                    <button
                      type="button"
                      onClick={() => handleOpenCalkEdit(note)}
                      className="no-print inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                    >
                      <Pencil className="w-3 h-3" /> Edit Catatan
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-800 leading-relaxed text-justify">
                  {note.narrative}
                </p>

                {/* Values Table if any */}
                {note.values && note.values.length > 0 && (
                  <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200 bg-white">
                    <table className="w-full text-[11px] text-left">
                      <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                        <tr>
                          <th className="py-1.5 px-3">Rincian Pos Rekening</th>
                          <th className="py-1.5 px-3 text-right w-36">Periode Ini (Rp)</th>
                          <th className="py-1.5 px-3 text-right w-36">Periode Lalu (Rp)</th>
                          <th className="py-1.5 px-3">Keterangan Verifikasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {note.values.map((v: any) => (
                          <tr key={v.id}>
                            <td className="py-1.5 px-3 font-semibold text-slate-800">{v.label}</td>
                            <td className="py-1.5 px-3 text-right font-mono font-bold text-slate-900">
                              {formatRupiah(v.current_period_val)}
                            </td>
                            <td className="py-1.5 px-3 text-right font-mono text-slate-500">
                              {formatRupiah(v.prev_period_val)}
                            </td>
                            <td className="py-1.5 px-3 text-slate-600 text-[10px]">{v.notes || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 12. RENCANA KERJA TAHUN DEPAN */}
        <section id="sec-12" className="space-y-3 pt-2">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                BAB XII
              </span>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
                12. Rencana Strategis Kerja Tahun Depan
              </h3>
              {babHasOverride('bab12') && (
                <span className="no-print text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">Data diubah manual</span>
              )}
            </div>
            <div className="no-print flex items-center gap-3">
              {canEditLpj && editingBab !== 'bab12' && (
                <button
                  type="button"
                  onClick={() => openBabEditor('bab12')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                >
                  <Pencil className="w-3 h-3" /> Ubah Data
                </button>
              )}
              {['admin', 'direktur', 'bendahara'].includes(user?.role || '') && (
                <button
                  type="button"
                  onClick={() => handleOpenEditSection('rencana_kerja')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                >
                  <Pencil className="w-3 h-3" /> Sunting
                </button>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-800 leading-relaxed text-justify">
            {sections?.rencana_kerja?.content ||
              "Menyongsong tahun buku berikutnya, BUMDesa menetapkan sasaran strategis: (1) Penerapan sistem pembayaran retribusi harian 100% digital nontunai berbasis QRIS; (2) Revitalisasi infrastruktur los basah pasar desa dan penambahan fasilitas cold storage komoditas ikan; (3) Hilirisasi produk olahan pangan desa (kemasan beras organik bermerek BUMDes dan olahan lele beku); (4) Peningkatan target laba bersih konsolidasi sebesar 20% dan kenaikan alokasi setoran PADes ke Kas Desa."}
          </p>

          {editingBab === 'bab12' ? (
            <div className="no-print p-4 bg-amber-50/60 border border-amber-300 rounded-2xl space-y-4">
              <p className="text-[11px] text-amber-800 leading-relaxed">
                <InfoButton helpKey="form-lpj-override" /> Judul dan isi ketiga kartu rencana di bawah ini bisa diubah <strong>hanya untuk LPJ periode ini</strong>.
                Kosongkan isian untuk kembali ke teks bawaan sistem.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="p-3 bg-white rounded-xl border border-amber-200 space-y-2">
                    <label className="block">
                      <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                        Judul Kartu {i + 1}
                        {isOverridden(`rencana.card${i + 1}Title`) && <span className="text-[9px] bg-amber-200 text-amber-900 font-bold px-1.5 py-0.5 rounded-full">manual</span>}
                      </span>
                      <input
                        type="text"
                        value={draft[`rencana.card${i + 1}Title`] ?? ''}
                        onChange={(e) => setDraft({ ...draft, [`rencana.card${i + 1}Title`]: e.target.value })}
                        className="mt-1 w-full px-3 py-2 bg-white border border-amber-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </label>
                    <label className="block">
                      <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                        Isi Kartu {i + 1}
                        {isOverridden(`rencana.card${i + 1}Text`) && <span className="text-[9px] bg-amber-200 text-amber-900 font-bold px-1.5 py-0.5 rounded-full">manual</span>}
                      </span>
                      <textarea
                        rows={4}
                        value={draft[`rencana.card${i + 1}Text`] ?? ''}
                        onChange={(e) => setDraft({ ...draft, [`rencana.card${i + 1}Text`]: e.target.value })}
                        className="mt-1 w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </label>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => saveBab('bab12')}
                  disabled={savingBab}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" /> {savingBab ? 'Menyimpan...' : 'Simpan'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBab(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                >
                  <X className="w-3.5 h-3.5" /> Batal
                </button>
                <button
                  type="button"
                  onClick={() => resetBab('bab12')}
                  disabled={savingBab}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-amber-300 text-amber-800 rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  Kembalikan ke data sistem
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
              {(data?.rencana?.cards || [
                { title: 'Target Pasar Digital', text: `Implementasi penuh tiket retribusi QRIS dan portal perpanjangan sewa online bagi ${op?.market?.totalUnits || 0} pedagang pasar.` },
                { title: 'Ekspansi Bioflok & Padi', text: 'Penambahan 4 kolam bioflok nila merah dan sertifikasi organik beras sawah kas desa seluas 5 hektar.' },
                { title: 'Target Finansial & PADes', text: 'Pertumbuhan target omzet minimum 20% dan target setoran PADes ke RKUD sebesar Rp 30.000.000,00.' }
              ]).map((card: any, i: number) => {
                const styles = [
                  { box: 'bg-blue-50/60 border-blue-200', title: 'text-blue-900', text: 'text-blue-800' },
                  { box: 'bg-emerald-50/60 border-emerald-200', title: 'text-emerald-900', text: 'text-emerald-800' },
                  { box: 'bg-amber-50/60 border-amber-200', title: 'text-amber-900', text: 'text-amber-800' }
                ][i % 3];
                return (
                  <div key={i} className={`p-3 border rounded-xl ${styles.box}`}>
                    <strong className={`block mb-1 ${styles.title}`}>{card.title}</strong>
                    <p className={`${styles.text} text-[11px] leading-relaxed`}>{card.text}</p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 13. RESIKO USAHA DAN LANGKAH PENGENDALIAN */}
        <section id="sec-13" className="space-y-3 pt-2">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                BAB XIII
              </span>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-950 uppercase">
                13. Resiko Usaha dan Langkah Pengendalian (Mitigasi)
              </h3>
              {babHasOverride('bab13') && (
                <span className="no-print text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">Data diubah manual</span>
              )}
            </div>
            <div className="no-print flex items-center gap-3">
              {canEditLpj && editingBab !== 'bab13' && (
                <button
                  type="button"
                  onClick={() => openBabEditor('bab13')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                >
                  <Pencil className="w-3 h-3" /> Ubah Data
                </button>
              )}
              {['admin', 'direktur', 'bendahara'].includes(user?.role || '') && (
                <button
                  type="button"
                  onClick={() => handleOpenEditSection('resiko_pengendalian')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                >
                  <Pencil className="w-3 h-3" /> Sunting
                </button>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-800 leading-relaxed text-justify">
            {sections?.resiko_pengendalian?.content ||
              "Manajemen mengidentifikasi dan memitigasi 4 risiko pokok: (1) Risiko Operasional: Kerentanan penyakit ternak dan fluktuasi cuaca; (2) Risiko Pasar: Fluktuasi harga komoditas panen; (3) Risiko Kredit / Tunggakan Sewa Pedagang; (4) Risiko Tata Kelola dan Fraud."}
          </p>

          {editingBab === 'bab13' ? (
            <div className="no-print p-4 bg-amber-50/60 border border-amber-300 rounded-2xl space-y-3">
              <p className="text-[11px] text-amber-800 leading-relaxed">
                <InfoButton helpKey="form-lpj-override" /> Setiap sel tabel risiko bisa diubah <strong>hanya untuk LPJ periode ini</strong>.
                Baris bisa ditambah atau dihapus (maksimal 10 baris).
              </p>
              <div className="overflow-x-auto rounded-xl border border-amber-200 bg-white">
                <table className="w-full text-xs text-left">
                  <thead className="bg-amber-100/70 text-slate-900 font-bold border-b border-amber-200">
                    <tr>
                      <th className="py-2 px-3 w-10 text-center">No</th>
                      <th className="py-2 px-3 w-48">Kategori Risiko</th>
                      <th className="py-2 px-3">Potensi Dampak</th>
                      <th className="py-2 px-3">Langkah Pengendalian & Mitigasi BUMDesa</th>
                      <th className="py-2 px-3 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100">
                    {(draft['risiko.rows'] || []).map((row: any, i: number) => (
                      <tr key={i}>
                        <td className="py-2 px-3 text-center font-bold">{i + 1}</td>
                        {(['kategori', 'dampak', 'mitigasi'] as const).map((field) => (
                          <td key={field} className="py-2 px-3">
                            <textarea
                              rows={2}
                              value={row[field] || ''}
                              onChange={(e) => {
                                const rows = [...(draft['risiko.rows'] || [])];
                                rows[i] = { ...rows[i], [field]: e.target.value };
                                setDraft({ ...draft, ['risiko.rows']: rows });
                              }}
                              className="w-full px-2 py-1.5 bg-white border border-amber-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                            />
                          </td>
                        ))}
                        <td className="py-2 px-3 text-center">
                          <button
                            type="button"
                            title="Hapus baris"
                            onClick={() => {
                              const rows = [...(draft['risiko.rows'] || [])];
                              rows.splice(i, 1);
                              setDraft({ ...draft, ['risiko.rows']: rows });
                            }}
                            className="text-rose-600 hover:text-rose-800 font-bold text-sm"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={(draft['risiko.rows'] || []).length >= 10}
                  onClick={() => setDraft({ ...draft, ['risiko.rows']: [...(draft['risiko.rows'] || []), { kategori: '', dampak: '', mitigasi: '' }] })}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-amber-300 text-amber-800 rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  + Tambah Baris
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => saveBab('bab13')}
                  disabled={savingBab}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" /> {savingBab ? 'Menyimpan...' : 'Simpan'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBab(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                >
                  <X className="w-3.5 h-3.5" /> Batal
                </button>
                <button
                  type="button"
                  onClick={() => resetBab('bab13')}
                  disabled={savingBab}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-amber-300 text-amber-800 rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  Kembalikan ke data sistem
                </button>
              </div>
            </div>
          ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 print:border-black">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 w-12 text-center">No</th>
                  <th className="py-2.5 px-4 w-48">Kategori Risiko</th>
                  <th className="py-2.5 px-4">Potensi Dampak</th>
                  <th className="py-2.5 px-4">Langkah Pengendalian & Mitigasi BUMDesa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {(data?.risiko?.rows || [
                  { kategori: 'Risiko Operasional (Ternak & Tanaman)', dampak: 'Penyakit ternak kambing dan hama cuaca padi', mitigasi: 'Vaksinasi berkala bersama dokter hewan dinas, penerapan SOP sanitasi kandang, dan asuransi pertanian.' },
                  { kategori: 'Risiko Pasar & Fluktuasi Harga', dampak: 'Penurunan harga jual lele dan gabah panen raya', mitigasi: `Perjanjian kemitraan serap beli langsung (offtaker) dengan pedagang kuliner Pasar Desa ${org?.village_name || ''}.` },
                  { kategori: 'Risiko Kredit / Tunggakan Pedagang', dampak: 'Keterlambatan pembayaran sewa tempat usaha', mitigasi: 'Pemberlakuan kartu kontrol penagihan harian bertahap lunak dan pembatasan perpanjangan sewa otomatis.' },
                  { kategori: 'Risiko Tata Kelola & Kepatuhan', dampak: 'Kelalaian pencatatan kas & selisih fisik kas', mitigasi: 'Rekonsiliasi harian kas register, penutupan buku jurnal double-entry, serta audit berkala BPD/Pengawas.' }
                ]).map((row: any, i: number) => (
                  <tr key={i}>
                    <td className="py-2.5 px-4 text-center font-bold">{i + 1}</td>
                    <td className="py-2.5 px-4 font-bold text-slate-900">{row.kategori}</td>
                    <td className="py-2.5 px-4 text-slate-600">{row.dampak}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-800">{row.mitigasi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </section>

        {/* 14. LEMBAR BERITA ACARA PENGESAHAN DOKUMEN RESMI (4 PILAR BUMDESA) */}
        <div className="pt-6 border-t-2 border-slate-950 print:border-black space-y-4 print-avoid-break">
          <div className="text-right text-xs text-slate-800">
            Ditetapkan di: <strong>{org?.village_name || '—'}</strong><br />
            Pada tanggal: <strong>{period?.signDateText}</strong>
          </div>

          <div className="text-center font-bold text-xs uppercase text-slate-900 tracking-wider">
            BERITA ACARA PENGESAHAN LAPORAN PERTANGGUNGJAWABAN (LPJ) & CALK BUMDesa
          </div>

          {/* Grid 4 Tanda Tangan Resmi */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center text-xs">
            {/* 1. Direktur */}
            <div className="flex flex-col justify-between h-44 p-2 bg-slate-50/50 rounded-xl border border-slate-200 print:border-none print:bg-transparent">
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-semibold">Pelaksana Operasional,</p>
                <p className="font-black text-slate-900 text-[11px] uppercase mt-0.5">Direktur BUMDesa</p>
              </div>

              {/* Stempel Cap Digital */}
              

              <div>
                <p className="font-black text-slate-950 underline text-[11px]">
                  {officials?.director?.name || data?.organization?.director_name || data?.organization?.leader_name || '—'}
                </p>
                <p className="text-[9px] text-slate-500 font-mono">{officials?.director?.sk || data?.organization?.director_sk || '—'}</p>
              </div>
            </div>

            {/* 2. Bendahara */}
            <div className="flex flex-col justify-between h-44 p-2 bg-slate-50/50 rounded-xl border border-slate-200 print:border-none print:bg-transparent">
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-semibold">Penyusun Pembukuan,</p>
                <p className="font-black text-slate-900 text-[11px] uppercase mt-0.5">{officials?.treasurer?.title || data?.organization?.treasurer_title || 'Bendahara / Akuntan'}</p>
              </div>

              

              <div>
                <p className="font-black text-slate-950 underline text-[11px]">
                  {officials?.treasurer?.name || data?.organization?.treasurer_name || '—'}
                </p>
                <p className="text-[9px] text-slate-500 font-mono">{officials?.treasurer?.reg || data?.organization?.treasurer_reg_no || '—'}</p>
              </div>
            </div>

            {/* 3. Pengawas */}
            <div className="flex flex-col justify-between h-44 p-2 bg-slate-50/50 rounded-xl border border-slate-200 print:border-none print:bg-transparent">
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-semibold">Mengetahui & Memeriksa,</p>
                <p className="font-black text-slate-900 text-[11px] uppercase mt-0.5">{officials?.supervisor?.title || data?.organization?.supervisor_title || 'Pengawas'}</p>
              </div>

              

              <div>
                <p className="font-black text-slate-950 underline text-[11px]">
                  {officials?.supervisor?.name || data?.organization?.supervisor_name || '—'}
                </p>
                </div>
            </div>

            {/* 4. Penasihat / Kepala Desa */}
            <div className="flex flex-col justify-between h-44 p-2 bg-slate-50/50 rounded-xl border border-slate-200 print:border-none print:bg-transparent">
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-semibold">Mengesahkan Musdes,</p>
                <p className="font-black text-slate-900 text-[11px] uppercase mt-0.5">{officials?.advisor?.title || data?.organization?.advisor_title || 'Penasihat / Kepala Desa'}</p>
              </div>

              

              <div>
                <p className="font-black text-slate-950 underline text-[11px]">
                  {officials?.advisor?.name || data?.organization?.advisor_name || '—'}
                </p>
                
              </div>
            </div>
          </div>

          {data?.documentHash && (
            <p className="text-center text-[9px] font-mono text-slate-400 print:text-slate-600 pt-1">
              Integritas Dokumen Digital: SAH-{data.documentHash.toUpperCase()}
            </p>
          )}
        </div>
      </div>

      {/* MODAL EDIT KONTEN LPJ */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200 text-xs flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-amber-50/70">
              <div className="flex items-center gap-2.5 text-amber-900">
                <div className="p-2 rounded-xl bg-amber-600 text-white shadow-xs">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                    Menu Edit Konten Narasi LPJ
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Sesuaikan narasi naskah dinas resmi sebelum dicetak atau disahkan dalam Musdes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-nav Tabs in Modal */}
            <div className="p-2 bg-slate-100/80 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto text-[11px] font-semibold text-slate-600">
              {[
                { key: 'pendahuluan', label: '1. Pendahuluan' },
                { key: 'profil_singkat', label: '2. Profil Singkat' },
                { key: 'laporan_management', label: '4. Laporan Manajemen' },
                { key: 'analisa_kinerja', label: '5. Analisa Kinerja' },
                { key: 'rencana_kerja', label: '12. Rencana Kerja' },
                { key: 'resiko_pengendalian', label: '13. Risiko & Mitigasi' }
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveEditTab(tab.key)}
                  className={`px-3 py-1.5 rounded-xl transition-all shrink-0 ${
                    activeEditTab === tab.key
                      ? 'bg-amber-600 text-white font-bold shadow-xs'
                      : 'bg-white hover:bg-slate-200/80 text-slate-700 border border-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveSection} className="p-6 space-y-4 flex-1 overflow-y-auto">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Judul Bab / Bagian
                </label>
                <input
                  type="text"
                  required
                  value={editFormData[activeEditTab]?.title || ''}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      [activeEditTab]: {
                        ...editFormData[activeEditTab],
                        title: e.target.value
                      }
                    })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Uraian Lengkap Narasi Dokumen LPJ
                </label>
                <textarea
                  rows={8}
                  required
                  value={editFormData[activeEditTab]?.content || ''}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      [activeEditTab]: {
                        ...editFormData[activeEditTab],
                        content: e.target.value
                      }
                    })
                  }
                  placeholder="Tuliskan uraian naskah resmi di sini..."
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 leading-relaxed focus:bg-white focus:ring-2 focus:ring-amber-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Teks ini akan langsung tercetak pada dokumen naskah dinas resmi dan tersimpan permanen di database.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold transition-colors shadow-sm disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT CALK NOTE */}
      {editingCalkNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 text-xs">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-blue-50/70">
              <div className="flex items-center gap-2 text-blue-900">
                <div className="p-1.5 rounded-lg bg-blue-600 text-white shadow-xs">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">
                    Edit Catatan Pengungkapan CALK
                  </h4>
                  <p className="text-[11px] text-slate-500">{editingCalkNote.note_code}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingCalkNote(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCalkNote} className="p-5 space-y-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Judul Catatan CALK
                </label>
                <input
                  type="text"
                  required
                  value={calkTitle}
                  onChange={(e) => setCalkTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Uraian Narasi Pengungkapan Akuntansi
                </label>
                <textarea
                  rows={6}
                  required
                  value={calkNarrative}
                  onChange={(e) => setCalkNarrative(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 leading-relaxed"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCalkNote(null)}
                  className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingCalk}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors disabled:opacity-50 shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  {isSavingCalk ? 'Menyimpan...' : 'Simpan Catatan CALK'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
