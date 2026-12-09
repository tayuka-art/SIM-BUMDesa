// Override isi LPJ per periode (v1.4.2) — Bab III, V, XII, XIII.
//
// Prinsip: angka/teks yang tampil di LPJ bisa diubah manual lewat form di
// halaman LPJ. Override hanya menggantikan TAMPILAN untuk periode tersebut;
// jurnal, data operasional, dan laporan lain (Neraca, Laba Rugi, Arus Kas,
// CALK) TIDAK berubah. Menghapus override mengembalikan tampilan ke data
// sistem. Override ikut dihitung ke documentHash, jadi mengubah isi LPJ
// setelah disahkan membuat pengesahan berikutnya menjadi versi baru.
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../db/database';

export type LpjPeriod = { periodType: string; year: string; semester: string };

export type Overrides = Record<string, any>;

// Kunci yang boleh di-override. Daftar putih — kunci di luar ini ditolak.
export const OVERRIDE_KEYS = new Set([
  // Bab III — Ikhtisar Keuangan (angka kartu)
  'highlights.totalAset', 'highlights.asetLancar', 'highlights.totalPendapatan',
  'highlights.labaBersih', 'highlights.pades',
  // Bab V — Analisa Kinerja (kartu pasar & pangan)
  'market.totalUnits', 'market.kios', 'market.los', 'market.lapak',
  'market.terisi', 'market.kosong', 'market.renovasi',
  'market.pedagang', 'market.retribusi',
  'food.kambing', 'food.kambingLahir', 'food.kolam', 'food.siklusTanam',
  'food.penjualanPanen', 'food.surplus',
  // Bab XII — Rencana Strategis (3 kartu: judul + teks)
  'rencana.card1Title', 'rencana.card1Text',
  'rencana.card2Title', 'rencana.card2Text',
  'rencana.card3Title', 'rencana.card3Text',
  // Bab XIII — Tabel risiko (array baris {kategori, dampak, mitigasi})
  'risiko.rows'
]);

const NUMBER_KEYS = new Set([
  'highlights.totalAset', 'highlights.asetLancar', 'highlights.totalPendapatan',
  'highlights.labaBersih', 'highlights.pades',
  'market.totalUnits', 'market.kios', 'market.los', 'market.lapak',
  'market.terisi', 'market.kosong', 'market.renovasi',
  'market.pedagang', 'market.retribusi',
  'food.kambing', 'food.kambingLahir', 'food.kolam', 'food.siklusTanam',
  'food.penjualanPanen', 'food.surplus'
]);

export interface RencanaCard { title: string; text: string; }
export interface RisikoRow { kategori: string; dampak: string; mitigasi: string; }

export function defaultRencanaCards(totalUnits: number): RencanaCard[] {
  return [
    {
      title: 'Target Pasar Digital',
      text: `Implementasi penuh tiket retribusi QRIS dan portal perpanjangan sewa online bagi ${totalUnits} pedagang pasar.`
    },
    {
      title: 'Ekspansi Bioflok & Padi',
      text: 'Penambahan 4 kolam bioflok nila merah dan sertifikasi organik beras sawah kas desa seluas 5 hektar.'
    },
    {
      title: 'Target Finansial & PADes',
      text: 'Pertumbuhan target omzet minimum 20% dan target setoran PADes ke RKUD sebesar Rp 30.000.000,00.'
    }
  ];
}

export function defaultRisikoRows(villageName: string): RisikoRow[] {
  return [
    {
      kategori: 'Risiko Operasional (Ternak & Tanaman)',
      dampak: 'Penyakit ternak kambing dan hama cuaca padi',
      mitigasi: 'Vaksinasi berkala bersama dokter hewan dinas, penerapan SOP sanitasi kandang, dan asuransi pertanian.'
    },
    {
      kategori: 'Risiko Pasar & Fluktuasi Harga',
      dampak: 'Penurunan harga jual lele dan gabah panen raya',
      mitigasi: `Perjanjian kemitraan serap beli langsung (offtaker) dengan pedagang kuliner Pasar Desa ${villageName}.`
    },
    {
      kategori: 'Risiko Kredit / Tunggakan Pedagang',
      dampak: 'Keterlambatan pembayaran sewa tempat usaha',
      mitigasi: 'Pemberlakuan kartu kontrol penagihan harian bertahap lunak dan pembatasan perpanjangan sewa otomatis.'
    },
    {
      kategori: 'Risiko Tata Kelola & Kepatuhan',
      dampak: 'Kelalaian pencatatan kas & selisih fisik kas',
      mitigasi: 'Rekonsiliasi harian kas register, penutupan buku jurnal double-entry, serta audit berkala BPD/Pengawas.'
    }
  ];
}

/** Ambil semua override untuk satu periode LPJ. */
export function getLpjOverrides(period: LpjPeriod): Overrides {
  try {
    const rows = query.all<any>(
      'SELECT field_key, value FROM lpj_content_overrides WHERE period_type = ? AND year = ? AND semester = ?',
      [period.periodType, period.year, period.semester]
    );
    const out: Overrides = {};
    for (const r of rows || []) {
      try {
        out[r.field_key] = JSON.parse(r.value);
      } catch (_) {
        out[r.field_key] = r.value;
      }
    }
    return out;
  } catch (_) {
    return {};
  }
}

/** Validasi peta override dari client. Mengembalikan pesan error atau null. */
export function validateLpjOverrides(input: unknown): string | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return 'Data override LPJ tidak valid.';
  }
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (!OVERRIDE_KEYS.has(key)) return `Kunci override tidak dikenal: ${key}.`;
    if (value === null || value === undefined) continue; // null = hapus override
    if (key === 'risiko.rows') {
      if (!Array.isArray(value)) return 'Baris tabel risiko harus berupa daftar.';
      if (value.length > 10) return 'Tabel risiko maksimal 10 baris.';
      for (const row of value as any[]) {
        if (!row || typeof row !== 'object') return 'Setiap baris risiko harus berisi kategori, dampak, dan mitigasi.';
        for (const f of ['kategori', 'dampak', 'mitigasi'] as const) {
          if (typeof row[f] !== 'string' || !row[f].trim()) return `Baris risiko: kolom ${f} tidak boleh kosong.`;
          if (row[f].length > 500) return `Baris risiko: kolom ${f} maksimal 500 karakter.`;
        }
      }
      continue;
    }
    if (NUMBER_KEYS.has(key)) {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0) return `Nilai ${key} harus angka 0 atau lebih.`;
      continue;
    }
    // Kunci teks (judul/teks kartu rencana)
    if (typeof value !== 'string' || !value.trim()) return `Nilai ${key} tidak boleh kosong.`;
    if (value.length > 1000) return `Nilai ${key} maksimal 1000 karakter.`;
  }
  return null;
}

/**
 * Simpan override. Nilai null/'' menghapus override (kembali ke data sistem).
 * Mengembalikan peta override yang tersisa untuk periode itu.
 */
export function saveLpjOverrides(period: LpjPeriod, input: Record<string, unknown>, updatedBy?: string): Overrides {
  for (const [key, value] of Object.entries(input)) {
    const empty =
      value === null || value === undefined ||
      (typeof value === 'string' && value.trim() === '');
    if (empty) {
      query.run(
        'DELETE FROM lpj_content_overrides WHERE period_type = ? AND year = ? AND semester = ? AND field_key = ?',
        [period.periodType, period.year, period.semester, key]
      );
      continue;
    }
    const stored = typeof value === 'string' ? JSON.stringify(value) : JSON.stringify(value);
    query.run(
      `INSERT INTO lpj_content_overrides (id, period_type, year, semester, field_key, value, updated_at, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'), ?)
       ON CONFLICT(period_type, year, semester, field_key) DO UPDATE SET
         value = excluded.value, updated_at = datetime('now'), updated_by = excluded.updated_by`,
      [uuidv4(), period.periodType, period.year, period.semester, key, stored, updatedBy || null]
    );
  }
  return getLpjOverrides(period);
}

/** Ambil angka override, atau nilai sistem bila tidak ada override. */
export function ovNum(overrides: Overrides, key: string, fallback: number): number {
  const v = overrides[key];
  if (v === null || v === undefined || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/** Ambil teks override, atau teks bawaan bila tidak ada override. */
export function ovText(overrides: Overrides, key: string, fallback: string): string {
  const v = overrides[key];
  if (typeof v === 'string' && v.trim()) return v;
  return fallback;
}
