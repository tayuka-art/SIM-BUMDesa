import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { AuditLog } from '../../types';
import { formatTanggal } from '../../utils/formatters';
import { ShieldAlert, Search, Filter, Clock } from 'lucide-react';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [selectedAction, setSelectedAction] = useState('');
  const [loading, setLoading] = useState(true);

  const {
    currentPage,
    setCurrentPage,
    paginatedItems: paginatedLogs,
    totalItems,
    pageSize
  } = usePagination(logs, 50);

  useEffect(() => {
    async function loadLogs() {
      try {
        setLoading(true);
        const params = selectedAction ? `?action=${selectedAction}&limit=500` : '?limit=500';
        const res = await api.get(`/audit${params}`);
        setLogs(res.logs || []);
        setActions(res.actions || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadLogs();
  }, [selectedAction]);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-slate-100 text-slate-800 border border-slate-200">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Jejak Audit & Kepatuhan Sistem</h2>
            <p className="text-xs text-slate-500">
              Log aktivitas seluruh pengguna: login, posting jurnal, penerimaan kas, persetujuan laporan, dan perubahan data.
            </p>
          </div>
        </div>

        <select
          value={selectedAction}
          onChange={(e) => setSelectedAction(e.target.value)}
          className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-500 font-semibold self-start sm:self-auto"
        >
          <option value="">Semua Jenis Aksi</option>
          {actions.map((act) => (
            <option key={act} value={act}>{act}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Waktu Kejadian</th>
                <th className="py-3 px-4">Pelaku (Pengguna)</th>
                <th className="py-3 px-4">Peran (Role)</th>
                <th className="py-3 px-4 text-center">Jenis Tindakan</th>
                <th className="py-3 px-4">Rincian Perubahan & Log Aktivitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                    {formatTanggal(log.occurred_at)}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900">
                    {log.actorName || log.actorUsername || 'Sistem'}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {log.actorRole || 'Administrator'}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700 font-medium">
                    {log.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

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
