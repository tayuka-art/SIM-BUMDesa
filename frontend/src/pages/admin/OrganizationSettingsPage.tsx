import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { InfoButton } from '../../components/common/InfoButton';
import { Organization, BusinessUnit } from '../../types';
import {
  Settings,
  Building2,
  Save,
  Upload,
  Image as ImageIcon,
  Trash2,
  Sparkles,
  Palette,
  Sun,
  Moon,
  Check,
  FileText,
  ShieldCheck,
  Eye,
  Users,
  UserCheck,
  BadgeCheck,
  Briefcase,
  PieChart
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { ReportSignatures } from '../../components/common/ReportSignatures';

// Default aesthetic SVG presets
const DEFAULT_LOGO_BUMDES = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="%23059669" stroke="%23fbbf24" stroke-width="4"/><circle cx="50" cy="50" r="38" fill="%23047857"/><path d="M50 20 L58 36 L76 38 L62 50 L66 68 L50 58 L34 68 L38 50 L24 38 L42 36 Z" fill="%23fbbf24"/><text x="50" y="82" font-size="9" font-family="Arial, sans-serif" font-weight="bold" fill="%23ffffff" text-anchor="middle">BUMDesa</text></svg>`;

const DEFAULT_LOGO_DESA = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><polygon points="50,6 88,24 88,68 50,94 12,68 12,24" fill="%231e3a8a" stroke="%23fbbf24" stroke-width="3"/><polygon points="50,14 80,28 80,64 50,86 20,64 20,28" fill="%23b91c1c"/><circle cx="50" cy="46" r="20" fill="%23fbbf24"/><path d="M50 30 L54 40 L65 42 L56 50 L59 60 L50 54 L41 60 L44 50 L35 42 L46 40 Z" fill="%23ffffff"/><text x="50" y="78" font-size="8" font-family="Arial, sans-serif" font-weight="bold" fill="%23ffffff" text-anchor="middle">PEMDES</text></svg>`;

export function OrganizationSettingsPage() {
  const [org, setOrg] = useState<Organization | null>(null);
  const [businessUnits, setBusinessUnits] = useState<BusinessUnit[]>([]);
  const [activePeriod, setActivePeriod] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form states - Organisasi & Legalitas
  const [name, setName] = useState('');
  const [villageName, setVillageName] = useState('');
  const [districtName, setDistrictName] = useState('');
  const [regencyName, setRegencyName] = useState('');
  const [provinceName, setProvinceName] = useState('Jawa Tengah');
  const [legalId, setLegalId] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Logo states
  const [logoBumdes, setLogoBumdes] = useState<string>('');
  const [logoDesa, setLogoDesa] = useState<string>('');

  // Structural Management states (Struktural Pengurus BUMDesa)
  // 1. Direktur Utama / Ketua
  const [directorName, setDirectorName] = useState('');
  const [directorTitle, setDirectorTitle] = useState('Direktur BUMDesa');
  const [directorNik, setDirectorNik] = useState('');
  const [directorPhone, setDirectorPhone] = useState('');
  const [directorSk, setDirectorSk] = useState('');

  // 2. Sekretaris
  const [secretaryName, setSecretaryName] = useState('');
  const [secretaryTitle, setSecretaryTitle] = useState('Sekretaris BUMDesa');
  const [secretaryNik, setSecretaryNik] = useState('');
  const [secretaryPhone, setSecretaryPhone] = useState('');

  // 3. Bendahara / Akuntan Keuangan
  const [treasurerName, setTreasurerName] = useState('');
  const [treasurerTitle, setTreasurerTitle] = useState('Bendahara / Akuntan BUMDesa');
  const [treasurerNik, setTreasurerNik] = useState('');
  const [treasurerPhone, setTreasurerPhone] = useState('');
  const [treasurerRegNo, setTreasurerRegNo] = useState('');

  // 4. Penasihat (Ex-officio Kepala Desa)
  const [advisorName, setAdvisorName] = useState('');
  const [advisorTitle, setAdvisorTitle] = useState('Penasihat (Kepala Desa)');

  // 5. Badan Pengawas
  const [supervisorName, setSupervisorName] = useState('');
  const [supervisorTitle, setSupervisorTitle] = useState('Ketua Badan Pengawas');

  // Alokasi SHU (v1.4.1) — persentase pembagian laba bersih, berlaku untuk
  // LPJ (Bab IX memo + kartu PADes) dan CALK-10. Disimpan terpisah dari
  // profil organisasi dan hanya bisa diubah admin/direktur.
  const [shu, setShu] = useState({ pades: '35', cadangan: '20', pengurus: '25', pendidikan: '10', sosial: '10' });
  const [shuUpdatedAt, setShuUpdatedAt] = useState<string | null>(null);
  const [shuSaving, setShuSaving] = useState(false);
  const [shuLoaded, setShuLoaded] = useState(false);

  const { success, error } = useToast();
  const { themeMode, setThemeMode, themeColor, setThemeColor, availableColors } = useTheme();
  const { user } = useAuth();
  const canEditShu = ['admin', 'direktur'].includes(user?.role || '');
  const shuTotal = ['pades', 'cadangan', 'pengurus', 'pendidikan', 'sosial'].reduce(
    (s, k) => s + (Number((shu as Record<string, string>)[k]) || 0), 0);
  const shuValid = shuTotal === 100;

  const handleSaveShu = async () => {
    if (!shuValid) {
      error(`Jumlah kelima persentase harus tepat 100% (saat ini ${shuTotal}%).`);
      return;
    }
    setShuSaving(true);
    try {
      const res = await api.put('/reports/shu-allocation', {
        pades: Number(shu.pades),
        cadangan: Number(shu.cadangan),
        pengurus: Number(shu.pengurus),
        pendidikan: Number(shu.pendidikan),
        sosial: Number(shu.sosial)
      });
      success(res.message || 'Pengaturan alokasi SHU berhasil disimpan.');
      loadShu();
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan alokasi SHU');
    } finally {
      setShuSaving(false);
    }
  };

  const loadShu = async () => {
    try {
      const res = await api.get('/reports/shu-allocation');
      if (res?.allocation) {
        setShu({
          pades: String(res.allocation.pades ?? 35),
          cadangan: String(res.allocation.cadangan ?? 20),
          pengurus: String(res.allocation.pengurus ?? 25),
          pendidikan: String(res.allocation.pendidikan ?? 10),
          sosial: String(res.allocation.sosial ?? 10)
        });
        setShuUpdatedAt(res.updatedAt || null);
      }
    } catch (err) {
      console.error('Gagal memuat alokasi SHU', err);
    } finally {
      setShuLoaded(true);
    }
  };

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await api.get('/organization');
        setOrg(res.organization);
        setBusinessUnits(res.businessUnits || []);
        setActivePeriod(res.activePeriod);

        if (res.organization) {
          const o = res.organization;
          setName(o.name || '');          setVillageName(o.village_name || '');
          setDistrictName(o.district_name || '');
          setRegencyName(o.regency_name || '');
          setProvinceName(o.province_name || 'Jawa Tengah');
          setLegalId(o.legal_identity_number || '');
          setAddress(o.address || '');
          setPhone(o.phone || '');
          setEmail(o.email || '');
          setLogoBumdes(o.logo_bumdes_url || DEFAULT_LOGO_BUMDES);
          setLogoDesa(o.logo_desa_url || DEFAULT_LOGO_DESA);

          // Populate Structural Officers
          setDirectorName(o.director_name || o.leader_name || 'H. Rahmat Hidayat');
          setDirectorTitle(o.director_title || 'Direktur BUMDesa');
          setDirectorNik(o.director_nik || '3302151208850001');
          setDirectorPhone(o.director_phone || '0812-3456-7890');
          setDirectorSk(o.director_sk || 'SK Kepala Desa No. 04/2021');

          setSecretaryName(o.secretary_name || 'Bambang Sutrisno, S.Kom.');
          setSecretaryTitle(o.secretary_title || 'Sekretaris BUMDesa');
          setSecretaryNik(o.secretary_nik || '3302151406880003');
          setSecretaryPhone(o.secretary_phone || '0813-9876-5432');

          setTreasurerName(o.treasurer_name || 'Siti Nurhaliza, S.Ak.');
          setTreasurerTitle(o.treasurer_title || 'Bendahara / Akuntan BUMDesa');
          setTreasurerNik(o.treasurer_nik || '3302152504920002');
          setTreasurerPhone(o.treasurer_phone || '0857-1122-3344');
          setTreasurerRegNo(o.treasurer_reg_no || 'Register Akuntan Desa No. 8921/BUMDES/2022');

          setAdvisorName(o.advisor_name || 'H. Ahmad Supriyanto, S.Sos.');
          setAdvisorTitle(o.advisor_title || 'Penasihat (Kepala Desa)');

          setSupervisorName(o.supervisor_name || 'Drs. H. Mulyono');
          setSupervisorTitle(o.supervisor_title || 'Ketua Badan Pengawas');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
    loadShu();
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'bumdes' | 'desa') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      error('Ukuran file logo maksimal 2 MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      if (target === 'bumdes') {
        setLogoBumdes(base64);
        success('Logo BUMDesa berhasil diunggah (pratinjau aktif)');
      } else {
        setLogoDesa(base64);
        success('Logo Desa berhasil diunggah (pratinjau aktif)');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    setIsSaving(true);
    try {
      await api.put('/organization', {
        name,
        village_name: villageName,
        district_name: districtName,
        regency_name: regencyName,
        province_name: provinceName,
        legal_identity_number: legalId,
        address,
        phone,
        email,
        logo_bumdes_url: logoBumdes,
        logo_desa_url: logoDesa,
        theme_color: themeColor,
        theme_mode: themeMode,
        // Structural Management
        director_name: directorName,
        director_title: directorTitle,
        director_nik: directorNik,
        director_phone: directorPhone,
        director_sk: directorSk,
        secretary_name: secretaryName,
        secretary_title: secretaryTitle,
        secretary_nik: secretaryNik,
        secretary_phone: secretaryPhone,
        treasurer_name: treasurerName,
        treasurer_title: treasurerTitle,
        treasurer_nik: treasurerNik,
        treasurer_phone: treasurerPhone,
        treasurer_reg_no: treasurerRegNo,
        advisor_name: advisorName,
        advisor_title: advisorTitle,
        supervisor_name: supervisorName,
        supervisor_title: supervisorTitle,
        leader_name: directorName
      });

      // Update local state for live preview
      setOrg(prev => ({
        ...(prev || ({} as Organization)),
        id: prev?.id || '',
        name,
        organization_code: prev?.organization_code || 'BUMDES',
        village_name: villageName,
        district_name: districtName,
        regency_name: regencyName,
        province_name: provinceName,
        legal_identity_number: legalId,
        address,
        phone,
        email,
        logo_bumdes_url: logoBumdes,
        logo_desa_url: logoDesa,
        theme_color: themeColor,
        theme_mode: themeMode,
        director_name: directorName,
        director_title: directorTitle,
        director_nik: directorNik,
        director_phone: directorPhone,
        director_sk: directorSk,
        secretary_name: secretaryName,
        secretary_title: secretaryTitle,
        secretary_nik: secretaryNik,
        secretary_phone: secretaryPhone,
        treasurer_name: treasurerName,
        treasurer_title: treasurerTitle,
        treasurer_nik: treasurerNik,
        treasurer_phone: treasurerPhone,
        treasurer_reg_no: treasurerRegNo,
        advisor_name: advisorName,
        advisor_title: advisorTitle,
        supervisor_name: supervisorName,
        supervisor_title: supervisorTitle,
        leader_name: directorName
      }));

      success('Profil organisasi, logo kop surat, dan struktural pengurus BUMDesa berhasil disimpan!');
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan data');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Pengaturan Organisasi & Tema Estetik</h2>
            <p className="text-xs text-slate-500">
              Profil legal badan hukum, logo resmi BUMDes & Desa untuk Kop Surat, serta palet nuansa warna aplikasi.
            </p>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-emerald-200 disabled:opacity-50 self-start sm:self-auto"
        >
          <Save className="w-4 h-4" />
          {isSaving ? 'Menyimpan...' : 'Simpan Semua Perubahan'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form Legalitas & Logo */}
        <div className="lg:col-span-2 space-y-6">
          {/* SECTION 1: LOGO BUMDES & LOGO DESA UNTUK KOP SURAT */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-emerald-600" />
                Logo Resmi BUMDesa & Logo Desa (Kop Surat Resmi)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Logo ini akan otomatis dicetak pada kepala surat (kop surat) resmi seluruh dokumen perjanjian, surat sewa, jual beli, dan regulasi pasar.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Logo BUMDesa */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-800">1. Logo BUMDesa</span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-100 font-bold px-2 py-0.5 rounded-full">Kanan Kop Surat</span>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-white border-2 border-slate-200 shadow-inner flex items-center justify-center p-1.5 overflow-hidden flex-shrink-0">
                    {logoBumdes ? (
                      <img src={logoBumdes} alt="Logo BUMDesa" className="w-full h-full object-contain" />
                    ) : (
                      <Building2 className="w-8 h-8 text-slate-300" />
                    )}
                  </div>

                  <div className="space-y-1.5 flex-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer transition-colors shadow-sm">
                      <Upload className="w-3.5 h-3.5 text-emerald-600" />
                      Unggah File Logo
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={(e) => handleFileUpload(e, 'bumdes')} 
                        className="hidden" 
                      />
                    </label>

                    <div className="flex gap-2 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setLogoBumdes(DEFAULT_LOGO_BUMDES)}
                        className="text-emerald-700 hover:underline font-semibold"
                      >
                        Gunakan Lambang Baku
                      </button>
                      <span className="text-slate-300">•</span>
                      <button
                        type="button"
                        onClick={() => setLogoBumdes('')}
                        className="text-rose-600 hover:underline font-semibold"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400">Format: PNG, JPG, atau SVG (Maks. 2 MB, transparan direkomendasikan)</p>
              </div>

              {/* Logo Desa / Lambang Daerah */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-800">2. Logo Desa / Lambang Daerah</span>
                  <span className="text-[10px] text-blue-700 bg-blue-100 font-bold px-2 py-0.5 rounded-full">Kiri Kop Surat</span>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-white border-2 border-slate-200 shadow-inner flex items-center justify-center p-1.5 overflow-hidden flex-shrink-0">
                    {logoDesa ? (
                      <img src={logoDesa} alt="Logo Desa" className="w-full h-full object-contain" />
                    ) : (
                      <ShieldCheck className="w-8 h-8 text-slate-300" />
                    )}
                  </div>

                  <div className="space-y-1.5 flex-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer transition-colors shadow-sm">
                      <Upload className="w-3.5 h-3.5 text-blue-600" />
                      Unggah File Logo
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={(e) => handleFileUpload(e, 'desa')} 
                        className="hidden" 
                      />
                    </label>

                    <div className="flex gap-2 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setLogoDesa(DEFAULT_LOGO_DESA)}
                        className="text-blue-700 hover:underline font-semibold"
                      >
                        Gunakan Lambang Baku
                      </button>
                      <span className="text-slate-300">•</span>
                      <button
                        type="button"
                        onClick={() => setLogoDesa('')}
                        className="text-rose-600 hover:underline font-semibold"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400">Lambang Garuda / Lambang Pemerintah Desa / Kabupaten</p>
              </div>
            </div>

            {/* LIVE KOP SURAT PREVIEW */}
            <div className="pt-2">
              <span className="text-xs font-bold text-slate-700 block mb-2 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-indigo-600" />
                Pratinjau Langsung Kop Surat Resmi BUMDesa:
              </span>
              <div className="p-4 sm:p-5 bg-white rounded-2xl border-2 border-slate-300 shadow-sm text-slate-900">
                <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-double border-slate-900">
                  {/* Left: Logo Desa */}
                  <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center p-1 flex-shrink-0">
                    {logoDesa ? (
                      <img src={logoDesa} alt="Logo Desa" className="max-w-full max-h-full object-contain" />
                    ) : (
                      <div className="w-full h-full border border-dashed border-slate-300 rounded flex items-center justify-center text-[10px] text-slate-400">Logo Desa</div>
                    )}
                  </div>

                  {/* Center: Text Kop Surat */}
                  <div className="text-center space-y-0.5 flex-1">
                    <h5 className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      PEMERINTAH KABUPATEN {regencyName || 'BANYUMAS'} • KECAMATAN {districtName || 'KARANGMULYA'}
                    </h5>
                    <h3 className="text-xs sm:text-sm font-black uppercase tracking-wide text-slate-900">
                      BADAN USAHA MILIK DESA ({name || 'BUMDesa "MAJU BERSAMA SEJAHTERA"'})
                    </h3>
                    <h4 className="text-[10px] sm:text-xs font-bold uppercase text-slate-800">
                      DESA {villageName || 'SUKAMAJU'}
                    </h4>
                    <p className="text-[9px] sm:text-[10px] text-slate-600">
                      SK Kemenkumham RI: {legalId || 'AHU-00142.AH.02.01.TAHUN 2021'} • Sesuai PP No. 11/2021
                    </p>
                    <p className="text-[8px] sm:text-[9px] text-slate-500">
                      {address || 'Jl. Raya Sukamaju No. 12, Kompleks Balai Desa'} • Telp: {phone || '0281-789012'}
                    </p>
                  </div>

                  {/* Right: Logo BUMDesa */}
                  <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center p-1 flex-shrink-0">
                    {logoBumdes ? (
                      <img src={logoBumdes} alt="Logo BUMDesa" className="max-w-full max-h-full object-contain" />
                    ) : (
                      <div className="w-full h-full border border-dashed border-slate-300 rounded flex items-center justify-center text-[10px] text-slate-400">Logo BUMDes</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: FORM PROFIL LEGALITAS BADAN HUKUM */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-600" />
              Identitas Badan Hukum BUMDesa (Sesuai PP No. 11/2021)
            </h3>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Resmi BUMDesa *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nomor Badan Hukum Kemenkumham RI *</label>
                  <input
                    type="text"
                    required
                    value={legalId}
                    onChange={(e) => setLegalId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Desa *</label>
                  <input
                    type="text"
                    required
                    value={villageName}
                    onChange={(e) => setVillageName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kecamatan</label>
                  <input
                    type="text"
                    value={districtName}
                    onChange={(e) => setDistrictName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kabupaten / Kota</label>
                  <input
                    type="text"
                    value={regencyName}
                    onChange={(e) => setRegencyName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Alamat Lengkap Kantor BUMDesa</label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">No. Telepon / WhatsApp Kantor</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Resmi BUMDesa</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
            </form>
          </div>

          {/* SECTION 3: FORM STRUKTUR KEPENGURUSAN BUMDESA */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
            <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-600" />
                  Struktur Kepengurusan & Pejabat Penandatangan Resmi (PP No. 11/2021)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pengurus BUMDesa (Ketua/Direktur, Sekretaris, Bendahara, Penasihat, dan Pengawas) untuk sinkronisasi otomatis ke seluruh lembar pengesahan laporan, kontrak, dan surat resmi.
                </p>
              </div>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded-full border border-emerald-200 self-start sm:self-auto">
                Tersinkronisasi Otomatis
              </span>
            </div>

            {/* A. DIREKSI / PELAKSANA OPERASIONAL */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                <Briefcase className="w-4 h-4 text-emerald-600" />
                <span>A. Pelaksana Operasional (Direksi Utama, Sekretaris & Bendahara)</span>
              </div>

              {/* 1. Direktur Utama / Ketua */}
              <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-xs text-emerald-950 flex items-center gap-1.5">
                    <BadgeCheck className="w-4 h-4 text-emerald-600" />
                    1. Direktur Utama / Ketua BUMDesa
                  </span>
                  <span className="text-[10px] text-emerald-800 bg-white font-bold px-2.5 py-0.5 rounded-full border border-emerald-200 shadow-xs">
                    Pengesah Laporan & Pihak Pertama Kontrak
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap & Gelar *</label>
                    <input
                      type="text"
                      required
                      value={directorName}
                      onChange={(e) => setDirectorName(e.target.value)}
                      placeholder="cth: H. Rahmat Hidayat"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Jabatan Resmi pada Dokumen</label>
                    <input
                      type="text"
                      value={directorTitle}
                      onChange={(e) => setDirectorTitle(e.target.value)}
                      placeholder="Direktur BUMDesa"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">NIK (Nomor Induk Kependudukan)</label>
                    <input
                      type="text"
                      value={directorNik}
                      onChange={(e) => setDirectorNik(e.target.value)}
                      placeholder="3302151208850001"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">No. HP / WhatsApp Direktur</label>
                    <input
                      type="text"
                      value={directorPhone}
                      onChange={(e) => setDirectorPhone(e.target.value)}
                      placeholder="0812-3456-7890"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Nomor SK Pengangkatan / Dasar Hukum *</label>
                    <input
                      type="text"
                      value={directorSk}
                      onChange={(e) => setDirectorSk(e.target.value)}
                      placeholder="SK Kepala Desa No. 04/2021"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-[11px] font-semibold text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Sekretaris BUMDesa */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-xs text-slate-800 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-slate-600" />
                    2. Sekretaris BUMDesa
                  </span>
                  <span className="text-[10px] text-slate-600 bg-white font-bold px-2.5 py-0.5 rounded-full border border-slate-200 shadow-xs">
                    Tata Usaha & Administrasi Hukum
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap & Gelar</label>
                    <input
                      type="text"
                      value={secretaryName}
                      onChange={(e) => setSecretaryName(e.target.value)}
                      placeholder="cth: Bambang Sutrisno, S.Kom."
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Jabatan Resmi pada Dokumen</label>
                    <input
                      type="text"
                      value={secretaryTitle}
                      onChange={(e) => setSecretaryTitle(e.target.value)}
                      placeholder="Sekretaris BUMDesa"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">NIK Sekretaris</label>
                    <input
                      type="text"
                      value={secretaryNik}
                      onChange={(e) => setSecretaryNik(e.target.value)}
                      placeholder="3302151406880003"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">No. HP / WhatsApp Sekretaris</label>
                    <input
                      type="text"
                      value={secretaryPhone}
                      onChange={(e) => setSecretaryPhone(e.target.value)}
                      placeholder="0813-9876-5432"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Bendahara / Akuntan Keuangan */}
              <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-xs text-blue-950 flex items-center gap-1.5">
                    <BadgeCheck className="w-4 h-4 text-blue-600" />
                    3. Bendahara / Akuntan Keuangan
                  </span>
                  <span className="text-[10px] text-blue-800 bg-white font-bold px-2.5 py-0.5 rounded-full border border-blue-200 shadow-xs">
                    Penyusun Pembukuan & Laporan Keuangan
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap & Gelar *</label>
                    <input
                      type="text"
                      required
                      value={treasurerName}
                      onChange={(e) => setTreasurerName(e.target.value)}
                      placeholder="cth: Siti Nurhaliza, S.Ak."
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Jabatan Resmi pada Dokumen</label>
                    <input
                      type="text"
                      value={treasurerTitle}
                      onChange={(e) => setTreasurerTitle(e.target.value)}
                      placeholder="Bendahara / Akuntan BUMDesa"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">NIK Bendahara</label>
                    <input
                      type="text"
                      value={treasurerNik}
                      onChange={(e) => setTreasurerNik(e.target.value)}
                      placeholder="3302152504920002"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">No. HP / WhatsApp Bendahara</label>
                    <input
                      type="text"
                      value={treasurerPhone}
                      onChange={(e) => setTreasurerPhone(e.target.value)}
                      placeholder="0857-1122-3344"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Nomor Register Akuntan / Register Bendahara Desa *</label>
                    <input
                      type="text"
                      value={treasurerRegNo}
                      onChange={(e) => setTreasurerRegNo(e.target.value)}
                      placeholder="Register Akuntan Desa No. 8921/BUMDES/2022"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-[11px] font-semibold text-slate-800"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* B. PEMBINA & PENGAWAS */}
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                <span>B. Penasihat & Badan Pengawas BUMDesa</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Penasihat (Kepala Desa) */}
                <div className="p-4 bg-amber-50/50 rounded-2xl border border-amber-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs text-amber-950">4. Penasihat (Kepala Desa)</span>
                    <span className="text-[10px] text-amber-900 bg-white font-bold px-2 py-0.5 rounded-full border border-amber-200">
                      Mengesahkan LPJ / Musdes
                    </span>
                  </div>
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap Kepala Desa</label>
                      <input
                        type="text"
                        value={advisorName}
                        onChange={(e) => setAdvisorName(e.target.value)}
                        placeholder="cth: H. Ahmad Supriyanto, S.Sos."
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Jabatan Resmi</label>
                      <input
                        type="text"
                        value={advisorTitle}
                        onChange={(e) => setAdvisorTitle(e.target.value)}
                        placeholder="Penasihat (Kepala Desa)"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>
                </div>

                {/* Ketua Pengawas */}
                <div className="p-4 bg-purple-50/50 rounded-2xl border border-purple-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs text-purple-950">5. Ketua Badan Pengawas</span>
                    <span className="text-[10px] text-purple-900 bg-white font-bold px-2 py-0.5 rounded-full border border-purple-200">
                      Pengawasan Internal
                    </span>
                  </div>
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap Ketua Pengawas</label>
                      <input
                        type="text"
                        value={supervisorName}
                        onChange={(e) => setSupervisorName(e.target.value)}
                        placeholder="cth: Drs. H. Mulyono"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Jabatan Resmi</label>
                      <input
                        type="text"
                        value={supervisorTitle}
                        onChange={(e) => setSupervisorTitle(e.target.value)}
                        placeholder="Ketua Badan Pengawas"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* C. PRATINJAU LANGSUNG LEMBAR PENGESAHAN */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-emerald-600" />
                Pratinjau Tanda Tangan Resmi (Otomatis tampil pada seluruh laporan & pembukuan):
              </span>
              <div className="p-4 sm:p-5 bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
                <ReportSignatures
                  directorName={directorName}
                  directorRole={directorTitle}
                  treasurerName={treasurerName}
                  treasurerRole={treasurerTitle}
                  advisorName={advisorName}
                  advisorRole={advisorTitle}
                  org={{
                    ...org,
                    id: org?.id || '',
                    name: name || org?.name || '',
                    organization_code: org?.organization_code || '',
                    village_name: villageName || org?.village_name || '',
                    director_name: directorName,
                    director_title: directorTitle,
                    director_sk: directorSk,
                    treasurer_name: treasurerName,
                    treasurer_title: treasurerTitle,
                    treasurer_reg_no: treasurerRegNo,
                    advisor_name: advisorName,
                    advisor_title: advisorTitle
                  }}
                />
              </div>
            </div>

            {/* Action Save Button inside section */}
            <div className="pt-3 flex justify-end">
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-emerald-200 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Menyimpan...' : 'Simpan Perubahan Pengurus & Organisasi'}
              </button>
            </div>
          </div>

          {/* SECTION 4: ALOKASI SISA HASIL USAHA (SHU) — v1.4.1 */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <PieChart className="w-4 h-4 text-emerald-600" />
                Alokasi Sisa Hasil Usaha (SHU) / Laba Bersih Berjalan <InfoButton helpKey="form-shu" />
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Persentase pembagian laba bersih sesuai AD/ART dan keputusan Musyawarah Desa.
                Berlaku untuk LPJ (Bab IX memo usulan & kartu Setoran PADes) dan CALK-10.
                Setelah persentase diubah, laporan yang sudah disahkan perlu disahkan ulang
                karena isi laporannya berubah.
              </p>
            </div>

            {shuLoaded ? (
              <div className="space-y-3 text-xs">
                {([
                  ['pades', 'Pendapatan Asli Desa (PADes)'],
                  ['cadangan', 'Cadangan Modal BUMDesa'],
                  ['pengurus', 'Jasa Pengurus, Penasihat & Pengawas'],
                  ['pendidikan', 'Dana Pendidikan & Pelatihan'],
                  ['sosial', 'Dana Sosial Kemasyarakatan']
                ] as const).map(([key, label]) => (
                  <div key={key} className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_140px_150px] items-center gap-3">
                    <label className="font-semibold text-slate-700">{label}</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        disabled={!canEditShu}
                        value={shu[key]}
                        onChange={(e) => setShu({ ...shu, [key]: e.target.value })}
                        className="w-20 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-right text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
                      />
                      <span className="font-bold text-slate-500">%</span>
                    </div>
                    <span className="hidden sm:block text-slate-500 text-right">
                      Contoh dari laba Rp 10.000.000: <strong className="text-slate-900">Rp {(10000000 * (Number(shu[key]) || 0) / 100).toLocaleString('id-ID')}</strong>
                    </span>
                  </div>
                ))}

                <div className={`p-3 rounded-xl border text-center font-bold ${
                  shuValid
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}>
                  Jumlah: {shuTotal}% {shuValid ? '— tepat 100%, siap disimpan.' : '— harus tepat 100% untuk bisa disimpan.'}
                </div>

                {shuUpdatedAt && (
                  <p className="text-[10px] text-slate-400 text-right">Terakhir diubah: {shuUpdatedAt}</p>
                )}

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveShu}
                    disabled={!canEditShu || !shuValid || shuSaving}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-emerald-200 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {shuSaving ? 'Menyimpan...' : 'Simpan Alokasi SHU'}
                  </button>
                </div>
                {!canEditShu && (
                  <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    Hanya admin dan direktur yang dapat mengubah alokasi SHU. Anda masuk sebagai {user?.roleDisplayName || user?.role || 'pengguna'}.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Memuat pengaturan alokasi SHU...</p>
            )}
          </div>
        </div>

        {/* Right Column: Theme & Aesthetic Color Customization */}
        <div className="space-y-6">
          {/* THEME & COLOR PALETTE CARD */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Palette className="w-4 h-4 text-indigo-600" />
                Pengaturan Tema & Nuansa Estetik
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih gaya tampilan visual dan warna aksen aplikasi BUMDesa agar elegan dan nyaman digunakan.
              </p>
            </div>

            {/* Mode Terang / Gelap */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">Mode Tampilan Antarmuka:</label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setThemeMode('light')}
                  className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    themeMode === 'light'
                      ? 'border-emerald-600 bg-emerald-50/50 text-emerald-900 shadow-sm'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <Sun className="w-4 h-4 text-amber-500" />
                  Mode Terang
                  {themeMode === 'light' && <Check className="w-3.5 h-3.5 text-emerald-600 ml-auto" />}
                </button>

                <button
                  type="button"
                  onClick={() => setThemeMode('dark')}
                  className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    themeMode === 'dark'
                      ? 'border-indigo-600 bg-slate-900 text-white shadow-sm'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <Moon className="w-4 h-4 text-indigo-400" />
                  Mode Gelap
                  {themeMode === 'dark' && <Check className="w-3.5 h-3.5 text-indigo-400 ml-auto" />}
                </button>
              </div>
            </div>

            {/* Preset Warna Aksen Estetik */}
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-slate-700">Pilihan Palet Warna Aksen BUMDesa:</label>
              <div className="space-y-2">
                {availableColors.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setThemeColor(preset.id)}
                    className={`w-full p-2.5 rounded-xl border text-left flex items-center gap-3 transition-all ${
                      themeColor === preset.id
                        ? 'border-slate-900 bg-slate-50 shadow-sm ring-2 ring-slate-900/10'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span 
                      className="w-5 h-5 rounded-full flex-shrink-0 shadow-sm flex items-center justify-center text-white text-[10px]"
                      style={{ backgroundColor: preset.primary }}
                    >
                      {themeColor === preset.id && <Check className="w-3 h-3" />}
                    </span>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900">{preset.name}</span>
                        {themeColor === preset.id && (
                          <span className="text-[10px] font-extrabold text-slate-600 bg-slate-200/80 px-2 py-0.5 rounded-full">
                            Aktif
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 truncate">{preset.label}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Active Accounting Period Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-2">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Periode Akuntansi Aktif</h4>
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
              <h5 className="font-extrabold text-slate-900 text-sm">{activePeriod?.name || 'Tahun Buku 2026'}</h5>
              <p className="text-[11px] text-emerald-800 font-semibold mt-0.5">
                {activePeriod?.start_date} s/d {activePeriod?.end_date}
              </p>
              <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                STATUS: TERBUKA (POSTING AKTIF)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export default OrganizationSettingsPage;
