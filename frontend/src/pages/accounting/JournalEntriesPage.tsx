import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { InfoButton } from '../../components/common/InfoButton';
import { JournalEntry, ChartOfAccount, BusinessUnit, JournalTemplate } from '../../types';
import { formatRupiah, formatTanggal, getStatusBadgeClass } from '../../utils/formatters';
import { 
  BookOpen, 
  Plus, 
  Search, 
  Filter, 
  RotateCcw, 
  AlertTriangle, 
  CheckCircle2, 
  X, 
  Trash2, 
  Bookmark, 
  BookmarkPlus, 
  Sparkles, 
  ChevronDown, 
  ChevronUp, 
  Calendar,
  Pencil,
  Settings,
  Paperclip,
  Upload,
  FileText,
  Eye
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

export function JournalEntriesPage() {
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [accounts, setAccounts] = useState<ChartOfAccount[]>([]);
  const [businessUnits, setBusinessUnits] = useState<BusinessUnit[]>([]);
  const [templates, setTemplates] = useState<JournalTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSaveTemplateModal, setShowSaveTemplateModal] = useState(false);
  const [showReverseModal, setShowReverseModal] = useState<JournalEntry | null>(null);
  const [reverseReason, setReverseReason] = useState('');
  const [loading, setLoading] = useState(true);

  // Compact list & expansion state
  const [expandedJournalIds, setExpandedJournalIds] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('');

  // New Journal Form state
  const [journalDate, setJournalDate] = useState(new Date().toISOString().split('T')[0]);
  const [unitId, setUnitId] = useState('');
  const [description, setDescription] = useState('');
  const [lines, setLines] = useState<any[]>([
    { account_id: '', description: '', debit: 0, credit: 0 },
    { account_id: '', description: '', debit: 0, credit: 0 }
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Template Form State
  const [templateName, setTemplateName] = useState('');
  const [saveWithNominal, setSaveWithNominal] = useState(true);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);

  // Template Management States (Edit & Manage)
  const [showManageTemplatesModal, setShowManageTemplatesModal] = useState(false);
  const [templateSearchTerm, setTemplateSearchTerm] = useState('');
  const [editingTemplate, setEditingTemplate] = useState<JournalTemplate | null>(null);
  const [isCreatingNewTemplate, setIsCreatingNewTemplate] = useState(false);
  const [templateEditForm, setTemplateEditForm] = useState<{
    name: string;
    business_unit_id: string;
    description: string;
    lines: Array<{
      account_id: string;
      description: string;
      debit: number;
      credit: number;
    }>;
  }>({
    name: '',
    business_unit_id: '',
    description: '',
    lines: [
      { account_id: '', description: '', debit: 0, credit: 0 },
      { account_id: '', description: '', debit: 0, credit: 0 }
    ]
  });
  const [isSubmittingTemplateEdit, setIsSubmittingTemplateEdit] = useState(false);

  const { success, error } = useToast();
  const { user } = useAuth();

  // Bukti transaksi (struk/kuitansi) — v1.4.3
  const ATTACH_ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  const ATTACH_MAX_BYTES = 5 * 1024 * 1024;
  const ATTACH_MAX_PER_JOURNAL = 5;
  const canUploadProof = ['admin', 'bendahara', 'direktur'].includes(user?.role || '');
  const canDeleteProof = ['admin', 'bendahara', 'direktur'].includes(user?.role || '');
  type PendingAttachment = { key: string; file: File; dataUrl: string; description: string };
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);
  const [attachmentsByJournal, setAttachmentsByJournal] = useState<Record<string, any[]>>({});
  const [thumbUrls, setThumbUrls] = useState<Record<string, string>>({});
  const [detailUploadFile, setDetailUploadFile] = useState<File | null>(null);
  const [detailUploadDesc, setDetailUploadDesc] = useState('');
  const [detailUploadingId, setDetailUploadingId] = useState<string | null>(null);
  const [previewAtt, setPreviewAtt] = useState<{ journalId: string; att: any; url: string } | null>(null);

  const readFileAsDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = () => reject(new Error('Gagal membaca file'));
      r.readAsDataURL(file);
    });

  const formatFileSize = (bytes: number) =>
    bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  const fetchAttachmentBlob = async (journalId: string, attId: string) => {
    const token = localStorage.getItem('bumdesa_token');
    const res = await fetch(`/api/accounting/journals/${journalId}/attachments/${attId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (!res.ok) throw new Error('Gagal memuat bukti transaksi');
    return await res.blob();
  };

  const loadAttachments = async (journalId: string) => {
    try {
      const res = await api.get(`/accounting/journals/${journalId}/attachments`);
      const list = res.attachments || [];
      setAttachmentsByJournal((p) => ({ ...p, [journalId]: list }));
      for (const att of list) {
        if (att.mime_type && att.mime_type.startsWith('image/') && !thumbUrls[att.id]) {
          try {
            const blob = await fetchAttachmentBlob(journalId, att.id);
            const url = URL.createObjectURL(blob);
            setThumbUrls((p) => ({ ...p, [att.id]: url }));
          } catch (_) { /* pratinjau gagal: tetap tampil sebagai file */ }
        }
      }
    } catch (_) { /* abaikan: bukti bersifat pelengkap */ }
  };

  const handlePreviewAttachment = async (journalId: string, att: any) => {
    try {
      const url = thumbUrls[att.id] || URL.createObjectURL(await fetchAttachmentBlob(journalId, att.id));
      if (att.mime_type === 'application/pdf') {
        window.open(url, '_blank');
      } else {
        setPreviewAtt({ journalId, att, url });
      }
    } catch (err: any) {
      error(err.message || 'Gagal membuka bukti transaksi');
    }
  };

  const handleDeleteAttachment = async (journalId: string, att: any) => {
    if (!window.confirm(`Hapus bukti "${att.file_name}" dari jurnal ini?`)) return;
    try {
      await api.delete(`/accounting/journals/${journalId}/attachments/${att.id}`);
      success('Bukti transaksi berhasil dihapus.');
      loadAttachments(journalId);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal menghapus bukti transaksi');
    }
  };

  const handleDetailUpload = async (journalId: string) => {
    if (!detailUploadFile) return;
    setDetailUploadingId(journalId);
    try {
      const dataUrl = await readFileAsDataUrl(detailUploadFile);
      await api.post(`/accounting/journals/${journalId}/attachments`, {
        fileName: detailUploadFile.name,
        mimeType: detailUploadFile.type,
        fileData: dataUrl,
        description: detailUploadDesc
      });
      success('Bukti transaksi berhasil diunggah.');
      setDetailUploadFile(null);
      setDetailUploadDesc('');
      loadAttachments(journalId);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal mengunggah bukti transaksi');
    } finally {
      setDetailUploadingId(null);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedJournalIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
        if (!attachmentsByJournal[id]) loadAttachments(id);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    setExpandedJournalIds(new Set(filteredJournals.map((j) => j.id)));
    filteredJournals.forEach((j) => { if (!attachmentsByJournal[j.id]) loadAttachments(j.id); });
  };

  const handleCollapseAll = () => {
    setExpandedJournalIds(new Set());
  };

  const filteredJournals = journals.filter((j) => {
    const matchesSearch =
      !searchTerm ||
      j.journal_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (j.businessUnitName && j.businessUnitName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      j.lines?.some(
        (l) =>
          l.accountCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          l.accountName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          l.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );

    const matchesUnit = !selectedUnitFilter || j.business_unit_id === selectedUnitFilter;

    return matchesSearch && matchesUnit;
  });

  const {
    currentPage,
    setCurrentPage,
    paginatedItems: paginatedJournals,
    totalItems,
    pageSize
  } = usePagination(filteredJournals, 50);

  const loadData = async () => {
    try {
      setLoading(true);
      const [jRes, cRes, oRes, tRes] = await Promise.all([
        api.get('/accounting/journals'),
        api.get('/accounting/coa'),
        api.get('/organization'),
        api.get('/accounting/templates')
      ]);
      setJournals(jRes.entries || []);
      setAccounts(cRes.accounts || []);
      setBusinessUnits(oRes.businessUnits || []);
      setTemplates(tRes.templates || []);
      if (oRes.businessUnits?.length > 0 && !unitId) {
        setUnitId(oRes.businessUnits[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute live debits and credits in the modal
  const totalDebit = lines.reduce((acc, l) => acc + (Number(l.debit) || 0), 0);
  const totalCredit = lines.reduce((acc, l) => acc + (Number(l.credit) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0;

  const handleAddLine = () => {
    setLines([...lines, { account_id: '', description: '', debit: 0, credit: 0 }]);
  };

  const handleRemoveLine = (idx: number) => {
    if (lines.length <= 2) {
      error('Minimal 2 baris akun debit dan kredit');
      return;
    }
    setLines(lines.filter((_, i) => i !== idx));
  };

  const handleLineChange = (index: number, field: string, val: any) => {
    const updated = [...lines];
    updated[index] = { ...updated[index], [field]: val };
    setLines(updated);
  };

  const handleApplyTemplate = (tplId: string) => {
    setSelectedTemplateId(tplId);
    if (!tplId) return;

    const tpl = templates.find((t) => t.id === tplId);
    if (!tpl) return;

    if (tpl.business_unit_id) {
      setUnitId(tpl.business_unit_id);
    }
    if (tpl.description) {
      setDescription(tpl.description);
    }
    if (Array.isArray(tpl.lines) && tpl.lines.length >= 2) {
      setLines(
        tpl.lines.map((l) => ({
          account_id: l.account_id || '',
          description: l.description || '',
          debit: Number(l.debit || 0),
          credit: Number(l.credit || 0),
          business_unit_id: l.business_unit_id || tpl.business_unit_id || ''
        }))
      );
    }
    success(`Template "${tpl.name}" berhasil diterapkan!`);
  };

  const handleOpenSaveTemplate = () => {
    if (lines.length < 2) {
      error('Minimal 2 baris akun diperlukan untuk membuat template');
      return;
    }
    if (lines.some((l) => !l.account_id)) {
      error('Pilih akun untuk seluruh baris terlebih dahulu sebelum menyimpan template');
      return;
    }

    setTemplateName(description ? `Template ${description}` : '');
    setShowSaveTemplateModal(true);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateName.trim()) {
      error('Nama template wajib diisi');
      return;
    }

    setIsSavingTemplate(true);
    try {
      const preparedLines = lines.map((l) => ({
        account_id: l.account_id,
        description: l.description || '',
        debit: saveWithNominal ? Number(l.debit || 0) : 0,
        credit: saveWithNominal ? Number(l.credit || 0) : 0,
        business_unit_id: l.business_unit_id || unitId
      }));

      const res = await api.post('/accounting/templates', {
        name: templateName.trim(),
        business_unit_id: unitId,
        description: description.trim(),
        lines: preparedLines
      });

      success(res.message || 'Template transaksi berhasil disimpan!');
      setShowSaveTemplateModal(false);
      setTemplateName('');

      // Refresh templates
      const tRes = await api.get('/accounting/templates');
      setTemplates(tRes.templates || []);
      if (res.template?.id) {
        setSelectedTemplateId(res.template.id);
      }
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan template transaksi');
    } finally {
      setIsSavingTemplate(false);
    }
  };

  const handleDeleteTemplate = async (tplId: string) => {
    const tpl = templates.find((t) => t.id === tplId);
    if (!tpl) return;
    if (!window.confirm(`Yakin ingin menghapus template "${tpl.name}"?`)) return;

    try {
      const res = await api.delete(`/accounting/templates/${tplId}`);
      success(res.message || 'Template berhasil dihapus');
      if (selectedTemplateId === tplId) {
        setSelectedTemplateId('');
      }
      const tRes = await api.get('/accounting/templates');
      setTemplates(tRes.templates || []);
    } catch (err: any) {
      error(err.message || 'Gagal menghapus template');
    }
  };

  const handleOpenEditTemplate = (tplOrId: JournalTemplate | string) => {
    const tpl = typeof tplOrId === 'string' ? templates.find((t) => t.id === tplOrId) : tplOrId;
    if (!tpl) return;
    setEditingTemplate(tpl);
    setIsCreatingNewTemplate(false);
    setTemplateEditForm({
      name: tpl.name,
      business_unit_id: tpl.business_unit_id || '',
      description: tpl.description || '',
      lines: Array.isArray(tpl.lines) && tpl.lines.length >= 2
        ? tpl.lines.map((l) => ({
            account_id: l.account_id || '',
            description: l.description || '',
            debit: Number(l.debit || 0),
            credit: Number(l.credit || 0)
          }))
        : [
            { account_id: '', description: '', debit: 0, credit: 0 },
            { account_id: '', description: '', debit: 0, credit: 0 }
          ]
    });
  };

  const handleOpenCreateTemplateFromManager = () => {
    setEditingTemplate(null);
    setIsCreatingNewTemplate(true);
    setTemplateEditForm({
      name: '',
      business_unit_id: unitId || '',
      description: '',
      lines: [
        { account_id: '', description: '', debit: 0, credit: 0 },
        { account_id: '', description: '', debit: 0, credit: 0 }
      ]
    });
  };

  const handleTemplateLineChange = (idx: number, field: string, val: any) => {
    const updated = [...templateEditForm.lines];
    updated[idx] = { ...updated[idx], [field]: val };
    setTemplateEditForm((prev) => ({ ...prev, lines: updated }));
  };

  const handleAddTemplateLine = () => {
    setTemplateEditForm((prev) => ({
      ...prev,
      lines: [...prev.lines, { account_id: '', description: '', debit: 0, credit: 0 }]
    }));
  };

  const handleRemoveTemplateLine = (idx: number) => {
    if (templateEditForm.lines.length <= 2) {
      error('Minimal 2 baris akun diperlukan untuk template jurnal');
      return;
    }
    setTemplateEditForm((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== idx)
    }));
  };

  const handleSaveEditedTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateEditForm.name.trim()) {
      error('Nama template transaksi wajib diisi');
      return;
    }
    if (templateEditForm.lines.length < 2) {
      error('Template harus memiliki minimal 2 baris akun');
      return;
    }
    if (templateEditForm.lines.some((l) => !l.account_id)) {
      error('Pilih akun untuk seluruh baris template terlebih dahulu');
      return;
    }

    try {
      setIsSubmittingTemplateEdit(true);
      const payload = {
        name: templateEditForm.name.trim(),
        business_unit_id: templateEditForm.business_unit_id || null,
        description: templateEditForm.description.trim(),
        lines: templateEditForm.lines.map((l) => ({
          account_id: l.account_id,
          description: l.description || '',
          debit: Number(l.debit || 0),
          credit: Number(l.credit || 0)
        }))
      };

      if (isCreatingNewTemplate) {
        const res = await api.post('/accounting/templates', payload);
        success(res.message || 'Template baru berhasil disimpan');
      } else if (editingTemplate) {
        const res = await api.put(`/accounting/templates/${editingTemplate.id}`, payload);
        success(res.message || 'Template transaksi berhasil diperbarui');
      }

      setEditingTemplate(null);
      setIsCreatingNewTemplate(false);

      // Refresh templates
      const tRes = await api.get('/accounting/templates');
      setTemplates(tRes.templates || []);
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan perubahan template');
    } finally {
      setIsSubmittingTemplateEdit(false);
    }
  };

  const handleApplyTemplateAndOpen = (tplId: string) => {
    handleApplyTemplate(tplId);
    setShowManageTemplatesModal(false);
    setShowAddModal(true);
  };

  const handleCreateJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitId || !description || lines.some(l => !l.account_id)) {
      error('Pilih unit usaha, isi keterangan, dan tentukan akun untuk semua baris');
      return;
    }
    if (!isBalanced) {
      error('Jurnal belum seimbang! Total Debit harus sama dengan Total Kredit');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post('/accounting/journals', {
        business_unit_id: unitId,
        journal_date: journalDate,
        description,
        lines,
        idempotency_key: `ju-${Date.now()}`
      });
      // Unggah bukti transaksi yang dipilih saat isi jurnal (opsional).
      let failedProofs = 0;
      for (const p of pendingAttachments) {
        try {
          await api.post(`/accounting/journals/${res.journalId}/attachments`, {
            fileName: p.file.name,
            mimeType: p.file.type,
            fileData: p.dataUrl,
            description: p.description
          });
        } catch (_) {
          failedProofs++;
        }
      }
      if (pendingAttachments.length > 0 && failedProofs === 0) {
        success(`Jurnal ${res.journalNumber} berhasil diposting seimbang! ${pendingAttachments.length} bukti transaksi ikut tersimpan.`);
      } else if (failedProofs > 0) {
        success(`Jurnal ${res.journalNumber} berhasil diposting, tetapi ${failedProofs} bukti gagal diunggah. Bukti bisa ditambahkan lagi dari detil jurnal.`);
      } else {
        success(`Jurnal ${res.journalNumber} berhasil diposting seimbang!`);
      }
      setShowAddModal(false);
      setDescription('');
      setPendingAttachments([]);
      setLines([
        { account_id: '', description: '', debit: 0, credit: 0 },
        { account_id: '', description: '', debit: 0, credit: 0 }
      ]);
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal memposting jurnal');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReverseJournal = async () => {
    if (!showReverseModal) return;
    setIsSubmitting(true);
    try {
      const res = await api.post(`/accounting/journals/${showReverseModal.id}/reverse`, {
        reason: reverseReason || 'Koreksi administratif'
      });
      success(res.message);
      setShowReverseModal(null);
      setReverseReason('');
      loadData();
    } catch (err: any) {
      error(err.message || 'Gagal membalik jurnal');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Jurnal Umum Ganda (Double-Entry)</h2>
            <p className="text-xs text-slate-500">
              Validasi ketat debit = kredit seimbang. Tidak boleh mutasi langsung; koreksi via Jurnal Pembalik (Reversal).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowManageTemplatesModal(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-xl text-xs font-bold transition-colors shadow-2xs"
            title="Kelola semua template transaksi jurnal berulang"
          >
            <Bookmark className="w-4 h-4 text-amber-600" />
            Template Transaksi ({templates.length})
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Tambah Jurnal Seimbang
          </button>
        </div>
      </div>

      {/* Search, Filter & Quick Toggle Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-1 flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari transaksi, nomor jurnal, uraian, atau akun..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="sm:w-56">
            <select
              value={selectedUnitFilter}
              onChange={(e) => setSelectedUnitFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Semua Unit Usaha</option>
              {businessUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} - {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Action Toggle Expand/Collapse All */}
        <div className="flex items-center gap-2 justify-end shrink-0">
          <button
            type="button"
            onClick={handleExpandAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold transition-colors"
            title="Buka seluruh rincian transaksi"
          >
            <ChevronDown className="w-3.5 h-3.5 text-blue-600" />
            Buka Semua
          </button>
          <button
            type="button"
            onClick={handleCollapseAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold transition-colors"
            title="Lipat seluruh rincian ke tampilan ringkas"
          >
            <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
            Tutup Semua
          </button>
        </div>
      </div>

      {/* Journals List (Ringkas & Expandable saat di-klik) */}
      <div className="space-y-3">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs text-xs text-slate-500">
            Memuat seluruh data jurnal umum...
          </div>
        ) : paginatedJournals.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h4 className="font-bold text-slate-700 text-sm">Tidak ada transaksi jurnal ditemukan</h4>
            <p className="text-xs text-slate-400 mt-1">
              {searchTerm || selectedUnitFilter
                ? 'Coba sesuaikan kata kunci pencarian atau filter unit usaha.'
                : 'Belum ada ayat jurnal yang dibukukan.'}
            </p>
          </div>
        ) : (
          paginatedJournals.map((j) => {
            const isExpanded = expandedJournalIds.has(j.id);
            return (
              <div
                key={j.id}
                className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden shadow-2xs hover:shadow-sm ${
                  isExpanded
                    ? 'border-blue-400 ring-1 ring-blue-400/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Baris Ringkas Utama (Clickable) */}
                <div
                  onClick={() => toggleExpand(j.id)}
                  className="p-4 cursor-pointer hover:bg-slate-50/70 transition-colors select-none"
                  role="button"
                  tabIndex={0}
                  aria-expanded={isExpanded}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleExpand(j.id);
                    }
                  }}
                >
                  {/* Baris 1: Tanggal, Info Meta, Total, Tombol Pembalik & Indikator Expand */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-2.5 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        {formatTanggal(j.journal_date)}
                      </span>
                      <span className="font-mono text-slate-600 font-semibold text-xs bg-slate-100 px-2 py-0.5 rounded-md">
                        {j.journal_number}
                      </span>
                      {j.businessUnitName && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium text-[11px]">
                          {j.businessUnitName}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(
                          j.status
                        )}`}
                      >
                        {j.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 sm:self-center self-start">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/80">
                        Total: <span className="text-blue-700">{formatRupiah(j.totalDebit)}</span>
                      </span>

                      {j.status === 'posted' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowReverseModal(j);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-50 hover:bg-purple-100 active:bg-purple-200 text-purple-700 border border-purple-200 rounded-lg text-xs font-bold transition-colors shadow-2xs"
                          title="Buat Jurnal Pembalik (Reversal)"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Pembalik
                        </button>
                      )}

                      <div className="flex items-center gap-1 text-slate-400 hover:text-blue-600 font-medium text-xs pl-1">
                        <span className="text-[11px] text-slate-500 hidden sm:inline">
                          {isExpanded ? 'Tutup detil' : 'Lihat detil'}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-blue-600" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Baris 2: Keterangan Transaksi & Info Jumlah Baris Akun */}
                  <div className="pt-2.5 flex items-start justify-between gap-3 text-xs">
                    <p className="font-medium text-slate-800 leading-relaxed text-xs sm:text-sm">
                      {j.description}
                    </p>
                    <span className="shrink-0 text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md font-mono">
                      {j.lines?.length || 0} akun
                    </span>
                    {(j.attachmentCount || 0) > 0 && (
                      <span className="shrink-0 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md font-semibold inline-flex items-center gap-1">
                        <Paperclip className="w-3 h-3" /> {j.attachmentCount} bukti
                      </span>
                    )}
                  </div>
                </div>

                {/* Bagian Detil Saat Diklik (Expandable) */}
                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/70 p-4 space-y-3 animate-in fade-in duration-150">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-700">Rincian Ayat Jurnal Berpasangan:</span>
                        <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Seimbang (Debit = Kredit)
                        </span>
                      </div>
                      {j.createdByName && (
                        <span className="text-slate-500 text-[11px]">
                          Dicatat oleh: <strong className="text-slate-700">{j.createdByName}</strong>
                        </span>
                      )}
                    </div>

                    {/* Tabel Rincian Akun Berpasangan */}
                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-100/75 text-slate-600 font-bold border-b border-slate-200 text-[11px]">
                          <tr>
                            <th className="py-2 px-3 w-12 text-center">No</th>
                            <th className="py-2 px-3">Kode Akun</th>
                            <th className="py-2 px-3">Nama Rekening / Akun</th>
                            <th className="py-2 px-3">Uraian Baris</th>
                            <th className="py-2 px-3 text-right">Debit (Rp)</th>
                            <th className="py-2 px-3 text-right">Kredit (Rp)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {j.lines?.map((line, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                              <td className="py-2.5 px-3 text-center text-slate-400 font-mono text-[11px]">
                                {idx + 1}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                                {line.accountCode || '-'}
                              </td>
                              <td className="py-2.5 px-3 text-slate-800 font-medium">
                                {line.accountName || '-'}
                              </td>
                              <td className="py-2.5 px-3 text-slate-600 italic">
                                {line.description || '-'}
                              </td>
                              <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                                {line.debit > 0 ? formatRupiah(line.debit) : '-'}
                              </td>
                              <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                                {line.credit > 0 ? formatRupiah(line.credit) : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900">
                          <tr>
                            <td colSpan={4} className="py-2.5 px-3 text-right text-xs">
                              Total Seimbang:
                            </td>
                            <td className="py-2.5 px-3 text-right text-blue-700 text-xs">
                              {formatRupiah(j.totalDebit)}
                            </td>
                            <td className="py-2.5 px-3 text-right text-blue-700 text-xs">
                              {formatRupiah(j.totalCredit)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    {/* Bukti Transaksi (Struk / Kuitansi) */}
                    <div className="rounded-xl border border-slate-200 bg-white shadow-2xs p-3 space-y-3">
                      <div className="flex items-center gap-2 text-xs">
                        <Paperclip className="w-4 h-4 text-slate-500" />
                        <span className="font-bold text-slate-700">Bukti Transaksi (Struk / Kuitansi)</span>
                        <span className="text-[11px] text-slate-500">
                          {(attachmentsByJournal[j.id] || []).length} file
                        </span>
                      </div>

                      {(attachmentsByJournal[j.id] || []).length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {attachmentsByJournal[j.id].map((att) => (
                            <div key={att.id} className="flex items-start gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                              {att.mime_type?.startsWith('image/') && thumbUrls[att.id] ? (
                                <img src={thumbUrls[att.id]} alt={att.file_name} className="w-14 h-14 object-cover rounded-lg border border-slate-200 shrink-0" />
                              ) : (
                                <div className="w-14 h-14 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                                  <FileText className="w-6 h-6 text-rose-600" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-slate-800 truncate text-xs">{att.file_name}</p>
                                <p className="text-[11px] text-slate-500">
                                  {formatFileSize(att.file_size)}
                                  {att.uploaded_by ? ` • ${att.uploaded_by}` : ''}
                                </p>
                                {att.description && (
                                  <p className="text-[11px] text-slate-600 italic truncate">{att.description}</p>
                                )}
                                <div className="flex items-center gap-2 mt-1">
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); handlePreviewAttachment(j.id, att); }}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline"
                                  >
                                    <Eye className="w-3.5 h-3.5" /> Lihat
                                  </button>
                                  {canDeleteProof && (
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); handleDeleteAttachment(j.id, att); }}
                                      className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" /> Hapus
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-500">Belum ada bukti transaksi untuk jurnal ini.</p>
                      )}

                      {canUploadProof && (attachmentsByJournal[j.id] || []).length < ATTACH_MAX_PER_JOURNAL && (
                        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center pt-1 border-t border-slate-100">
                          <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-700 cursor-pointer transition-colors shrink-0">
                            <Upload className="w-4 h-4 text-slate-500" />
                            {detailUploadFile ? detailUploadFile.name : 'Pilih File Bukti'}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,application/pdf"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (!f) return;
                                if (!ATTACH_ALLOWED.includes(f.type)) { error('Jenis file harus JPG, PNG, WebP, atau PDF.'); return; }
                                if (f.size > ATTACH_MAX_BYTES) { error('Ukuran file maksimal 5 MB.'); return; }
                                setDetailUploadFile(f);
                              }}
                            />
                          </label>
                          <input
                            type="text"
                            placeholder="Keterangan bukti (opsional)"
                            value={detailUploadDesc}
                            onChange={(e) => setDetailUploadDesc(e.target.value)}
                            className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                          />
                          <button
                            type="button"
                            disabled={!detailUploadFile || detailUploadingId === j.id}
                            onClick={(e) => { e.stopPropagation(); handleDetailUpload(j.id); }}
                            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold disabled:opacity-40 shrink-0"
                          >
                            {detailUploadingId === j.id ? 'Mengunggah...' : 'Unggah Bukti'}
                          </button>
                        </div>
                      )}
                      {canUploadProof && (attachmentsByJournal[j.id] || []).length >= ATTACH_MAX_PER_JOURNAL && (
                        <p className="text-[11px] text-amber-700 pt-1 border-t border-slate-100">
                          Sudah mencapai batas {ATTACH_MAX_PER_JOURNAL} bukti per jurnal.
                        </p>
                      )}
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpand(j.id);
                        }}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 hover:underline"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                        Tutup Detil
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Pagination Controls */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>

      {/* Add Journal Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <div className="flex items-center gap-2"><h3 className="font-bold text-slate-900 text-sm sm:text-base">Pencatatan Jurnal Umum Baru</h3><InfoButton helpKey="form-jurnal" /></div>
                <p className="text-[11px] text-slate-500">Prinsip Berpasangan: Total Debit harus sama dengan Total Kredit</p>
              </div>
              <button onClick={() => setShowAddModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            <form onSubmit={handleCreateJournal} className="p-6 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              {/* Template Picker Banner */}
              <div className="p-3 bg-gradient-to-r from-blue-50/80 via-indigo-50/60 to-amber-50/60 rounded-xl border border-blue-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs">
                    <Bookmark className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 text-xs block flex items-center gap-1.5">
                      Gunakan Template Transaksi
                      <span className="px-1.5 py-0.2 rounded-md bg-blue-100 text-blue-700 text-[10px] font-semibold">
                        {templates.length} Tersedia
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Pilih template untuk mengisi otomatis akun, uraian, dan nominal
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto">
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => handleApplyTemplate(e.target.value)}
                    className="w-full sm:w-64 px-2.5 py-1.5 bg-white border border-blue-300 rounded-lg text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-400 focus:border-blue-500"
                  >
                    <option value="">-- Pilih Template Tersimpan --</option>
                    {templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.businessUnitCode ? `[${tpl.businessUnitCode}] ` : ''}{tpl.name}
                      </option>
                    ))}
                  </select>
                  {selectedTemplateId && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleOpenEditTemplate(selectedTemplateId)}
                        title="Edit template yang dipilih"
                        className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors border border-blue-200"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTemplate(selectedTemplateId)}
                        title="Hapus template yang dipilih"
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowManageTemplatesModal(true)}
                    title="Kelola semua template transaksi"
                    className="p-1.5 text-amber-700 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-colors border border-amber-300 flex items-center gap-1 font-semibold text-xs"
                  >
                    <Settings className="w-4 h-4" />
                    <span className="hidden sm:inline">Kelola</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tanggal Transaksi *</label>
                  <input
                    type="date"
                    required
                    value={journalDate}
                    onChange={(e) => setJournalDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit Usaha BUMDes *</label>
                  <select
                    value={unitId}
                    onChange={(e) => setUnitId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  >
                    {businessUnits.map((b) => (
                      <option key={b.id} value={b.id}>{b.code} - {b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Keterangan Transaksi *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Penerimaan pembayaran sewa kios bulan berjalan"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                />
              </div>

              {/* Journal Lines */}
              <div className="space-y-2 pt-2">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-slate-800">Rincian Baris Akun (Minimal 2)</h4>
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="text-xs text-blue-600 font-bold hover:underline"
                  >
                    + Tambah Baris
                  </button>
                </div>

                <div className="space-y-2">
                  {lines.map((line, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-5">
                        <select
                          required
                          value={line.account_id}
                          onChange={(e) => handleLineChange(idx, 'account_id', e.target.value)}
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                        >
                          <option value="">-- Pilih Akun --</option>
                          {accounts.map((a) => (
                            <option key={a.id} value={a.id}>{a.account_code} - {a.account_name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-3">
                        <input
                          type="number"
                          placeholder="Debit (Rp)"
                          value={line.debit || ''}
                          onChange={(e) => handleLineChange(idx, 'debit', Number(e.target.value))}
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-right font-semibold"
                        />
                      </div>

                      <div className="col-span-3">
                        <input
                          type="number"
                          placeholder="Kredit (Rp)"
                          value={line.credit || ''}
                          onChange={(e) => handleLineChange(idx, 'credit', Number(e.target.value))}
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-right font-semibold"
                        />
                      </div>

                      <div className="col-span-1 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(idx)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Balance Checker */}
              <div className={`p-4 rounded-xl border flex items-center justify-between text-xs font-bold ${
                isBalanced
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                  : 'bg-amber-50 text-amber-900 border-amber-300'
              }`}>
                <div>
                  <span>Total Debit: {formatRupiah(totalDebit)}</span>
                  <span className="mx-2">•</span>
                  <span>Total Kredit: {formatRupiah(totalCredit)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {isBalanced ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>SEIMBANG (OK)</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>SELISIH: {formatRupiah(Math.abs(totalDebit - totalCredit))}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Bukti Transaksi (Struk / Kuitansi) — opsional, saat isi jurnal */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-slate-500" />
                  <h4 className="font-bold text-slate-800">Bukti Transaksi (Struk / Kuitansi)</h4>
                  <span className="text-[10px] bg-slate-200 text-slate-600 font-bold px-2 py-0.5 rounded-full">Opsional</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Foto atau pindai struk/kuitansi transaksi ini. Bukti tersimpan bersama jurnal dan bisa dilihat
                  lagi dari detil jurnal. Maks. {ATTACH_MAX_PER_JOURNAL} file, masing-masing maks. 5 MB (JPG, PNG, WebP, atau PDF).
                </p>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-700 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-slate-500" />
                  Pilih File Bukti
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="hidden"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      e.target.value = '';
                      const room = ATTACH_MAX_PER_JOURNAL - pendingAttachments.length;
                      if (files.length > room) {
                        error(`Maksimal ${ATTACH_MAX_PER_JOURNAL} bukti per jurnal.`);
                      }
                      for (const f of files.slice(0, Math.max(0, room))) {
                        if (!ATTACH_ALLOWED.includes(f.type)) {
                          error(`"${f.name}" bukan JPG/PNG/WebP/PDF.`);
                          continue;
                        }
                        if (f.size > ATTACH_MAX_BYTES) {
                          error(`"${f.name}" lebih dari 5 MB.`);
                          continue;
                        }
                        try {
                          const dataUrl = await readFileAsDataUrl(f);
                          setPendingAttachments((p) => [...p, { key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, file: f, dataUrl, description: '' }]);
                        } catch (_) {
                          error(`Gagal membaca "${f.name}".`);
                        }
                      }
                    }}
                  />
                </label>
                {pendingAttachments.length > 0 && (
                  <div className="space-y-2">
                    {pendingAttachments.map((p) => (
                      <div key={p.key} className="flex items-start gap-2 p-2 bg-white rounded-xl border border-slate-200">
                        {p.file.type.startsWith('image/') ? (
                          <img src={p.dataUrl} alt={p.file.name} className="w-12 h-12 object-cover rounded-lg border border-slate-200 shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5 text-rose-600" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-800 truncate">{p.file.name}</p>
                          <p className="text-[11px] text-slate-500">{formatFileSize(p.file.size)}</p>
                          <input
                            type="text"
                            placeholder="Keterangan bukti (opsional, mis. Kuitansi pembelian pakan)"
                            value={p.description}
                            onChange={(e) => setPendingAttachments((arr) => arr.map((x) => x.key === p.key ? { ...x, description: e.target.value } : x))}
                            className="mt-1 w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium"
                          />
                        </div>
                        <button
                          type="button"
                          title="Hapus file ini"
                          onClick={() => setPendingAttachments((arr) => arr.filter((x) => x.key !== p.key))}
                          className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleOpenSaveTemplate}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-xl font-bold text-xs transition-colors shadow-xs"
                  title="Simpan susunan baris akun dan uraian transaksi ini sebagai template untuk digunakan kembali nanti"
                >
                  <BookmarkPlus className="w-4 h-4 text-amber-600" />
                  Simpan Sebagai Template
                </button>

                <div className="flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={!isBalanced || isSubmitting}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors disabled:opacity-40 shadow-sm"
                  >
                    {isSubmitting ? 'Memposting...' : 'Posting Jurnal Seimbang'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Save Template Modal */}
      {showSaveTemplateModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 text-xs">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-amber-50/70">
              <div className="flex items-center gap-2 text-amber-900">
                <div className="p-1.5 rounded-lg bg-amber-600 text-white shadow-xs">
                  <BookmarkPlus className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Simpan Sebagai Template</h4>
                  <p className="text-[11px] text-slate-500">Gunakan kembali pola transaksi ini kapan saja</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveTemplateModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="p-5 space-y-4">
              <p className="text-slate-600 leading-relaxed text-[11px]">
                Sistem akan menyimpan unit usaha, pola akun debit-kredit, dan keterangannya ke dalam daftar template sehingga pengisian transaksi berikutnya dapat dilakukan secara instan.
              </p>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Template Transaksi *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="Contoh: Penerimaan Sewa Kios Bulanan"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Unit Usaha Terpilih:</span>
                  <span className="font-bold text-slate-800">
                    {businessUnits.find((b) => b.id === unitId)?.name || 'Unit Terpilih'}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Jumlah Baris Akun:</span>
                  <span className="font-bold text-slate-800">{lines.length} Baris Akun</span>
                </div>

                <div className="pt-2 border-t border-slate-200">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveWithNominal}
                      onChange={(e) => setSaveWithNominal(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded text-amber-600 focus:ring-amber-400"
                    />
                    <span className="text-[11px] font-semibold text-slate-700">
                      Sertakan nominal Debit & Kredit saat ini ke dalam template
                    </span>
                  </label>
                  <p className="text-[10px] text-slate-400 pl-6 mt-0.5">
                    Jika tidak dicentang, nominal akan diatur Rp 0 sehingga Anda cukup memasukkan angka baru saat menggunakan template.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowSaveTemplateModal(false)}
                  className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingTemplate || !templateName.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold transition-colors disabled:opacity-40 shadow-sm"
                >
                  <Bookmark className="w-4 h-4" />
                  {isSavingTemplate ? 'Menyimpan...' : 'Simpan Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reversal Confirmation Modal */}
      {showReverseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 text-xs">
            <div className="flex items-center gap-3 text-purple-700 pb-3 border-b border-slate-100">
              <RotateCcw className="w-6 h-6" />
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Buat Jurnal Pembalik (Reversal)</h4>
                <p className="text-[11px] text-slate-500">{showReverseModal.journal_number}</p>
              </div>
            </div>

            <p className="text-slate-600 leading-relaxed">
              Sesuai kaidah akuntansi baku pada Blueprint, transaksi yang sudah diposting tidak boleh diubah atau dihapus secara langsung. 
              Sistem akan membuat <strong>Jurnal Pembalik</strong> baru yang membalik seluruh debit dan kredit.
            </p>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Alasan Koreksi / Pembalikan *</label>
              <input
                type="text"
                required
                placeholder="Contoh: Kesalahan nominal faktur, diganti nomor..."
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>

            <div className="pt-3 flex gap-2 justify-end">
              <button onClick={() => setShowReverseModal(null)} className="px-4 py-2 text-slate-600">Batal</button>
              <button
                onClick={handleReverseJournal}
                disabled={isSubmitting}
                className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl font-bold"
              >
                {isSubmitting ? 'Memproses...' : 'Konfirmasi Pembalikan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Kelola Semua Template Transaksi */}
      {showManageTemplatesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col border border-slate-200 overflow-hidden text-xs">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-50 text-amber-700 rounded-xl border border-amber-200">
                  <Bookmark className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">Kelola Template Transaksi Jurnal</h3>
                  <p className="text-[11px] text-slate-500">
                    Daftar pola transaksi rutin untuk pengisian jurnal umum secara otomatis dan konsisten.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowManageTemplatesModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-header: Search & Action */}
            <div className="p-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari nama template, unit, akun..."
                  value={templateSearchTerm}
                  onChange={(e) => setTemplateSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-amber-400"
                />
                {templateSearchTerm && (
                  <button
                    type="button"
                    onClick={() => setTemplateSearchTerm('')}
                    className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleOpenCreateTemplateFromManager}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" />
                Buat Template Baru
              </button>
            </div>

            {/* Template List */}
            <div className="p-5 overflow-y-auto space-y-3 flex-1 bg-slate-50/40">
              {templates.length === 0 ? (
                <div className="p-10 text-center bg-white rounded-xl border border-dashed border-slate-300">
                  <Bookmark className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="font-semibold text-slate-700">Belum ada template transaksi tersimpan</p>
                  <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                    Buat template baru untuk mempercepat pencatatan jurnal yang sering berulang.
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenCreateTemplateFromManager}
                    className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 text-white rounded-lg font-bold text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Buat Template Sekarang
                  </button>
                </div>
              ) : (
                templates
                  .filter((tpl) => {
                    if (!templateSearchTerm.trim()) return true;
                    const term = templateSearchTerm.toLowerCase();
                    return (
                      tpl.name.toLowerCase().includes(term) ||
                      (tpl.description && tpl.description.toLowerCase().includes(term)) ||
                      (tpl.businessUnitName && tpl.businessUnitName.toLowerCase().includes(term)) ||
                      (tpl.businessUnitCode && tpl.businessUnitCode.toLowerCase().includes(term)) ||
                      (tpl.lines &&
                        tpl.lines.some(
                          (l) =>
                            (l.accountName && l.accountName.toLowerCase().includes(term)) ||
                            (l.accountCode && l.accountCode.toLowerCase().includes(term))
                        ))
                    );
                  })
                  .map((tpl) => (
                    <div
                      key={tpl.id}
                      className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs hover:border-amber-300 transition-all space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">{tpl.name}</span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[10px] font-semibold">
                            {tpl.businessUnitCode ? tpl.businessUnitCode : 'Semua Unit'}
                          </span>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-1.5 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => handleApplyTemplateAndOpen(tpl.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition-colors"
                            title="Terapkan template ke form jurnal"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Gunakan</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditTemplate(tpl)}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-lg transition-colors"
                            title="Edit template transaksi"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTemplate(tpl.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 rounded-lg transition-colors"
                            title="Hapus template transaksi"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {tpl.description && (
                        <p className="text-[11px] text-slate-500 italic leading-relaxed">{tpl.description}</p>
                      )}

                      {/* Lines preview */}
                      <div className="pt-2 border-t border-slate-100">
                        <div className="flex flex-wrap gap-1.5">
                          {tpl.lines?.map((line, idx) => (
                            <span
                              key={idx}
                              className={`px-2 py-0.5 rounded text-[10px] font-mono flex items-center gap-1 border ${
                                Number(line.debit || 0) > 0
                                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                                  : Number(line.credit || 0) > 0
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              <strong className="font-bold">
                                {Number(line.debit || 0) > 0 ? '[Debit]' : Number(line.credit || 0) > 0 ? '[Kredit]' : '[Akun]'}
                              </strong>{' '}
                              {line.accountCode || ''} {line.accountName || line.account_id}
                              {Number(line.debit || 0) > 0 && ` (${formatRupiah(line.debit)})`}
                              {Number(line.credit || 0) > 0 && ` (${formatRupiah(line.credit)})`}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))
              )}
            </div>

            <div className="p-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setShowManageTemplatesModal(false)}
                className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg text-xs"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit / Buat Template Transaksi */}
      {(editingTemplate !== null || isCreatingNewTemplate) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col border border-slate-200 overflow-hidden text-xs">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 text-blue-700 rounded-xl border border-blue-200">
                  <Pencil className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    {isCreatingNewTemplate ? 'Buat Template Transaksi Baru' : `Edit Template: ${editingTemplate?.name}`}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Tentukan nama, unit usaha, dan susunan akun debit/kredit untuk template transaksi ini.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingTemplate(null);
                  setIsCreatingNewTemplate(false);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedTemplate} className="p-5 overflow-y-auto space-y-4 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Template Transaksi *
                  </label>
                  <input
                    type="text"
                    required
                    value={templateEditForm.name}
                    onChange={(e) => setTemplateEditForm({ ...templateEditForm, name: e.target.value })}
                    placeholder="Contoh: Pembayaran Listrik Pasar Desa"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Unit Usaha Terkait
                  </label>
                  <select
                    value={templateEditForm.business_unit_id}
                    onChange={(e) => setTemplateEditForm({ ...templateEditForm, business_unit_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 font-medium focus:bg-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Semua Unit Usaha / Konsolidasi</option>
                    {businessUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.code} - {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Uraian / Keterangan Default (Opsional)
                </label>
                <input
                  type="text"
                  value={templateEditForm.description}
                  onChange={(e) => setTemplateEditForm({ ...templateEditForm, description: e.target.value })}
                  placeholder="Keterangan standar saat template diterapkan"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Rincian Baris Akun Template */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800">
                    Susunan Ayat Jurnal Berpasangan (Minimal 2 Baris) *
                  </label>
                  <button
                    type="button"
                    onClick={handleAddTemplateLine}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Baris
                  </button>
                </div>

                <div className="space-y-2">
                  {templateEditForm.lines.map((l, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 relative"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-600 text-[11px]">Baris #{idx + 1}</span>
                        {templateEditForm.lines.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveTemplateLine(idx)}
                            className="text-slate-400 hover:text-rose-600 p-1"
                            title="Hapus baris ini"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Pilih Akun Rekening *</label>
                          <select
                            value={l.account_id}
                            onChange={(e) => handleTemplateLineChange(idx, 'account_id', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-400"
                            required
                          >
                            <option value="">-- Pilih Akun COA --</option>
                            {accounts.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.account_code} - {a.account_name} ({a.account_type.toUpperCase()})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Keterangan Baris</label>
                          <input
                            type="text"
                            placeholder="Opsional uraian baris"
                            value={l.description}
                            onChange={(e) => handleTemplateLineChange(idx, 'description', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-blue-400"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Nominal Debit (Rp)</label>
                          <input
                            type="number"
                            min="0"
                            value={l.debit || 0}
                            onChange={(e) => handleTemplateLineChange(idx, 'debit', Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-blue-400"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Nominal Kredit (Rp)</label>
                          <input
                            type="number"
                            min="0"
                            value={l.credit || 0}
                            onChange={(e) => handleTemplateLineChange(idx, 'credit', Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-blue-400"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Balance preview */}
                {(() => {
                  const deb = templateEditForm.lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
                  const kre = templateEditForm.lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
                  const isBal = deb === kre;
                  return (
                    <div className="p-3 bg-slate-100 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="text-slate-500">Total Debit: </span>
                        <strong className="text-blue-700">{formatRupiah(deb)}</strong>
                        <span className="mx-2 text-slate-300">|</span>
                        <span className="text-slate-500">Total Kredit: </span>
                        <strong className="text-blue-700">{formatRupiah(kre)}</strong>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isBal
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {isBal ? '✓ Nominal Seimbang' : '⚠ Belum Seimbang'}
                      </span>
                    </div>
                  );
                })()}
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingTemplate(null);
                    setIsCreatingNewTemplate(false);
                  }}
                  className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTemplateEdit}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-sm transition-colors flex items-center gap-1.5"
                >
                  {isSubmittingTemplateEdit ? 'Menyimpan...' : 'Simpan Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Pratinjau Bukti Transaksi (gambar) */}
      {previewAtt && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setPreviewAtt(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="min-w-0">
                <h3 className="font-bold text-slate-900 text-sm truncate">{previewAtt.att.file_name}</h3>
                <p className="text-[11px] text-slate-500">
                  {formatFileSize(previewAtt.att.file_size)}
                  {previewAtt.att.description ? ` • ${previewAtt.att.description}` : ''}
                </p>
              </div>
              <button onClick={() => setPreviewAtt(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="p-4 bg-slate-100 flex justify-center max-h-[75vh] overflow-auto">
              <img src={previewAtt.url} alt={previewAtt.att.file_name} className="max-w-full rounded-lg shadow" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
