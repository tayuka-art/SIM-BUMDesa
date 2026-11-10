import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { formatTanggal, getStatusBadgeClass } from '../../utils/formatters';
import { CheckSquare, Check, X, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

export function ApprovalsPage() {
  const [approvals, setApprovals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { success, error } = useToast();

  const {
    currentPage,
    setCurrentPage,
    paginatedItems: paginatedApprovals,
    totalItems,
    pageSize
  } = usePagination(approvals, 50);

  const loadApprovals = async () => {
    try {
      setLoading(true);
      const res = await api.get('/approvals');
      setApprovals(res.approvals || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApprovals();
  }, []);

  const handleDecision = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      const res = await api.post(`/approvals/${id}/decide`, { decision });
      success(res.message);
      loadApprovals();
    } catch (err: any) {
      error(err.message || 'Gagal memproses persetujuan');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
          <CheckSquare className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Alur Persetujuan Transaksi & Laporan</h2>
          <p className="text-xs text-slate-500">
            Pemisahan tugas (segregation of duties) untuk transaksi material, pengesahan laporan, dan pembatalan.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {approvals.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Tidak ada pengajuan persetujuan yang sedang menunggu.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Tanggal Pengajuan</th>
                  <th className="py-3 px-4">Tipe Pengajuan</th>
                  <th className="py-3 px-4">Diajukan Oleh</th>
                  <th className="py-3 px-4">Keterangan</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Aksi Keputusan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedApprovals.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-slate-600">{formatTanggal(a.requested_at)}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 capitalize">{a.entity_type.replace('_', ' ')}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{a.requestedByName}</td>
                    <td className="py-3 px-4 text-slate-600">{a.notes || 'Pengajuan persetujuan operasional'}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(a.status)}`}>
                        {a.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {a.status === 'pending' && ['admin', 'direktur'].includes(user?.role || '') ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleDecision(a.id, 'approved')}
                            className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                            title="Setujui"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDecision(a.id, 'rejected')}
                            className="p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg"
                            title="Tolak"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px] font-medium">Selesai Diputuskan</span>
                      )}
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
    </div>
  );
}
