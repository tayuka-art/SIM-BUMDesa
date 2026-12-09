import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Organization } from '../../types';

// Default SVG Presets for Official BUMDesa & Village Government Emblems
export const DEFAULT_LOGO_BUMDES = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="%23059669" stroke="%23fbbf24" stroke-width="4"/><circle cx="50" cy="50" r="38" fill="%23047857"/><path d="M50 20 L58 36 L76 38 L62 50 L66 68 L50 58 L34 68 L38 50 L24 38 L42 36 Z" fill="%23fbbf24"/><text x="50" y="82" font-size="9" font-family="Arial, sans-serif" font-weight="bold" fill="%23ffffff" text-anchor="middle">BUMDesa</text></svg>`;

export const DEFAULT_LOGO_DESA = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><polygon points="50,6 88,24 88,68 50,94 12,68 12,24" fill="%231e3a8a" stroke="%23fbbf24" stroke-width="3"/><polygon points="50,14 80,28 80,64 50,86 20,64 20,28" fill="%23b91c1c"/><circle cx="50" cy="46" r="20" fill="%23fbbf24"/><path d="M50 30 L54 40 L65 42 L56 50 L59 60 L50 54 L41 60 L44 50 L35 42 L46 40 Z" fill="%23ffffff"/><text x="50" y="78" font-size="8" font-family="Arial, sans-serif" font-weight="bold" fill="%23ffffff" text-anchor="middle">PEMDES</text></svg>`;

export interface ReportHeaderProps {
  title: string;
  subtitle?: string;
  periodText?: string;
  reportNumber?: string;
  attachmentNotice?: string;
  version?: number | string;
  statusBadge?: string;
  org?: Organization | null;
  className?: string;
}

export function ReportHeader({
  title,
  subtitle,
  periodText,
  reportNumber,
  attachmentNotice,
  version,
  statusBadge,
  org,
  className = ''
}: ReportHeaderProps) {
  const [internalOrg, setInternalOrg] = useState<Organization | null>(org || null);

  useEffect(() => {
    if (org) {
      setInternalOrg(org);
    } else {
      api.get('/organization').then((res) => {
        if (res?.organization) {
          setInternalOrg(res.organization);
        }
      }).catch(() => {});
    }
  }, [org]);

  const activeOrg = org || internalOrg;
  const logoDesa = activeOrg?.logo_desa_url || DEFAULT_LOGO_DESA;
  const logoBumdes = activeOrg?.logo_bumdes_url || DEFAULT_LOGO_BUMDES;

  // Nilai default netral — tidak pernah lagi menyebut nama BUMDesa/desa
  // contoh bila data organisasi gagal dimuat (v1.4).
  const regency = activeOrg?.regency_name?.toUpperCase() || '—';
  const district = activeOrg?.district_name?.toUpperCase() || '—';
  const village = activeOrg?.village_name?.toUpperCase() || '—';
  const orgName = activeOrg?.name?.toUpperCase() || 'BUMDESA';
  const legalNumber = activeOrg?.legal_identity_number || '—';
  const address = activeOrg?.address || '—';
  const phone = activeOrg?.phone || '—';
  const email = activeOrg?.email || '—';

  return (
    <div className={`report-header-wrapper text-slate-900 ${className}`}>
      {/* 1. KOP SURAT RESMI LEMBAGA DESA (DUAL LOGO RESMI) */}
      <div className="flex items-center justify-between gap-4 pb-3">
        {/* Sisi Kiri: Logo Pemerintah Desa / Daerah */}
        <div className="flex-shrink-0 w-20 h-20 flex items-center justify-center p-1 rounded-xl bg-white border border-slate-200/80 print:border-none print:p-0">
          <img
            src={logoDesa}
            alt="Logo Pemerintah Desa"
            className="w-16 h-16 sm:w-18 sm:h-18 object-contain print:w-16 print:h-16"
          />
        </div>

        {/* Sisi Tengah: Teks Hierarki Tata Naskah Dinas */}
        <div className="flex-1 text-center space-y-0.5 leading-snug">
          <h4 className="text-[11px] sm:text-xs uppercase font-extrabold tracking-widest text-slate-700">
            PEMERINTAH KABUPATEN {regency}
          </h4>
          <h5 className="text-[10px] sm:text-[11px] uppercase font-bold tracking-wider text-slate-800">
            KECAMATAN {district} • DESA {village}
          </h5>
          <h2 className="text-sm sm:text-base font-black text-slate-950 uppercase tracking-wide pt-0.5">
            BADAN USAHA MILIK DESA (BUMDesa) "{orgName}"
          </h2>
          <p className="text-[10px] sm:text-[11px] text-slate-600 font-medium">
            Nomor Badan Hukum Kemenkumham RI: {legalNumber} • Sesuai PP No. 11 Tahun 2021
          </p>
          <p className="text-[9px] sm:text-[10px] text-slate-500">
            Sekretariat: {address} • Telp: {phone} • Pos-el: {email}
          </p>
        </div>

        {/* Sisi Kanan: Logo Resmi BUMDesa */}
        <div className="flex-shrink-0 w-20 h-20 flex items-center justify-center p-1 rounded-xl bg-white border border-slate-200/80 print:border-none print:p-0">
          <img
            src={logoBumdes}
            alt="Logo BUMDesa"
            className="w-16 h-16 sm:w-18 sm:h-18 object-contain print:w-16 print:h-16"
          />
        </div>
      </div>

      {/* 2. GARIS PEMBATAS RESMI (TEBAL - TIPIS STANDAR DINAS INDONESIA) */}
      <div className="w-full mb-4 space-y-[2px]" aria-hidden="true">
        <div className="border-b-[2.5px] border-slate-900 print:border-black"></div>
        <div className="border-b-[0.75px] border-slate-900 print:border-black"></div>
      </div>

      {/* 3. INFORMASI LAMPIRAN & JUDUL FORMAL LAPORAN KEUANGAN */}
      {/* v1.4: notasi lampiran mengalir normal di atas judul (bukan absolute),
          sehingga tidak lagi menimpa judul panjang seperti pada LPJ. */}
      <div className="pt-1 pb-3 text-center space-y-1">
        {/* Notasi Lampiran Formal */}
        <div className="text-[10px] text-slate-500 font-mono text-right pb-1">
          <div>{attachmentNotice || 'Lampiran Laporan Keuangan BUMDesa'}</div>
          {reportNumber && <div className="font-bold text-slate-800">No: {reportNumber}</div>}
        </div>

        {/* Nama Laporan Keuangan */}
        <h3 className="text-base sm:text-lg font-black text-slate-900 uppercase tracking-wider">
          {title}
        </h3>

        {/* Sub-judul / Konsolidasi Unit */}
        {subtitle && (
          <h4 className="text-xs sm:text-sm font-bold text-emerald-900 uppercase tracking-wide">
            {subtitle}
          </h4>
        )}

        {/* Periode Akuntansi */}
        {periodText && (
          <p className="text-xs font-semibold text-slate-700">
            {periodText}
          </p>
        )}

        {/* Pernyataan Standar Mata Uang SAK Entitas Privat */}
        <p className="text-[10px] italic text-slate-500">
          (Dinyatakan dalam Satuan Rupiah Penuh, kecuali dinyatakan lain)
        </p>

        {/* Lencana Status untuk Layar & Catatan Cetak Formal */}
        <div className="pt-2 flex items-center justify-center gap-2">
          {version && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 print:bg-transparent print:border-none print:font-mono print:text-slate-600">
              Versi {version}
            </span>
          )}
          {statusBadge && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200 print:bg-transparent print:border-none print:font-bold print:text-black">
              {statusBadge}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
