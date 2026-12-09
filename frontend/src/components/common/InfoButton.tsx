// Tombol "i" panduan — v1.4.4.
// InfoButton: tombol bundar huruf "i" yang membuka modal panduan.
// PageHelpButton: tombol "i" di header yang menampilkan panduan halaman
// yang sedang dibuka (berdasarkan rute saat ini).
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { Info, X, BookOpen } from 'lucide-react';
import { getPageHelp, getFormHelp, HelpEntry } from '../../data/helpContent';

function HelpModal({ entry, onClose }: { entry: HelpEntry; onClose: () => void }) {
  // Portal ke document.body: header memakai backdrop-blur yang membuat
  // elemen fixed di dalamnya terpusat ke header (64px), bukan ke layar.
  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-slate-100 flex items-start justify-between bg-blue-50/70">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">{entry.title}</h3>
              <p className="text-[11px] text-slate-500">Panduan penggunaan & aturan pengisian</p>
            </div>
          </div>
          <button onClick={onClose} title="Tutup panduan">
            <X className="w-5 h-5 text-slate-400 hover:text-slate-700 shrink-0" />
          </button>
        </div>
        <div className="p-5 space-y-4 text-xs max-h-[70vh] overflow-y-auto">
          <p className="text-slate-700 leading-relaxed">{entry.intro}</p>
          {entry.sections.map((sec, i) => (
            <div key={i}>
              <h4 className="font-bold text-slate-900 mb-1.5">{sec.heading}</h4>
              <ul className="space-y-1.5">
                {sec.items.map((item, j) => (
                  <li key={j} className="flex items-start gap-2 text-slate-700 leading-relaxed">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function InfoButton({
  helpKey,
  className = '',
  title = 'Lihat panduan & aturan pengisian',
}: {
  helpKey: string;
  className?: string;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const entry = getFormHelp(helpKey);
  if (!entry) return null;
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className={`inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-700 border border-blue-300 transition-colors shrink-0 ${className}`}
        title={title}
        aria-label={title}
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      {open && <HelpModal entry={entry} onClose={() => setOpen(false)} />}
    </>
  );
}

export function PageHelpButton({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const entry = getPageHelp(location.pathname);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 transition-colors border border-blue-200 flex items-center justify-center ${className}`}
        title="Panduan halaman ini"
        aria-label="Panduan halaman ini"
      >
        <Info className="w-4 h-4" />
      </button>
      {open && <HelpModal entry={entry} onClose={() => setOpen(false)} />}
    </>
  );
}
