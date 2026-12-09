// Alokasi Sisa Hasil Usaha (SHU) — SATU sumber kebenaran untuk LPJ dan CALK.
// Persentase TIDAK lagi hardcoded: tersimpan di tabel shu_allocation_settings
// dan bisa diubah lewat Pengaturan BUMDesa (hanya admin/direktur).
// Bawaan (bila belum pernah diubah): PADes 35, Cadangan 20, Pengurus 25,
// Pendidikan 10, Sosial 10 — sesuai narasi CALK-10.
// (v1.4: sebelumnya LPJ memakai 40/25/15/10/10 sedangkan CALK 35/20/25/10/10,
//  sehingga PADes yang sama selisih Rp 892.300 dalam satu paket laporan.)
import { query } from '../../db/database';

export interface ShuAllocationPercents {
  pades: number;
  cadangan: number;
  pengurus: number;
  pendidikan: number;
  sosial: number;
}

export const SHU_LABELS: Record<keyof ShuAllocationPercents, string> = {
  pades: 'Pendapatan Asli Desa (PADes)',
  cadangan: 'Cadangan Modal BUMDesa',
  pengurus: 'Jasa Pengurus, Penasihat & Pengawas',
  pendidikan: 'Dana Pendidikan & Pelatihan',
  sosial: 'Dana Sosial Kemasyarakatan'
};

export const DEFAULT_SHU_ALLOCATION: ShuAllocationPercents = {
  pades: 35,
  cadangan: 20,
  pengurus: 25,
  pendidikan: 10,
  sosial: 10
};

// Nama lama dipertahankan agar import lama (CALK-10 seed) tetap jalan.
export const SHU_ALLOCATION = {
  pades: { percent: DEFAULT_SHU_ALLOCATION.pades, label: SHU_LABELS.pades },
  cadangan: { percent: DEFAULT_SHU_ALLOCATION.cadangan, label: SHU_LABELS.cadangan },
  pengurus: { percent: DEFAULT_SHU_ALLOCATION.pengurus, label: SHU_LABELS.pengurus },
  pendidikan: { percent: DEFAULT_SHU_ALLOCATION.pendidikan, label: SHU_LABELS.pendidikan },
  sosial: { percent: DEFAULT_SHU_ALLOCATION.sosial, label: SHU_LABELS.sosial }
} as const;

function isValidPercent(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && Number.isInteger(n) && n >= 0 && n <= 100;
}

/** Persentase yang berlaku saat ini (tersimpan, atau bawaan bila belum ada). */
export function getSHUAllocation(): ShuAllocationPercents {
  try {
    const row = query.get<any>('SELECT * FROM shu_allocation_settings WHERE id = ? LIMIT 1', ['default']);
    if (row) {
      const alloc: ShuAllocationPercents = {
        pades: Number(row.pades_percent),
        cadangan: Number(row.cadangan_percent),
        pengurus: Number(row.pengurus_percent),
        pendidikan: Number(row.pendidikan_percent),
        sosial: Number(row.sosial_percent)
      };
      if (
        Object.values(alloc).every(isValidPercent) &&
        Object.values(alloc).reduce((s, v) => s + v, 0) === 100
      ) {
        return alloc;
      }
    }
  } catch (_) {
    // Tabel belum ada (database lama sebelum migrasi jalan) — pakai bawaan.
  }
  return { ...DEFAULT_SHU_ALLOCATION };
}

/** Validasi input pengaturan. Mengembalikan pesan error, atau null bila sah. */
export function validateSHUAllocation(input: unknown): string | null {
  if (!input || typeof input !== 'object') return 'Data alokasi SHU tidak valid.';
  const v = input as Record<string, unknown>;
  for (const key of ['pades', 'cadangan', 'pengurus', 'pendidikan', 'sosial'] as const) {
    const n = Number(v[key]);
    if (!isValidPercent(n)) return `Persentase ${SHU_LABELS[key]} harus bilangan bulat 0–100.`;
  }
  const total = ['pades', 'cadangan', 'pengurus', 'pendidikan', 'sosial'].reduce((s, k) => s + Number(v[k]), 0);
  if (total !== 100) return `Jumlah kelima persentase harus tepat 100% (saat ini ${total}%).`;
  return null;
}

/** Kalimat persentase untuk narasi CALK-10 (dan seed-nya). */
export function shuAllocationSentence(alloc: ShuAllocationPercents): string {
  return `Pendapatan Asli Desa (PADes) ${alloc.pades}%, Cadangan Modal ${alloc.cadangan}%, Jasa Pengurus/Karyawan ${alloc.pengurus}%, Dana Pendidikan ${alloc.pendidikan}%, dan Dana Sosial Masyarakat ${alloc.sosial}%.`;
}

/**
 * Simpan pengaturan baru. Sekaligus memperbarui angka persentase di narasi
 * CALK-10 yang tersimpan, supaya narasi dan tabel CALK-10 selalu sama.
 * Bila narasi CALK-10 sudah diedit pengguna (kalimat persentasenya tidak
 * lagi dikenali), narasi dibiarkan apa adanya.
 */
export function saveSHUAllocation(input: ShuAllocationPercents, updatedBy?: string): ShuAllocationPercents {
  const alloc: ShuAllocationPercents = {
    pades: Math.trunc(input.pades),
    cadangan: Math.trunc(input.cadangan),
    pengurus: Math.trunc(input.pengurus),
    pendidikan: Math.trunc(input.pendidikan),
    sosial: Math.trunc(input.sosial)
  };
  query.run(
    `INSERT INTO shu_allocation_settings (id, pades_percent, cadangan_percent, pengurus_percent, pendidikan_percent, sosial_percent, updated_at, updated_by)
     VALUES ('default', ?, ?, ?, ?, ?, datetime('now'), ?)
     ON CONFLICT(id) DO UPDATE SET
       pades_percent = excluded.pades_percent,
       cadangan_percent = excluded.cadangan_percent,
       pengurus_percent = excluded.pengurus_percent,
       pendidikan_percent = excluded.pendidikan_percent,
       sosial_percent = excluded.sosial_percent,
       updated_at = datetime('now'),
       updated_by = excluded.updated_by`,
    [alloc.pades, alloc.cadangan, alloc.pengurus, alloc.pendidikan, alloc.sosial, updatedBy || null]
  );

  // Perbarui kalimat persentase di narasi CALK-10 yang tersimpan.
  try {
    const note = query.get<any>(`SELECT * FROM calk_notes WHERE note_code = 'CALK-10' LIMIT 1`);
    if (note && typeof note.narrative === 'string') {
      const pattern = /Pendapatan Asli Desa \(PADes\) \d+%, Cadangan Modal \d+%, Jasa Pengurus\/Karyawan \d+%, Dana Pendidikan \d+%, dan Dana Sosial Masyarakat \d+%\./;
      if (pattern.test(note.narrative)) {
        const fixed = note.narrative.replace(pattern, shuAllocationSentence(alloc));
        query.run(`UPDATE calk_notes SET narrative = ? WHERE id = ?`, [fixed, note.id]);
      }
    }
  } catch (_) {
    // Narasi CALK-10 bukan penentu sah tidaknya pengaturan — abaikan.
  }
  return alloc;
}

export function allocateSHU(labaBersih: number) {
  const alloc = getSHUAllocation();
  const pades = Math.round(labaBersih * (alloc.pades / 100));
  const cadangan = Math.round(labaBersih * (alloc.cadangan / 100));
  const pengurus = Math.round(labaBersih * (alloc.pengurus / 100));
  const pendidikan = Math.round(labaBersih * (alloc.pendidikan / 100));
  const sosial = Math.round(labaBersih * (alloc.sosial / 100));
  return {
    pades,
    padesPercent: alloc.pades,
    cadanganModal: cadangan,
    cadanganModalPercent: alloc.cadangan,
    jasaProduksi: pengurus,
    jasaProduksiPercent: alloc.pengurus,
    danaPendidikan: pendidikan,
    danaPendidikanPercent: alloc.pendidikan,
    danaSosial: sosial,
    danaSosialPercent: alloc.sosial,
    total: pades + cadangan + pengurus + pendidikan + sosial
  };
}
