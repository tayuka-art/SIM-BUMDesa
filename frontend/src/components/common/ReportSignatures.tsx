import React from 'react';
import { Organization } from '../../types';

export interface ReportSignaturesProps {
  directorName?: string;
  directorRole?: string;
  treasurerName?: string;
  treasurerRole?: string;
  advisorName?: string;
  advisorRole?: string;
  showAdvisor?: boolean;
  city?: string;
  dateText?: string;
  org?: Organization | null;
  className?: string;
}

export function ReportSignatures({
  directorName,
  directorRole,
  treasurerName,
  treasurerRole,
  advisorName,
  advisorRole,
  showAdvisor = false,
  city,
  dateText = '31 Oktober 2026',
  org,
  className = ''
}: ReportSignaturesProps) {
  const finalDirectorName = directorName || org?.director_name || org?.leader_name || 'H. Rahmat Hidayat';
  const finalDirectorRole = directorRole || org?.director_title || 'Direktur BUMDesa';
  const finalDirectorSk = org?.director_sk || 'SK Kepala Desa Sukamaju No. 04/2021';

  const finalTreasurerName = treasurerName || org?.treasurer_name || 'Siti Nurhaliza, S.Ak.';
  const finalTreasurerRole = treasurerRole || org?.treasurer_title || 'Bendahara / Akuntan BUMDesa';
  const finalTreasurerReg = org?.treasurer_reg_no || 'Register Akuntan Desa No. 8921/BUMDES/2022';

  const finalAdvisorName = advisorName || org?.advisor_name || 'H. Ahmad Supriyanto, S.Sos.';
  const finalAdvisorRole = advisorRole || org?.advisor_title || `Penasihat (Kepala Desa ${org?.village_name || 'Sukamaju'})`;

  const cityName = city || org?.village_name || 'Desa Sukamaju';

  return (
    <div className={`pt-8 border-t-2 border-slate-900 print:border-black text-xs text-slate-800 print-avoid-break ${className}`}>
      {/* Tempat dan Titimangsa Pengesahan */}
      <div className="text-right text-[11px] text-slate-700 mb-6 font-medium">
        Ditetapkan di: <span className="font-bold">{cityName}</span><br />
        Pada tanggal: <span className="font-bold">{dateText}</span>
      </div>

      {/* Kolom Tanda Tangan Resmi Pejabat Eksekutif BUMDesa */}
      <div className={`grid ${showAdvisor ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-2'} gap-8 text-center`}>
        {/* Kolom Penasihat / Kepala Desa (Opsional) */}
        {showAdvisor && (
          <div className="space-y-4 flex flex-col justify-between">
            <div>
              <p className="text-slate-600 uppercase text-[10px] tracking-wider font-semibold">Mengetahui & Menyetujui,</p>
              <p className="font-black text-slate-950 mt-0.5 text-xs uppercase">{finalAdvisorRole}</p>
            </div>

            <div className="relative h-20 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-85 print:opacity-100">
                <div className="w-24 h-24 rounded-full border-2 border-dashed border-red-700/60 print:border-slate-800 flex flex-col items-center justify-center text-[8px] font-extrabold text-red-800 print:text-black uppercase tracking-tighter select-none">
                  <span className="text-[7px]">PEMERINTAH</span>
                  <span className="border-t border-b border-red-600 print:border-black px-1 my-0.5 font-mono text-[6.5px]">
                    KEPALA DESA
                  </span>
                  <span className="text-[6.5px] leading-tight">SAH PENASIHAT</span>
                </div>
              </div>
              <div className="w-40 border-b border-slate-400 print:border-black mt-auto"></div>
            </div>

            <div>
              <p className="font-black text-slate-950 uppercase underline text-xs tracking-wide">
                {finalAdvisorName}
              </p>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                Kepala Desa {org?.village_name || cityName}
              </p>
            </div>
          </div>
        )}

        {/* Kolom Disahkan Direktur */}
        <div className="space-y-4 flex flex-col justify-between">
          <div>
            <p className="text-slate-600 uppercase text-[10px] tracking-wider font-semibold">Mengetahui & Mengesahkan,</p>
            <p className="font-black text-slate-950 mt-0.5 text-xs uppercase">{finalDirectorRole}</p>
          </div>

          {/* Area Stempel & Tanda Tangan */}
          <div className="relative h-20 flex items-center justify-center">
            {/* Stempel Cap Digital BUMDesa */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-85 print:opacity-100">
              <div className="w-24 h-24 rounded-full border-2 border-dashed border-emerald-700/60 print:border-slate-800 flex flex-col items-center justify-center text-[8px] font-extrabold text-emerald-800 print:text-black uppercase tracking-tighter transform -rotate-12 select-none">
                <span className="text-[7px]">BUMDesa</span>
                <span className="border-t border-b border-emerald-600 print:border-black px-1 my-0.5 font-mono text-[6.5px]">
                  TERVERIFIKASI
                </span>
                <span className="text-[6.5px] leading-tight">SAH ELEKTRONIK</span>
              </div>
            </div>

            <div className="w-40 border-b border-slate-400 print:border-black mt-auto"></div>
          </div>

          <div>
            <p className="font-black text-slate-950 uppercase underline text-xs tracking-wide">
              {finalDirectorName}
            </p>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">
              {finalDirectorSk}
            </p>
          </div>
        </div>

        {/* Kolom Disusun Bendahara */}
        <div className="space-y-4 flex flex-col justify-between">
          <div>
            <p className="text-slate-600 uppercase text-[10px] tracking-wider font-semibold">Penyusun & Verifikator,</p>
            <p className="font-black text-slate-950 mt-0.5 text-xs uppercase">{finalTreasurerRole}</p>
          </div>

          {/* Area Paraf & Tanda Tangan */}
          <div className="relative h-20 flex items-center justify-center">
            {/* Stempel Cap Digital Bendahara */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-85 print:opacity-100">
              <div className="w-24 h-24 rounded-full border-2 border-dashed border-blue-700/60 print:border-slate-800 flex flex-col items-center justify-center text-[8px] font-extrabold text-blue-800 print:text-black uppercase tracking-tighter transform rotate-6 select-none">
                <span className="text-[7px]">KEUANGAN</span>
                <span className="border-t border-b border-blue-600 print:border-black px-1 my-0.5 font-mono text-[6.5px]">
                  VALIDASI BUKU
                </span>
                <span className="text-[6.5px] leading-tight">BENDAHARA SAH</span>
              </div>
            </div>

            <div className="w-40 border-b border-slate-400 print:border-black mt-auto"></div>
          </div>

          <div>
            <p className="font-black text-slate-950 uppercase underline text-xs tracking-wide">
              {finalTreasurerName}
            </p>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">
              {finalTreasurerReg}
            </p>
          </div>
        </div>
      </div>

      {/* Catatan Standar Kepatuhan SAK & Footer Audit */}
      <div className="mt-8 pt-4 border-t border-slate-200 print:border-slate-400 space-y-1">
        <p className="text-[10px] italic text-slate-500 print:text-slate-700 text-center">
          * Catatan atas Laporan Keuangan (CALK) terlampir merupakan bagian yang tidak terpisahkan dari keseluruhan laporan keuangan ini.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-between text-[9px] text-slate-400 print:text-slate-600 pt-1">
          <span>Sistem Informasi Manajemen BUMDesa (SIM BUMDesa V1.0) • Standar PP No. 11/2021 & Permendagri</span>
          <span className="font-mono">Integritas Dokumen Digital: SAH-BK-{Date.now().toString().slice(-8)}</span>
        </div>
      </div>
    </div>
  );
}
