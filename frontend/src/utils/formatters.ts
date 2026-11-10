export function formatRupiah(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(amount);
}

export function formatNumber(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) return '0';
  return new Intl.NumberFormat('id-ID').format(amount);
}

export function formatTanggal(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(d);
  } catch {
    return dateStr;
  }
}

export function formatTanggalLengkap(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(d);
  } catch {
    return dateStr;
  }
}

export function getStatusBadgeClass(status: string): string {
  switch (status.toLowerCase()) {
    case 'terisi':
    case 'lunas':
    case 'paid':
    case 'aktif':
    case 'posted':
    case 'approved':
    case 'finalized':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'menunggak':
    case 'overdue':
    case 'dibatalkan':
    case 'failed':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'tersedia':
    case 'perencanaan':
    case 'tebar':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'partial':
    case 'draft':
    case 'pemeliharaan':
    case 'tanam':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'reversed':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200';
  }
}
