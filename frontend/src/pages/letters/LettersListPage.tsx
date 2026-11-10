import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import { LegalDocument, LetterTemplate, Merchant, MarketUnit, Organization } from '../../types';
import { formatRupiah, formatTanggal } from '../../utils/formatters';
import { 
  FileText, 
  Plus, 
  Search, 
  Filter, 
  Printer, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Building2, 
  Store, 
  Users, 
  Scale, 
  Handshake, 
  ShieldCheck, 
  X,
  FileCheck,
  Download,
  Eye,
  Building
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

// Default aesthetic SVG presets for official Kop Surat
const DEFAULT_LOGO_BUMDES = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="%23059669" stroke="%23fbbf24" stroke-width="4"/><circle cx="50" cy="50" r="38" fill="%23047857"/><path d="M50 20 L58 36 L76 38 L62 50 L66 68 L50 58 L34 68 L38 50 L24 38 L42 36 Z" fill="%23fbbf24"/><text x="50" y="82" font-size="9" font-family="Arial, sans-serif" font-weight="bold" fill="%23ffffff" text-anchor="middle">BUMDesa</text></svg>`;

const DEFAULT_LOGO_DESA = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><polygon points="50,6 88,24 88,68 50,94 12,68 12,24" fill="%231e3a8a" stroke="%23fbbf24" stroke-width="3"/><polygon points="50,14 80,28 80,64 50,86 20,64 20,28" fill="%23b91c1c"/><circle cx="50" cy="46" r="20" fill="%23fbbf24"/><path d="M50 30 L54 40 L65 42 L56 50 L59 60 L50 54 L41 60 L44 50 L35 42 L46 40 Z" fill="%23ffffff"/><text x="50" y="78" font-size="8" font-family="Arial, sans-serif" font-weight="bold" fill="%23ffffff" text-anchor="middle">PEMDES</text></svg>`;

export function LettersListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('type') || 'semua';

  const [documents, setDocuments] = useState<LegalDocument[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [templates, setTemplates] = useState<LetterTemplate[]>([]);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [marketUnits, setMarketUnits] = useState<MarketUnit[]>([]);
  const [org, setOrg] = useState<Organization | null>(null);
  
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [statusFilter, setStatusFilter] = useState('semua');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const {
    currentPage,
    setCurrentPage,
    paginatedItems: paginatedDocuments,
    totalItems,
    pageSize
  } = usePagination(documents, 50);

  // Modals
  const [viewDoc, setViewDoc] = useState<LegalDocument | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create form state
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [docType, setDocType] = useState('perjanjian_sewa');
  const [title, setTitle] = useState('');
  const [docNumber, setDocNumber] = useState('');
  const [secondPartyName, setSecondPartyName] = useState('');
  const [secondPartyNik, setSecondPartyNik] = useState('');
  const [secondPartyPhone, setSecondPartyPhone] = useState('');
  const [secondPartyAddress, setSecondPartyAddress] = useState('');
  const [relatedUnitCode, setRelatedUnitCode] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [expiryDate, setExpiryDate] = useState('');
  const [financialValue, setFinancialValue] = useState<number>(0);
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { success, error } = useToast();
  const { user } = useAuth();

  const loadData = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      if (categoryFilter && categoryFilter !== 'semua') queryParams.append('category', categoryFilter);
      if (statusFilter && statusFilter !== 'semua') queryParams.append('status', statusFilter);
      if (search) queryParams.append('search', search);
      const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';

      const [docsRes, statsRes, tplRes, merchRes, unitsRes, orgRes] = await Promise.all([
        api.get(`/letters${queryString}`),
        api.get('/letters/stats'),
        api.get('/letters/templates'),
        api.get('/market/merchants'),
        api.get('/market/units'),
        api.get('/organization').catch(() => null)
      ]);

      setDocuments(docsRes.documents || []);
      setStats(statsRes);
      setTemplates(tplRes.templates || []);
      setMerchants(merchRes.merchants || []);
      setMarketUnits(unitsRes.units || []);
      if (orgRes?.organization) {
        setOrg(orgRes.organization);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [categoryFilter, statusFilter, search]);

  // Handle template selection to pre-fill content
  const handleSelectTemplate = (tplCode: string) => {
    setSelectedTemplate(tplCode);
    const tpl = templates.find(t => t.template_code === tplCode);
    if (!tpl) return;

    setDocType(tpl.category);
    setTitle(tpl.title);

    const now = new Date();
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const dayName = days[now.getDay()];
    const dateNum = String(now.getDate()).padStart(2, '0');
    const monthName = months[now.getMonth()];
    const yearNum = String(now.getFullYear());

    let bumdesName = org?.name ? `BUMDesa "${org.name}"` : 'BUMDesa "Cipta Karya Mandiri"';
    let desaName = org?.village_name || 'Desa Sukamaju';
    let kecName = org?.district_name || 'Kecamatan Karangmulya';
    let kabName = org?.regency_name || 'Kabupaten Banyumas';
    let direkturName = org?.director_name || org?.leader_name || "H. Rahmat Hidayat";
    let jabatanDirektur = org?.director_title || `Direktur ${bumdesName}`;
    let nikDirektur = org?.director_nik || '3302151208850001';
    let alamatBumdes = org?.address || 'Kompleks Balai Desa Sukamaju';
    const namaPasar = 'Pasar Jawar';

    // If template is PKS Ternak Kambing Blederan / Aufa Farm, preset appropriate defaults
    if (tplCode === 'TPL-PKS-TERNAK-KAMBING') {
      bumdesName = 'BUMDesa Cipta Karya Mandiri';
      desaName = 'Desa Blederan';
      if (!docNumber) setDocNumber('001/PKS/BUMDes-CKM/IX/2026');
      if (!secondPartyName) setSecondPartyName('Aufa Farm');
      if (!secondPartyAddress) setSecondPartyAddress('Desa Blederan');
      if (!financialValue || financialValue === 0) setFinancialValue(195000000);
    }

    let replaced = tpl.body_template
      .replace(/{hari_surat}/g, dayName)
      .replace(/{tanggal_surat}/g, dateNum)
      .replace(/{bulan_surat}/g, monthName)
      .replace(/{tahun_surat}/g, yearNum)
      .replace(/{hari_tanggal}/g, `${dayName}, ${dateNum} ${monthName} ${yearNum}`)
      .replace(/{nama_pasar_kapital}/g, namaPasar.toUpperCase())
      .replace(/{nama_pasar}/g, namaPasar)
      .replace(/{desa}/g, desaName)
      .replace(/{desa_kapital}/g, desaName.toUpperCase())
      .replace(/{kecamatan}/g, kecName)
      .replace(/{kabupaten}/g, kabName)
      .replace(/{nama_bumdes}/g, bumdesName)
      .replace(/{nama_bumdes_kapital}/g, bumdesName.toUpperCase())
      .replace(/{nama_mitra}/g, secondPartyName || 'Aufa Farm')
      .replace(/{nama_mitra_kapital}/g, (secondPartyName || 'Aufa Farm').toUpperCase())
      .replace(/{nama_pihak_pertama}/g, direkturName)
      .replace(/{jabatan_pihak_pertama}/g, jabatanDirektur)
      .replace(/{nik_pihak_pertama}/g, nikDirektur)
      .replace(/{alamat_pihak_pertama}/g, alamatBumdes)
      .replace(/{nomor_surat}/g, docNumber || (tplCode === 'TPL-PKS-TERNAK-KAMBING' ? '001/PKS/BUMDes-CKM/IX/2026' : '006/SP-SR/CKM/08/2026'))
      .replace(/{nama_pihak_kedua}/g, secondPartyName || (tplCode === 'TPL-PKS-TERNAK-KAMBING' ? 'Aufa Farm / Pengelola' : 'Penyewa Ruko'))
      .replace(/{jabatan_pihak_kedua}/g, 'Pimpinan Aufa Farm / Pengelola Peternakan')
      .replace(/{nik_pihak_kedua}/g, secondPartyNik || '330215xxxxxxxxxx')
      .replace(/{ttl_pihak_kedua}/g, 'Banyumas, 15 Juli 1988')
      .replace(/{alamat_pihak_kedua}/g, secondPartyAddress || `RT 02/RW 03 ${desaName}`)
      .replace(/{telepon_pihak_kedua}/g, secondPartyPhone || '0812xxxxxxxx')
      .replace(/{jenis_usaha}/g, 'Toko Pakaian & Kelontong')
      .replace(/{kode_unit}/g, relatedUnitCode || 'R-01 / Blok A')
      .replace(/{luas_m2}/g, '4 x 6 (24)')
      .replace(/{durasi_sewa}/g, '1 (satu) tahun')
      .replace(/{durasi_bulan}/g, '6 (enam)')
      .replace(/{nilai_investasi_total}/g, '195.000.000')
      .replace(/{jumlah_kambing}/g, '110')
      .replace(/{investasi_per_ekor}/g, '1.772.000')
      .replace(/{total_investasi_ternak}/g, '194.920.000')
      .replace(/{sisa_dana_administrasi}/g, '80.000')
      .replace(/{biaya_bibit}/g, '1.000.000')
      .replace(/{biaya_pakan_per_bulan}/g, '90.000')
      .replace(/{biaya_pakan_total}/g, '540.000')
      .replace(/{biaya_perawatan}/g, '180.000')
      .replace(/{biaya_obat_vitamin}/g, '52.000')
      .replace(/{target_untung_per_ekor}/g, '550.000')
      .replace(/{proyeksi_keuntungan}/g, '60.500.000')
      .replace(/{proyeksi_penjualan}/g, '255.420.000')
      .replace(/{bagian_bumdes}/g, '30.250.000')
      .replace(/{bagian_mitra}/g, '30.250.000')
      .replace(/{tanggal_mulai}/g, `${dateNum} ${monthName} ${yearNum}`)
      .replace(/{tanggal_selesai}/g, `${dateNum} ${monthName} ${Number(yearNum) + 1}`)
      .replace(/{nilai_sewa}/g, financialValue > 0 ? financialValue.toLocaleString('id-ID') : '12.000.000')
      .replace(/{terbilang_sewa}/g, 'Dua Belas Juta Rupiah')
      .replace(/{jatuh_tempo_bayar}/g, `10 ${monthName} ${yearNum}`);

    setContent(replaced);
  };

  // Handle merchant select helper
  const handleSelectMerchant = (merchantId: string) => {
    const m = merchants.find(item => item.id === merchantId);
    if (!m) return;
    setSecondPartyName(m.full_name);
    setSecondPartyNik(m.nik || '');
    setSecondPartyPhone(m.phone || '');
    setSecondPartyAddress(m.address || '');

    setContent(prev => 
      prev
        .replace(/{nama_pihak_kedua}/g, m.full_name)
        .replace(/{nik_pihak_kedua}/g, m.nik || '330215xxxxxxxxxx')
        .replace(/{telepon_pihak_kedua}/g, m.phone || '')
        .replace(/{alamat_pihak_kedua}/g, m.address || '')
    );
  };

  // Handle unit select helper
  const handleSelectUnit = (unitCode: string) => {
    setRelatedUnitCode(unitCode);
    const u = marketUnits.find(item => item.unit_code === unitCode);
    if (u) {
      const rate = u.annual_rate || u.monthly_rate || 0;
      if (rate && (!financialValue || financialValue === 0)) {
        setFinancialValue(rate);
      }
      setContent(prev => 
        prev
          .replace(/{kode_unit}/g, unitCode)
          .replace(/{luas_m2}/g, u.area_m2 ? String(u.area_m2) : '24')
          .replace(/{jenis_unit}/g, u.unit_type.toUpperCase())
      );
    }
  };

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docType || !title || !secondPartyName || !effectiveDate || !content) {
      error('Lengkapi semua kolom wajib bertanda bintang (*)');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post('/letters', {
        document_type: docType,
        title,
        document_number: docNumber || undefined,
        second_party_name: secondPartyName,
        second_party_id_number: secondPartyNik,
        second_party_phone: secondPartyPhone,
        second_party_address: secondPartyAddress,
        related_unit_code: relatedUnitCode,
        effective_date: effectiveDate,
        expiry_date: expiryDate || null,
        financial_value: financialValue,
        content,
        status: 'diterbitkan'
      });

      success(`Dokumen ${res.document_number} berhasil diterbitkan!`);
      setShowCreateModal(false);
      // Reset form
      setTitle('');
      setDocNumber('');
      setSecondPartyName('');
      setContent('');
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal menerbitkan surat');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignDocument = async (id: string, docNumber: string) => {
    try {
      const res = await api.post(`/letters/${id}/sign`, { party: 'both' });
      success(`Dokumen ${docNumber} berhasil disahkan & ditandatangani!`);
      if (viewDoc && viewDoc.id === id) {
        setViewDoc({
          ...viewDoc,
          status: 'ditandatangani',
          signed_first_party: 1,
          signed_second_party: 1
        });
      }
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal menandatangani dokumen');
    }
  };

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'perjanjian_sewa':
        return <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1.5"><Store className="w-3.5 h-3.5" /> Sewa Kios / Ruko</span>;
      case 'aturan_pedagang':
        return <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1.5"><Scale className="w-3.5 h-3.5" /> Aturan Pedagang</span>;
      case 'perjanjian_jual_beli':
        return <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5"><Handshake className="w-3.5 h-3.5" /> Jual Beli Komoditas</span>;
      case 'kemitraan':
        return <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Kemitraan Bagi Hasil</span>;
      case 'surat_peringatan':
        return <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Surat Peringatan (SP)</span>;
      case 'bast':
        return <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-cyan-50 text-cyan-700 border border-cyan-200 flex items-center gap-1.5"><FileCheck className="w-3.5 h-3.5" /> BAST Kunci & Unit</span>;
      default:
        return <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">{cat}</span>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ditandatangani':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Sah & Bermaterai</span>;
      case 'diterbitkan':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1"><Clock className="w-3 h-3" /> Diterbitkan</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-600 border border-slate-200">Draft</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-700 border border-indigo-100">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Persuratan, Perjanjian & Regulasi BUMDesa</h2>
            <p className="text-xs text-slate-500">
              Pengelolaan tertib hukum: Perjanjian Sewa Kios/Ruko, Aturan Pedagang, Jual Beli Komoditas, Kemitraan Bagi Hasil & SP.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setShowCreateModal(true);
            if (templates.length > 0 && !selectedTemplate) {
              handleSelectTemplate(templates[0].template_code);
            }
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-indigo-200 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Terbitkan Surat / Perjanjian
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500">Total Berkas</p>
          <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">{stats?.totalDocs || 0}</h3>
          <p className="text-[10px] text-indigo-600 font-medium mt-1">Arsip resmi desa</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500">Sewa Kios/Ruko</p>
          <h3 className="text-xl font-extrabold text-blue-700 mt-0.5">{stats?.countSewa || 0}</h3>
          <p className="text-[10px] text-slate-400 font-medium mt-1">Unit pasar aktif</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500">Aturan Pedagang</p>
          <h3 className="text-xl font-extrabold text-amber-700 mt-0.5">{stats?.countAturan || 0}</h3>
          <p className="text-[10px] text-slate-400 font-medium mt-1">Tata tertib pasar</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500">Jual Beli Panen</p>
          <h3 className="text-xl font-extrabold text-emerald-700 mt-0.5">{stats?.countJualBeli || 0}</h3>
          <p className="text-[10px] text-slate-400 font-medium mt-1">Pangan & ternak</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500">Kemitraan Pangan</p>
          <h3 className="text-xl font-extrabold text-purple-700 mt-0.5">{stats?.countKemitraan || 0}</h3>
          <p className="text-[10px] text-slate-400 font-medium mt-1">Bagi hasil kelompok</p>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500">Sah Bertandatangan</p>
          <h3 className="text-xl font-extrabold text-emerald-800 mt-0.5">{stats?.signedCount || 0}</h3>
          <p className="text-[10px] text-emerald-600 font-bold mt-1">Kekuatan hukum</p>
        </div>
      </div>

      {/* Filters & Tabs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap gap-2 pb-2 border-b border-slate-100">
          {[
            { id: 'semua', label: 'Semua Berkas' },
            { id: 'perjanjian_sewa', label: 'Perjanjian Sewa Kios / Ruko' },
            { id: 'aturan_pedagang', label: 'Aturan & Tata Tertib Pedagang' },
            { id: 'perjanjian_jual_beli', label: 'Perjanjian Jual Beli Komoditas' },
            { id: 'kemitraan', label: 'Kemitraan Ketahanan Pangan' },
            { id: 'surat_peringatan', label: 'Surat Peringatan (SP)' },
            { id: 'bast', label: 'BAST Tempat Usaha' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setCategoryFilter(tab.id);
                setSearchParams(tab.id === 'semua' ? {} : { type: tab.id });
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                categoryFilter === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Cari nomor surat, judul, pedagang, unit..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <span className="text-xs text-slate-500 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700"
            >
              <option value="semua">Semua Status</option>
              <option value="ditandatangani">Sah / Ditandatangani</option>
              <option value="diterbitkan">Diterbitkan (Menunggu TTD)</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
      </div>

      {/* Document Table / List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">Memuat arsip persuratan dan perjanjian...</div>
        ) : documents.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FileText className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="text-sm font-bold text-slate-700">Tidak ada dokumen yang sesuai kriteria</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Silakan pilih kategori lain atau klik tombol "Terbitkan Surat / Perjanjian" di atas untuk membuat dokumen baru.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Nomor & Jenis Dokumen</th>
                  <th className="py-3.5 px-4">Judul Perjanjian / Surat</th>
                  <th className="py-3.5 px-4">Pihak Kedua (Mitra/Pedagang)</th>
                  <th className="py-3.5 px-4">Unit / Objek</th>
                  <th className="py-3.5 px-4">Tgl Berlaku</th>
                  <th className="py-3.5 px-4">Nilai Kontrak</th>
                  <th className="py-3.5 px-4">Status Legal</th>
                  <th className="py-3.5 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedDocuments.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded text-[11px] border border-slate-200">
                          {doc.document_number}
                        </span>
                        <div>{getCategoryBadge(doc.document_type)}</div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-bold text-slate-900 line-clamp-2">{doc.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Dibuat: {formatTanggal(doc.created_at)}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{doc.second_party_name}</p>
                      {doc.second_party_phone && (
                        <p className="text-[11px] text-slate-500 font-mono">{doc.second_party_phone}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {doc.related_unit_code ? (
                        <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded font-semibold text-[11px] border border-indigo-100">
                          {doc.related_unit_code}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">-</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <div>{formatTanggal(doc.effective_date)}</div>
                      {doc.expiry_date && (
                        <div className="text-[10px] text-slate-400">s/d {formatTanggal(doc.expiry_date)}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {doc.financial_value > 0 ? formatRupiah(doc.financial_value) : <span className="text-slate-400 italic">Non-Finansial</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      {getStatusBadge(doc.status)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setViewDoc(doc)}
                          title="Lihat & Cetak Kop Surat Resmi"
                          className="p-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg text-slate-600 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {doc.status !== 'ditandatangani' && (user?.role === 'direktur' || user?.role === 'admin') && (
                          <button
                            onClick={() => handleSignDocument(doc.id, doc.document_number)}
                            title="Sahkan & Tanda Tangani"
                            className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg transition-colors"
                          >
                            <ShieldCheck className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        <Pagination
          currentPage={currentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* MODAL 1: VIEW & PRINT OFFICIAL LETTER (KOP SURAT RESMI BUMDesa) */}
      {viewDoc && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white print:fixed print:inset-0">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden print-clean">
            {/* Modal Header */}
            <div className="no-print px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="font-bold text-sm">Pratinjau Surat Resmi & Lembar Hukum</h3>
                  <p className="text-[11px] text-slate-400 font-mono">{viewDoc.document_number}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak / PDF
                </button>
                <button
                  onClick={() => setViewDoc(null)}
                  className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Body (Printable Area) */}
            <div className="p-6 sm:p-10 overflow-y-auto space-y-6 text-slate-800 bg-white print:p-0">
              {/* KOP SURAT RESMI BUMDesa (DUAL LOGO RESMI) */}
              <div className="pb-3 flex items-center justify-between gap-4">
                {/* Logo Desa / Lambang Daerah (Kiri) */}
                <div className="flex-shrink-0 w-20 h-20 flex items-center justify-center p-1 rounded-xl bg-white border border-slate-200/80 print:border-none print:p-0">
                  <img
                    src={viewDoc.orgLogoDesa || org?.logo_desa_url || DEFAULT_LOGO_DESA}
                    alt="Logo Pemerintah Desa"
                    className="w-16 h-16 sm:w-18 sm:h-18 object-contain print:w-16 print:h-16"
                  />
                </div>

                {/* Header Text (Tengah) */}
                <div className="flex-1 text-center space-y-0.5 leading-snug">
                  <h4 className="text-[11px] sm:text-xs uppercase font-extrabold tracking-widest text-slate-700">
                    PEMERINTAH KABUPATEN {viewDoc.orgRegency?.toUpperCase() || org?.regency_name?.toUpperCase() || 'BANYUMAS'}
                  </h4>
                  <h5 className="text-[10px] sm:text-[11px] uppercase font-bold tracking-wider text-slate-800">
                    KECAMATAN {viewDoc.orgDistrict?.toUpperCase() || org?.district_name?.toUpperCase() || 'KARANGMULYA'} • DESA {viewDoc.orgVillage?.toUpperCase() || org?.village_name?.toUpperCase() || 'SUKAMAJU'}
                  </h5>
                  <h2 className="text-sm sm:text-base font-black text-slate-950 uppercase tracking-wide pt-0.5">
                    BADAN USAHA MILIK DESA (BUMDesa) "{viewDoc.orgName?.toUpperCase() || org?.name?.toUpperCase() || 'MAJU BERSAMA SEJAHTERA'}"
                  </h2>
                  <p className="text-[10px] sm:text-[11px] text-slate-600 font-medium">
                    Nomor Badan Hukum Kemenkumham RI: {viewDoc.orgLegalNumber || org?.legal_identity_number || 'AHU-00142.AH.02.01.TAHUN 2021'} • Sesuai PP No. 11 Tahun 2021
                  </p>
                  <p className="text-[9px] sm:text-[10px] text-slate-500">
                    Sekretariat: {viewDoc.orgAddress || org?.address || 'Jl. Raya Sukamaju No. 12, Kompleks Balai Desa Sukamaju'} • Telp: {viewDoc.orgPhone || org?.phone || '0281-789012'} • Pos-el: {viewDoc.orgEmail || org?.email || 'kontak@sukamaju.bumdes.id'}
                  </p>
                </div>

                {/* Logo BUMDesa (Kanan) */}
                <div className="flex-shrink-0 w-20 h-20 flex items-center justify-center p-1 rounded-xl bg-white border border-slate-200/80 print:border-none print:p-0">
                  <img
                    src={viewDoc.orgLogoBumdes || org?.logo_bumdes_url || DEFAULT_LOGO_BUMDES}
                    alt="Logo BUMDesa"
                    className="w-16 h-16 sm:w-18 sm:h-18 object-contain print:w-16 print:h-16"
                  />
                </div>
              </div>

              {/* GARIS PEMBATAS RESMI (TEBAL - TIPIS STANDAR DINAS INDONESIA) */}
              <div className="w-full mb-4 space-y-[2px]" aria-hidden="true">
                <div className="border-b-[2.5px] border-slate-900 print:border-black"></div>
                <div className="border-b-[0.75px] border-slate-900 print:border-black"></div>
              </div>

              {/* Document Title & Number */}
              <div className="text-center space-y-1 pt-2">
                <h3 className="text-base font-extrabold text-slate-900 uppercase tracking-wide underline underline-offset-4">
                  {viewDoc.title}
                </h3>
                <p className="text-xs font-mono font-bold text-slate-700">
                  Nomor: {viewDoc.document_number}
                </p>
              </div>

              {/* Metadata Box */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Pihak Pertama (Pengelola):</span>
                  <span className="font-bold text-slate-900">{viewDoc.first_party_name}</span>
                  <span className="text-[11px] text-slate-600 block">{viewDoc.first_party_role}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Pihak Kedua (Mitra/Penyewa):</span>
                  <span className="font-bold text-slate-900">{viewDoc.second_party_name}</span>
                  <span className="text-[11px] text-slate-600 block">{viewDoc.second_party_address || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Unit / Objek Terkait:</span>
                  <span className="font-bold text-indigo-700 font-mono text-sm">{viewDoc.related_unit_code || 'Sentra BUMDesa'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Nilai Finansial Kontrak:</span>
                  <span className="font-bold text-emerald-800 text-sm">
                    {viewDoc.financial_value > 0 ? formatRupiah(viewDoc.financial_value) : 'Non-Finansial'}
                  </span>
                </div>
              </div>

              {/* Full Content Text */}
              <div className="text-xs leading-relaxed text-slate-800 whitespace-pre-wrap font-sans space-y-4 border p-5 rounded-2xl border-slate-200 bg-slate-50/50 print:bg-white print:border-none print:p-0 print:text-black">
                {viewDoc.content}
              </div>

              {/* Terms & Conditions list if any */}
              {viewDoc.terms && (
                <div className="bg-amber-50/80 p-4 rounded-2xl border border-amber-200 space-y-2">
                  <h5 className="font-bold text-xs text-amber-900 uppercase tracking-wide flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-amber-700" />
                    Poin Kunci Ketertiban & Kewajiban Mutlak:
                  </h5>
                  <ul className="list-disc list-inside space-y-1 text-xs text-amber-950">
                    {(() => {
                      try {
                        const parsed = JSON.parse(viewDoc.terms);
                        if (Array.isArray(parsed)) {
                          return parsed.map((item, idx) => <li key={idx}>{item}</li>);
                        }
                      } catch (e) {}
                      return <li>{viewDoc.terms}</li>;
                    })()}
                  </ul>
                </div>
              )}

              {/* Signatures Block */}
              <div className="pt-8 border-t border-slate-200 grid grid-cols-2 gap-8 text-xs text-center">
                {/* Pihak Pertama */}
                <div className="space-y-16">
                  <p className="font-bold text-slate-700 uppercase">
                    PIHAK PERTAMA,<br />
                    <span className="text-[11px] font-normal text-slate-500">{viewDoc.first_party_role}</span>
                  </p>
                  <div className="space-y-1">
                    <div className="w-32 h-12 mx-auto border-b-2 border-dashed border-slate-300 flex items-center justify-center">
                      {viewDoc.signed_first_party ? (
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded font-bold text-[10px]">
                          [TERTANDA TANGAN RESMI]
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">(Belum Ditandatangani)</span>
                      )}
                    </div>
                    <p className="font-extrabold text-slate-900 uppercase underline">{viewDoc.first_party_name}</p>
                    <p className="text-[10px] text-slate-500 font-mono">BUMDesa "Maju Bersama Sejahtera"</p>
                  </div>
                </div>

                {/* Pihak Kedua */}
                <div className="space-y-16">
                  <p className="font-bold text-slate-700 uppercase">
                    PIHAK KEDUA,<br />
                    <span className="text-[11px] font-normal text-slate-500">Penyewa / Mitra / Pembeli</span>
                  </p>
                  <div className="space-y-1">
                    <div className="w-32 h-12 mx-auto border-b-2 border-dashed border-slate-300 flex items-center justify-center">
                      {viewDoc.signed_second_party ? (
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded font-bold text-[10px]">
                          [TERTANDA TANGAN RESMI]
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">(Belum Ditandatangani)</span>
                      )}
                    </div>
                    <p className="font-extrabold text-slate-900 uppercase underline">{viewDoc.second_party_name}</p>
                    <p className="text-[10px] text-slate-500 font-mono">NIK: {viewDoc.second_party_id_number || '-'}</p>
                  </div>
                </div>
              </div>

              {/* Verification & Stamp Footer */}
              <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-400 gap-2">
                <span>Dokumen dicetak melalui Sistem Manajemen BUMDesa V1.0 PWA Hybrid</span>
                <span className="font-mono">ID Verifikasi: {viewDoc.id.slice(0, 16)}</span>
              </div>
            </div>

            {/* Modal Footer (Hidden on Print) */}
            <div className="no-print px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Status: <strong className="text-slate-800">{viewDoc.status}</strong>
              </span>

              <div className="flex items-center gap-2">
                {viewDoc.status !== 'ditandatangani' && (user?.role === 'direktur' || user?.role === 'admin') && (
                  <button
                    onClick={() => handleSignDocument(viewDoc.id, viewDoc.document_number)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Sahkan & Tanda Tangani
                  </button>
                )}

                <button
                  onClick={() => setViewDoc(null)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: CREATE NEW DOCUMENT */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Plus className="w-5 h-5 text-indigo-300" />
                <h3 className="font-bold text-sm">Terbitkan Dokumen Persuratan / Perjanjian Baru</h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-xl hover:bg-indigo-800 text-indigo-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDocument} className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* Template Picker */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Pilih Template Baku Surat / Perjanjian:</label>
                <select
                  value={selectedTemplate}
                  onChange={(e) => handleSelectTemplate(e.target.value)}
                  className="w-full px-3 py-2 bg-indigo-50/50 border border-indigo-200 rounded-xl font-semibold text-indigo-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Pilih Template Dokumen Baku --</option>
                  {templates.map(t => (
                    <option key={t.template_code} value={t.template_code}>
                      {t.template_code === 'TPL-SEWA-RUKO-PASAR' || t.template_code === 'TPL-PKS-TERNAK-KAMBING' ? '⭐ ' : ''}[{t.category.toUpperCase()}] {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Kategori Dokumen *</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="perjanjian_sewa">Perjanjian Sewa Kios / Ruko</option>
                    <option value="aturan_pedagang">Aturan & Tata Tertib Pedagang</option>
                    <option value="perjanjian_jual_beli">Perjanjian Jual Beli Komoditas</option>
                    <option value="kemitraan">Kemitraan Ketahanan Pangan</option>
                    <option value="surat_peringatan">Surat Peringatan (SP)</option>
                    <option value="bast">Berita Acara Serah Terima (BAST)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Nomor Surat (Opsional, Auto jika kosong)</label>
                  <input
                    type="text"
                    placeholder="Contoh: 005/SPK-PSR/BUMD-SKM/X/2026"
                    value={docNumber}
                    onChange={(e) => setDocNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Judul Dokumen Surat / Perjanjian *</label>
                <input
                  type="text"
                  placeholder="Contoh: Perjanjian Sewa Kios K-005 Toko Pakaian Barokah"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              {/* Second party picker helper */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-slate-800 uppercase tracking-wide">Pihak Kedua (Pedagang / Pembeli / Mitra)</h4>
                  <select
                    onChange={(e) => handleSelectMerchant(e.target.value)}
                    className="text-[11px] px-2 py-1 bg-white border border-slate-200 rounded-lg text-indigo-700 font-semibold"
                  >
                    <option value="">-- Pilih dari Daftar Pedagang --</option>
                    {merchants.map(m => (
                      <option key={m.id} value={m.id}>{m.merchant_code} - {m.full_name}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-600">Nama Lengkap Pihak Kedua *</label>
                    <input
                      type="text"
                      placeholder="Nama pedagang / pembeli"
                      value={secondPartyName}
                      onChange={(e) => setSecondPartyName(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-600">NIK / Nomor Identitas</label>
                    <input
                      type="text"
                      placeholder="Nomor KTP 16 digit"
                      value={secondPartyNik}
                      onChange={(e) => setSecondPartyNik(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-600">No. Telepon / WhatsApp</label>
                    <input
                      type="text"
                      placeholder="0812xxxx"
                      value={secondPartyPhone}
                      onChange={(e) => setSecondPartyPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-600">Kode Unit Tempat Usaha / Objek</label>
                    <select
                      value={relatedUnitCode}
                      onChange={(e) => handleSelectUnit(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-semibold"
                    >
                      <option value="">-- Pilih Unit Kios/Los (Opsional) --</option>
                      {marketUnits.slice(0, 40).map(u => (
                        <option key={u.id} value={u.unit_code}>{u.unit_code} ({u.unit_type.toUpperCase()})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-600">Alamat Pihak Kedua</label>
                  <input
                    type="text"
                    placeholder="Contoh: RT 02/RW 03 Desa Sukamaju"
                    value={secondPartyAddress}
                    onChange={(e) => setSecondPartyAddress(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {/* Dates & Values */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Tanggal Mulai Berlaku *</label>
                  <input
                    type="date"
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Tanggal Berakhir (Opsional)</label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Nilai Kontrak (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    placeholder="0"
                    value={financialValue || ''}
                    onChange={(e) => setFinancialValue(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold font-mono"
                  />
                </div>
              </div>

              {/* Content Editor */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Isi Naskah Lengkap Surat / Perjanjian *</label>
                <textarea
                  rows={8}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-colors shadow-sm shadow-indigo-200 disabled:opacity-50"
                >
                  {isSubmitting ? 'Menerbitkan...' : 'Terbitkan Dokumen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export default LettersListPage;
