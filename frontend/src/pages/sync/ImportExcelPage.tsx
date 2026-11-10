import React, { useState } from 'react';
import { api } from '../../services/api';
import { UploadCloud, Download, CheckCircle2, AlertTriangle, FileSpreadsheet, X, ArrowRight } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export function ImportExcelPage() {
  const [importType, setImportType] = useState<'merchants' | 'units'>('merchants');
  const [rawText, setRawText] = useState<string>('');
  const [previewResult, setPreviewResult] = useState<any | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const { success, error, warning } = useToast();

  const handleDownloadTemplate = () => {
    window.open(`/api/imports/templates/${importType}`, '_blank');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setRawText(text);
      parseAndPreview(text);
    };
    reader.readAsText(file);
  };

  const parseAndPreview = async (csvText: string) => {
    if (!csvText.trim()) return;

    const lines = csvText.trim().split('\n');
    if (lines.length < 2) {
      error('File CSV harus memiliki baris header dan minimal 1 baris data');
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    const rows = lines.slice(1).map(line => {
      // Simple CSV regex parse
      const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const obj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        obj[h] = values[idx] || '';
      });
      return obj;
    });

    setIsProcessing(true);
    try {
      const res = await api.post('/imports/preview', {
        type: importType,
        rows
      });
      setPreviewResult(res);
      if (res.summary.duplicateCount > 0) {
        warning(`Terdeteksi ${res.summary.duplicateCount} baris duplikat yang sudah ada di database`);
      }
    } catch (err: any) {
      error(err.message || 'Gagal memvalidasi file');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCommit = async () => {
    if (!previewResult) return;
    const validRows = previewResult.rows.filter((r: any) => r.isValid).map((r: any) => r.data);

    if (validRows.length === 0) {
      error('Tidak ada baris valid yang dapat diimpor');
      return;
    }

    setIsProcessing(true);
    try {
      const res = await api.post('/imports/commit', {
        type: importType,
        validRows
      });
      success(res.message);
      setPreviewResult(null);
      setRawText('');
    } catch (err: any) {
      error(err.message || 'Gagal mengimpor data');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Impor & Migrasi Data Excel / CSV</h2>
            <p className="text-xs text-slate-500">
              Unggah data massal pedagang atau tempat usaha dengan pratinjau langsung & deteksi duplikasi otomatis.
            </p>
          </div>
        </div>

        <button
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors self-start sm:self-auto border border-slate-200"
        >
          <Download className="w-4 h-4 text-slate-600" />
          Unduh Contoh Format CSV
        </button>
      </div>

      {/* Select Type and Upload Area */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-700">Pilih Data yang Akan Diimpor:</label>
          <div className="flex gap-2">
            <button
              onClick={() => { setImportType('merchants'); setPreviewResult(null); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                importType === 'merchants' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Pedagang Pasar
            </button>
            <button
              onClick={() => { setImportType('units'); setPreviewResult(null); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                importType === 'units' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Tempat Usaha (Kios/Lapak)
            </button>
          </div>
        </div>

        {/* Upload Dropzone */}
        <div className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-8 text-center transition-colors bg-slate-50/50">
          <FileSpreadsheet className="w-12 h-12 text-slate-400 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-800">
            Klik untuk memilih file CSV / Excel, atau tempelkan teks CSV di bawah
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Mendukung format .csv dengan pemisah koma (,)</p>

          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileUpload}
            className="hidden"
            id="csv-file-input"
          />
          <label
            htmlFor="csv-file-input"
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
          >
            Pilih File dari Komputer
          </label>
        </div>

        {/* Alternative: Paste CSV directly */}
        <div className="space-y-2 pt-2">
          <label className="block text-xs font-semibold text-slate-700">Atau Tempelkan Baris CSV Langsung:</label>
          <textarea
            rows={3}
            placeholder={`nama_lengkap,nik,telepon,alamat,jenis_usaha\nBpk. Sukirno,3302191203840001,081234567890,"RT 01/RW 02",sembako`}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500"
          />
          <button
            onClick={() => parseAndPreview(rawText)}
            disabled={!rawText.trim() || isProcessing}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition-colors disabled:opacity-40"
          >
            {isProcessing ? 'Memvalidasi...' : 'Periksa & Tampilkan Pratinjau'}
          </button>
        </div>
      </div>

      {/* Validation & Preview Result */}
      {previewResult && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Hasil Validasi & Deteksi Duplikasi</h3>
              <p className="text-xs text-slate-500">
                Total: {previewResult.summary.totalRows} baris •{' '}
                <span className="text-emerald-700 font-bold">{previewResult.summary.validCount} valid siap simpan</span> •{' '}
                <span className="text-amber-700 font-bold">{previewResult.summary.duplicateCount} duplikat</span>
              </p>
            </div>

            <button
              onClick={handleCommit}
              disabled={previewResult.summary.validCount === 0 || isProcessing}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold transition-colors shadow-md disabled:opacity-50 inline-flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isProcessing ? 'Mengimpor...' : `Simpan ${previewResult.summary.validCount} Data ke Sistem`}
            </button>
          </div>

          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="py-2.5 px-3">Baris #</th>
                  <th className="py-2.5 px-3">Data Input</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3">Keterangan / Deteksi Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewResult.rows.map((row: any) => (
                  <tr key={row.rowNumber} className={row.isValid ? 'bg-emerald-50/20' : 'bg-rose-50/30'}>
                    <td className="py-2 px-3 font-mono text-slate-500">#{row.rowNumber}</td>
                    <td className="py-2 px-3 font-mono text-[11px] text-slate-800">
                      {JSON.stringify(row.data)}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        row.isValid ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {row.isValid ? 'VALID' : row.isDuplicate ? 'DUPLIKAT' : 'ERROR'}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-[11px] text-rose-600">
                      {row.errors.length > 0 ? row.errors.join(', ') : 'Siap disimpan'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
