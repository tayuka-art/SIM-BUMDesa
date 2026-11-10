import React, { useEffect, useState, useRef } from 'react';
import { api } from '../../services/api';
import { formatTanggal, formatTanggalLengkap } from '../../utils/formatters';
import {
  Database,
  DownloadCloud,
  UploadCloud,
  FileDown,
  FileUp,
  HardDrive,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  ShieldCheck,
  FileText,
  Plus,
  ShieldAlert,
  Sparkles,
  Info,
  Check,
  RotateCcw,
  Store,
  Users,
  Receipt,
  BookOpen,
  Sprout,
  Landmark,
  X
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

interface BackupItem {
  filename: string;
  type: 'sqlite' | 'json';
  size: number;
  sizeFormatted: string;
  createdAt: string;
  author?: string;
  note?: string;
}

interface BackupInfo {
  database: {
    path: string;
    sizeBytes: number;
    sizeFormatted: string;
    tablesCount: number;
    totalRows: number;
    walMode: boolean;
  };
  counts: {
    merchants: number;
    marketUnits: number;
    payments: number;
    journalEntries: number;
    accounts: number;
    livestockBatches: number;
    fishBatches: number;
    cropCycles: number;
    auditLogs: number;
    letters: number;
  };
  backups: {
    totalSnapshots: number;
    latestBackupTime: string | null;
    latestBackupFile: string | null;
  };
}

export function BackupPage() {
  const { hasRole, user } = useAuth();
  const { success, error, info } = useToast();

  const [loading, setLoading] = useState(true);
  const [backupInfo, setBackupInfo] = useState<BackupInfo | null>(null);
  const [backupsList, setBackupsList] = useState<BackupItem[]>([]);

  // Create Backup state
  const [createType, setCreateType] = useState<'sqlite' | 'json' | 'all'>('sqlite');
  const [createNote, setCreateNote] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Restore Modal State
  const [restoreTarget, setRestoreTarget] = useState<BackupItem | null>(null);
  const [confirmInput, setConfirmInput] = useState('');
  const [isRestoring, setIsRestoring] = useState(false);

  // Upload File State
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadNote, setUploadNote] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load all status and backups
  const loadData = async () => {
    try {
      setLoading(true);
      const [infoRes, listRes] = await Promise.all([
        api.get('/backup/info'),
        api.get('/backup/list')
      ]);
      setBackupInfo(infoRes);
      setBackupsList(listRes.backups || []);
    } catch (err: any) {
      console.error(err);
      error(err.message || 'Gagal memuat informasi backup');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handle Create Backup
  const handleCreateBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsCreating(true);
      const res = await api.post('/backup/create', {
        type: createType,
        note: createNote.trim()
      });
      success(res.message || 'Backup database berhasil dibuat!');
      setCreateNote('');
      await loadData();
    } catch (err: any) {
      console.error(err);
      error(err.message || 'Gagal membuat backup database');
    } finally {
      setIsCreating(false);
    }
  };

  // Handle Delete Backup
  const handleDeleteBackup = async (filename: string) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus file backup "${filename}"? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }

    try {
      await api.delete(`/backup/${encodeURIComponent(filename)}`);
      success(`File backup ${filename} berhasil dihapus`);
      await loadData();
    } catch (err: any) {
      console.error(err);
      error(err.message || 'Gagal menghapus file backup');
    }
  };

  // Handle Download from List
  const handleDownload = (filename: string) => {
    const token = localStorage.getItem('bumdesa_token');
    const downloadUrl = `/api/backup/download/${encodeURIComponent(filename)}${token ? `?token=${token}` : ''}`;
    window.open(downloadUrl, '_blank');
  };

  // Handle Instant Download
  const handleInstantDownload = (format: 'sqlite' | 'json') => {
    const token = localStorage.getItem('bumdesa_token');
    const downloadUrl = `/api/backup/export/instant?format=${format}${token ? `&token=${token}` : ''}`;
    window.open(downloadUrl, '_blank');
    info(`Mengunduh file database ${format === 'sqlite' ? 'SQLite (.db)' : 'JSON'} langsung...`);
  };

  // Handle File Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const ext = file.name.toLowerCase();
      if (!ext.endsWith('.db') && !ext.endsWith('.json') && !ext.endsWith('.sqlite')) {
        error('File harus berformat .db, .sqlite, atau .json');
        return;
      }
      setUploadFile(file);
      setUploadNote(`Diunggah dari komputer: ${file.name}`);
    }
  };

  // Handle Upload to Server
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      error('Harap pilih file backup terlebih dahulu');
      return;
    }

    try {
      setIsUploading(true);
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const result = reader.result as string;
          // Extract base64 part
          const base64Data = result.includes(',') ? result.split(',')[1] : result;

          await api.post('/backup/upload', {
            filename: uploadFile.name,
            contentBase64: base64Data,
            note: uploadNote.trim() || 'Diunggah manual'
          });

          success(`File backup "${uploadFile.name}" berhasil diunggah ke server!`);
          setUploadFile(null);
          setUploadNote('');
          if (fileInputRef.current) fileInputRef.current.value = '';
          await loadData();
        } catch (postErr: any) {
          console.error(postErr);
          error(postErr.message || 'Gagal mengunggah file backup');
        } finally {
          setIsUploading(false);
        }
      };

      reader.readAsDataURL(uploadFile);
    } catch (err: any) {
      console.error(err);
      error(err.message || 'Gagal memproses file upload');
      setIsUploading(false);
    }
  };

  // Handle Execute Restore
  const handleExecuteRestore = async () => {
    if (!restoreTarget) return;
    if (confirmInput.trim().toUpperCase() !== 'PULIHKAN') {
      error('Harap ketik kata konfirmasi "PULIHKAN" dengan benar');
      return;
    }

    try {
      setIsRestoring(true);
      const res = await api.post('/backup/restore', {
        filename: restoreTarget.filename
      });

      success(res.message || 'Database BUMDesa berhasil dipulihkan!');
      setRestoreTarget(null);
      setConfirmInput('');
      await loadData();
    } catch (err: any) {
      console.error(err);
      error(err.message || 'Gagal memulihkan database');
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white shadow-md shadow-emerald-700/20">
            <Database className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900">Pusat Backup & Pemulihan Data BUMDesa</h2>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                Keamanan & Arsip
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Pencadangan database SQLite, ekspor snapshot data terstruktur (JSON), serta pemulihan aman dengan auto-safety snapshot.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
          <button
            type="button"
            onClick={() => handleInstantDownload('sqlite')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
            title="Unduh file SQLite bumdesa.db aktif saat ini"
          >
            <DownloadCloud className="w-4 h-4" /> Unduh Database (.db)
          </button>

          <button
            type="button"
            onClick={() => handleInstantDownload('json')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold border border-slate-200 transition-all"
            title="Unduh seluruh data tabel dalam format JSON portabel"
          >
            <FileDown className="w-4 h-4 text-emerald-600" /> Ekspor JSON
          </button>

          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors"
            title="Muat ulang informasi"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Database & Health Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Ukuran Database */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ukuran Database</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-700 rounded-lg">
              <HardDrive className="w-4 h-4" />
            </span>
          </div>
          <h3 className="text-2xl font-black text-slate-900">
            {backupInfo?.database.sizeFormatted || '0 MB'}
          </h3>
          <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> SQLite 3 • Mode WAL Aktif
          </p>
        </div>

        {/* Total Baris Data Aktif */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Rekaman Data</span>
            <span className="p-1.5 bg-blue-50 text-blue-700 rounded-lg">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <h3 className="text-2xl font-black text-blue-900">
            {backupInfo?.database.totalRows.toLocaleString('id-ID') || '0'} <span className="text-xs font-semibold text-slate-400">baris</span>
          </h3>
          <p className="text-[11px] text-slate-400">
            Terdistribusi pada {backupInfo?.database.tablesCount || 44} tabel sistem
          </p>
        </div>

        {/* Total Snapshot di Server */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Snapshot di Server</span>
            <span className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
              <Database className="w-4 h-4" />
            </span>
          </div>
          <h3 className="text-2xl font-black text-indigo-900">
            {backupInfo?.backups.totalSnapshots || 0} <span className="text-xs font-semibold text-slate-400">file arsip</span>
          </h3>
          <p className="text-[11px] text-slate-400">Tersimpan aman di direktori data/backups</p>
        </div>

        {/* Status Backup Terakhir */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Backup Terakhir</span>
            <span className="p-1.5 bg-amber-50 text-amber-700 rounded-lg">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <h3 className="text-sm font-bold text-slate-900 truncate" title={backupInfo?.backups.latestBackupTime || 'Belum ada'}>
            {backupInfo?.backups.latestBackupTime
              ? formatTanggal(backupInfo.backups.latestBackupTime)
              : 'Belum pernah'}
          </h3>
          <p className="text-[11px] text-slate-400 truncate">
            {backupInfo?.backups.latestBackupFile || 'Jadwalkan backup berkala'}
          </p>
        </div>
      </div>

      {/* Breakdown Data Entitas BUMDesa */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            Ringkasan Entitas Data Siap Cadang
          </h4>
          <span className="text-[11px] text-slate-400 font-medium">
            Mencakup data pasar desa, ketahanan pangan, dan akuntansi SAK
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5 text-center">
          <div className="p-2.5 bg-white rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-500 font-bold block">Tempat Usaha</span>
            <strong className="text-sm text-slate-900">{backupInfo?.counts.marketUnits || 0} Unit</strong>
          </div>
          <div className="p-2.5 bg-white rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-500 font-bold block">Pedagang</span>
            <strong className="text-sm text-slate-900">{backupInfo?.counts.merchants || 0} Orang</strong>
          </div>
          <div className="p-2.5 bg-white rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-500 font-bold block">Pembayaran</span>
            <strong className="text-sm text-emerald-700">{backupInfo?.counts.payments || 0} Transaksi</strong>
          </div>
          <div className="p-2.5 bg-white rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-500 font-bold block">Jurnal Umum</span>
            <strong className="text-sm text-blue-700">{backupInfo?.counts.journalEntries || 0} Pos</strong>
          </div>
          <div className="p-2.5 bg-white rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-500 font-bold block">Bagan Akun (COA)</span>
            <strong className="text-sm text-slate-900">{backupInfo?.counts.accounts || 0} Akun</strong>
          </div>
          <div className="p-2.5 bg-white rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-500 font-bold block">Batch Ternak/Ikan</span>
            <strong className="text-sm text-amber-700">
              {(backupInfo?.counts.livestockBatches || 0) + (backupInfo?.counts.fishBatches || 0)} Batch
            </strong>
          </div>
          <div className="p-2.5 bg-white rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-500 font-bold block">Jejak Audit</span>
            <strong className="text-sm text-slate-700">{backupInfo?.counts.auditLogs || 0} Log</strong>
          </div>
        </div>
      </div>

      {/* Main Action Grid: Buat Backup & Upload Backup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Form Buat Backup Snapshot Baru */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Buat Snapshot Backup di Server</h3>
              <p className="text-xs text-slate-500">Cadangkan kondisi data saat ini ke penyimpanan server</p>
            </div>
          </div>

          <form onSubmit={handleCreateBackup} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">Pilih Format Cadangan</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setCreateType('sqlite')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    createType === 'sqlite'
                      ? 'border-emerald-500 bg-emerald-50/60 text-emerald-900 font-bold ring-1 ring-emerald-400'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <span className="block text-xs">SQLite (.db)</span>
                  <span className="text-[10px] font-normal text-slate-500">Database Penuh</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCreateType('json')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    createType === 'json'
                      ? 'border-emerald-500 bg-emerald-50/60 text-emerald-900 font-bold ring-1 ring-emerald-400'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <span className="block text-xs">JSON (.json)</span>
                  <span className="text-[10px] font-normal text-slate-500">Struktur Terbuka</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCreateType('all')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    createType === 'all'
                      ? 'border-emerald-500 bg-emerald-50/60 text-emerald-900 font-bold ring-1 ring-emerald-400'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <span className="block text-xs">Paket Lengkap</span>
                  <span className="text-[10px] font-normal text-slate-500">.db & .json</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Catatan / Keterangan Backup (Opsional)</label>
              <input
                type="text"
                value={createNote}
                onChange={(e) => setCreateNote(e.target.value)}
                placeholder="Contoh: Backup mingguan sebelum pembagian SHU desa"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs"
              />
            </div>

            <div className="pt-2 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Pencadangan dilakukan tanpa menghentikan operasional kasir & pasar.
              </span>
              <button
                type="submit"
                disabled={isCreating}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-sm transition-all disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                {isCreating ? 'Mencadangkan...' : 'Cadangkan Sekarang'}
              </button>
            </div>
          </form>
        </div>

        {/* Form Upload Backup dari Komputer */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Unggah File Backup ke Server</h3>
              <p className="text-xs text-slate-500">Simpan salinan cadangan dari komputer Anda ke server</p>
            </div>
          </div>

          <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">Pilih File Backup (.db / .json)</label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".db,.sqlite,.json"
                onChange={handleFileChange}
                className="w-full p-2 bg-slate-50 border border-dashed border-slate-300 rounded-xl text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-slate-200 file:text-slate-700 hover:file:bg-slate-300 cursor-pointer"
              />
              {uploadFile && (
                <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                  File terpilih: {uploadFile.name} ({(uploadFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Keterangan Sumber File</label>
              <input
                type="text"
                value={uploadNote}
                onChange={(e) => setUploadNote(e.target.value)}
                placeholder="Contoh: Arsip backup flashdisk BPD 31 Oktober"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-xs"
              />
            </div>

            <div className="pt-2 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                File akan tersimpan di daftar arsip server dan dapat dipulihkan kapan saja.
              </span>
              <button
                type="submit"
                disabled={!uploadFile || isUploading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-sm transition-all disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <FileUp className="w-4 h-4" />
                {isUploading ? 'Mengunggah...' : 'Unggah ke Server'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Tabel Daftar Snapshot Backup di Server */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">
              Riwayat Snapshot Backup di Server
            </h3>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {backupsList.length} Arsip Tersedia
            </span>
          </div>

          <span className="text-xs text-slate-400">
            Lokasi folder: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">data/backups/</code>
          </span>
        </div>

        {backupsList.length === 0 ? (
          <div className="p-10 text-center border-2 border-dashed border-slate-200 rounded-2xl space-y-3">
            <Database className="w-10 h-10 text-slate-300 mx-auto" />
            <div>
              <h4 className="font-bold text-slate-800 text-sm">Belum Ada Snapshot Backup di Server</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-0.5">
                Gunakan form "Buat Snapshot Backup di Server" di atas atau unduh salinan database ke komputer lokal Anda.
              </p>
            </div>
          </div>
        ) : (
          <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <tr>
                  <th className="p-3">Nama File Backup</th>
                  <th className="p-3">Tipe / Format</th>
                  <th className="p-3">Ukuran File</th>
                  <th className="p-3">Waktu Pembuatan</th>
                  <th className="p-3">Catatan / Author</th>
                  <th className="p-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {backupsList.map((item) => {
                  const isDb = item.type === 'sqlite';
                  const isSafety = item.filename.includes('safety');

                  return (
                    <tr key={item.filename} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`p-1.5 rounded-lg ${
                              isDb ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            <Database className="w-4 h-4" />
                          </span>
                          <div>
                            <span className="font-mono font-bold text-slate-900 block">{item.filename}</span>
                            {isSafety && (
                              <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200 inline-block mt-0.5">
                                Safety Snapshot
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            isDb
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-blue-50 text-blue-800 border-blue-200'
                          }`}
                        >
                          {isDb ? 'SQLite (.db)' : 'JSON Data'}
                        </span>
                      </td>

                      <td className="p-3 font-mono text-slate-700 font-semibold">{item.sizeFormatted}</td>

                      <td className="p-3 text-slate-600 whitespace-nowrap">
                        {formatTanggalLengkap(item.createdAt)}
                      </td>

                      <td className="p-3 text-slate-600">
                        <p className="text-xs text-slate-900 font-medium">{item.note || '-'}</p>
                        <span className="text-[10px] text-slate-400">Oleh: {item.author || 'Sistem'}</span>
                      </td>

                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDownload(item.filename)}
                            className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Unduh file backup ini ke komputer"
                          >
                            <FileDown className="w-4 h-4" />
                          </button>

                          {hasRole('admin', 'direktur') && (
                            <button
                              type="button"
                              onClick={() => {
                                setRestoreTarget(item);
                                setConfirmInput('');
                              }}
                              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1"
                              title="Pulihkan database dari snapshot ini"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Pulihkan
                            </button>
                          )}

                          {hasRole('admin', 'direktur') && (
                            <button
                              type="button"
                              onClick={() => handleDeleteBackup(item.filename)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Hapus file backup"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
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

      {/* Panduan Kepatuhan & SOP Cadangan Data BUMDesa */}
      <div className="bg-gradient-to-r from-emerald-900 to-slate-900 text-white p-6 rounded-3xl shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-6 h-6 text-emerald-400" />
          <h4 className="font-bold text-base">Standar Operasional Prosedur (SOP) Cadangan Data Desa</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300">
          <div className="p-4 bg-white/10 rounded-2xl border border-white/10 space-y-1.5">
            <h5 className="font-bold text-white flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">1</span>
              Cadangan Harian Otomatis
            </h5>
            <p className="text-slate-300/90 leading-relaxed">
              Setiap kali sebelum pemulihan dilakukan, sistem otomatis membuat safety snapshot sehingga data desa terlindung dari risiko human error.
            </p>
          </div>

          <div className="p-4 bg-white/10 rounded-2xl border border-white/10 space-y-1.5">
            <h5 className="font-bold text-white flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">2</span>
              Aturan 3-2-1 Media Simpan
            </h5>
            <p className="text-slate-300/90 leading-relaxed">
              Unduh file backup ke flashdisk eksternal bendahara setiap akhir pekan untuk memastikan data tetap tersedia walau perangkat lokal rusak.
            </p>
          </div>

          <div className="p-4 bg-white/10 rounded-2xl border border-white/10 space-y-1.5">
            <h5 className="font-bold text-white flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">3</span>
              Kepatuhan PP No. 11/2021
            </h5>
            <p className="text-slate-300/90 leading-relaxed">
              Seluruh rekam jejak keuangan dan buku kas BUMDesa wajib dapat diaudit secara independen oleh BPD dan Inspektorat Daerah.
            </p>
          </div>
        </div>
      </div>

      {/* MODAL KONFIRMASI RESTORE (PEMULIHAN DATA) */}
      {restoreTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-rose-100 flex items-center justify-between bg-rose-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-600 text-white">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Konfirmasi Pemulihan Database</h3>
                  <p className="text-xs text-rose-700">Tindakan ini akan menggantikan data aktif saat ini</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setRestoreTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <p className="text-slate-500 font-medium">Target file pemulihan:</p>
                <p className="font-mono font-bold text-slate-900 text-sm">{restoreTarget.filename}</p>
                <p className="text-slate-500 text-[11px]">
                  Ukuran: {restoreTarget.sizeFormatted} • Format: {restoreTarget.type.toUpperCase()} • Tanggal: {formatTanggalLengkap(restoreTarget.createdAt)}
                </p>
              </div>

              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 space-y-1.5">
                <p className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-700" /> Pengaman Otomatis Aktif
                </p>
                <p className="text-[11px] leading-relaxed">
                  Sebelum proses pemulihan berjalan, sistem secara otomatis akan menyimpan <strong>Safety Snapshot</strong> dari database aktif saat ini. Anda dapat membatalkan atau kembali ke snapshot pengaman tersebut kapan saja.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800">
                  Ketik kata <span className="font-mono text-rose-600 font-black">PULIHKAN</span> untuk konfirmasi:
                </label>
                <input
                  type="text"
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  placeholder="Ketik PULIHKAN di sini"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 font-bold text-center tracking-wider text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isRestoring}
                  onClick={() => setRestoreTarget(null)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={confirmInput.trim().toUpperCase() !== 'PULIHKAN' || isRestoring}
                  onClick={handleExecuteRestore}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white rounded-xl font-bold shadow-sm transition-all inline-flex items-center gap-1.5"
                >
                  <RotateCcw className={`w-4 h-4 ${isRestoring ? 'animate-spin' : ''}`} />
                  {isRestoring ? 'Memulihkan Data...' : 'Konfirmasi Pulihkan Data'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
