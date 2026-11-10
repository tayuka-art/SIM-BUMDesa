import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { CalkNote } from '../../types';
import { formatRupiah, formatTanggal } from '../../utils/formatters';
import { FileText, Edit3, Printer, ShieldCheck, CheckCircle2, Save, X, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ReportHeader } from '../../components/common/ReportHeader';
import { ReportSignatures } from '../../components/common/ReportSignatures';

export function CalkPage() {
  const [data, setData] = useState<any>(null);
  const [notes, setNotes] = useState<CalkNote[]>([]);
  const [editingNote, setEditingNote] = useState<CalkNote | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNarrative, setEditNarrative] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const { user } = useAuth();
  const { success, error } = useToast();

  const loadCalk = async () => {
    try {
      setLoading(true);
      const res = await api.get('/calk');
      setData(res);
      setNotes(res.notes || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCalk();
  }, []);

  const handleStartEdit = (note: CalkNote) => {
    setEditingNote(note);
    setEditTitle(note.title);
    setEditNarrative(note.narrative);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNote) return;

    setIsSaving(true);
    try {
      await api.put(`/calk/notes/${editingNote.id}`, {
        title: editTitle,
        narrative: editNarrative
      });
      success('Catatan pengungkapan CALK berhasil diperbarui');
      setEditingNote(null);
      loadCalk();
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan catatan');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-500">Memuat Dokumen CALK BUMDesa...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header (Hidden on Print) */}
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Catatan atas Laporan Keuangan (CALK)</h2>
            <p className="text-xs text-slate-500">
              Dokumen Pengungkapan Wajib BUMDesa Terintegrasi Data Akuntansi sesuai PP No. 11/2021 & SAK Entitas Privat.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold self-start sm:self-auto"
          >
            <Printer className="w-4 h-4" /> Cetak Naskah CALK
          </button>
        </div>
      </div>

      {/* CALK Formal Document */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-12 max-w-4xl mx-auto space-y-8 text-slate-800 print-clean">
        {/* Cover / Title with Dual Logos */}
        <ReportHeader
          title="Catatan atas Laporan Keuangan (CALK)"
          subtitle="Dokumen Pengungkapan Wajib Akuntansi BUMDesa sesuai PP No. 11/2021 & SAK Entitas Privat"
          periodText="Tahun Buku 2026 (Periode yang Berakhir pada Tanggal 31 Oktober 2026)"
          attachmentNotice="Lampiran IV: Dokumen Akuntansi Pokok"
          version={data?.report?.version_number || 1}
          statusBadge="STATUS: LAPORAN DISAHKAN"
          org={data?.organization}
        />

        {/* Section Notes */}
        <div className="space-y-6 text-xs leading-relaxed">
          {notes.map((note) => (
            <div key={note.id} className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/90 space-y-2.5 relative group print:bg-transparent print:border-none print:p-0 print:border-b print:border-slate-200 print:pb-5 print-avoid-break">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono text-[10px] font-bold text-emerald-800 bg-emerald-100/60 px-2 py-0.5 rounded-md print:bg-transparent print:border-none print:p-0 print:font-extrabold">
                    {note.note_code}
                  </span>
                  <h4 className="text-sm font-bold text-slate-950 mt-1 uppercase tracking-wide">{note.title}</h4>
                </div>

                {['admin', 'bendahara', 'direktur'].includes(user?.role || '') && (
                  <button
                    onClick={() => handleStartEdit(note)}
                    className="no-print p-1.5 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                    title="Edit Narasi Pengungkapan"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Narrative Content */}
              <p className="text-slate-800 whitespace-pre-line text-justify leading-relaxed">
                {note.narrative}
              </p>

              {/* Linked Financial Values Table (if any) */}
              {note.values && note.values.length > 0 && (
                <div className="mt-3 pt-2 border-t border-slate-200 print:border-slate-400">
                  <p className="font-bold text-slate-900 text-[10px] mb-1.5 uppercase tracking-wider">
                    Rincian Pos Tersambung Buku Besar:
                  </p>
                  <table className="w-full text-xs bg-white rounded-xl border border-slate-200 overflow-hidden print:border-black">
                    <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-300 text-[10px] uppercase">
                      <tr>
                        <th className="py-2 px-3 text-left">Pos / Akun</th>
                        <th className="py-2 px-3 text-right">Periode Berjalan (Rp)</th>
                        <th className="py-2 px-3 text-right">Periode Sebelumnya (Rp)</th>
                        <th className="py-2 px-3 text-left">Catatan Penjelasan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                      {note.values.map((v) => (
                        <tr key={v.id}>
                          <td className="py-2 px-3 font-semibold text-slate-900">{v.label}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-950">
                            {formatRupiah(v.current_period_val)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-600">
                            {formatRupiah(v.prev_period_val)}
                          </td>
                          <td className="py-2 px-3 text-slate-500">{v.notes || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Legal Signatures Section */}
        <ReportSignatures
          directorName={data?.report?.signed_by_director || data?.organization?.director_name}
          treasurerName={data?.report?.signed_by_treasurer || data?.organization?.treasurer_name}
          org={data?.organization}
        />
      </div>

      {/* Edit Note Modal */}
      {editingNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm">Edit Catatan Pengungkapan CALK</h3>
              <button onClick={() => setEditingNote(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Judul Catatan</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Narasi Uraian Pengungkapan</label>
                <textarea
                  rows={6}
                  required
                  value={editNarrative}
                  onChange={(e) => setEditNarrative(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl leading-relaxed"
                />
              </div>

              <div className="pt-2 flex gap-2 justify-end">
                <button type="button" onClick={() => setEditingNote(null)} className="px-4 py-2 text-slate-600">Batal</button>
                <button type="submit" disabled={isSaving} className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold">
                  {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
