import React, { useState, useRef, useEffect } from 'react';
import { MarketUnit, MarketZone } from '../../types';
import { 
  ZoomIn, ZoomOut, RotateCcw, Filter, CheckCircle2, 
  AlertTriangle, HelpCircle, Wrench, Move, Save, Undo2, 
  Check, Grid, Eye, Search, Sparkles
} from 'lucide-react';
import { formatRupiah } from '../../utils/formatters';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';

interface Props {
  units: MarketUnit[];
  zones: MarketZone[];
  selectedUnit: MarketUnit | null;
  onSelectUnit: (unit: MarketUnit) => void;
  onLayoutSaved?: () => void;
}

export function InteractiveMarketMap({ units, zones, selectedUnit, onSelectUnit, onLayoutSaved }: Props) {
  const [zoom, setZoom] = useState<number>(1);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterZone, setFilterZone] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Drag-and-drop edit state
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [localUnits, setLocalUnits] = useState<MarketUnit[]>(units);
  const [modifiedIds, setModifiedIds] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Active dragging state
  const [activeDrag, setActiveDrag] = useState<{
    unitId: string;
    unitCode: string;
    startClientX: number;
    startClientY: number;
    initialCoordX: number;
    initialCoordY: number;
    currentX: number;
    currentY: number;
    hasMoved: boolean;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const { success, error } = useToast();

  // Keep localUnits in sync with prop units unless user has unsaved modifications
  useEffect(() => {
    if (modifiedIds.size === 0) {
      setLocalUnits(units);
    }
  }, [units]);

  // Handle pointer down on a unit box
  const handlePointerDown = (e: React.PointerEvent, unit: MarketUnit) => {
    if (!isEditMode) {
      onSelectUnit(unit);
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const targetUnit = localUnits.find(u => u.id === unit.id) || unit;

    setActiveDrag({
      unitId: unit.id,
      unitCode: unit.unit_code,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialCoordX: targetUnit.coord_x,
      initialCoordY: targetUnit.coord_y,
      currentX: targetUnit.coord_x,
      currentY: targetUnit.coord_y,
      hasMoved: false
    });
  };

  // Global pointer move on SVG canvas
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!activeDrag || !isEditMode) return;

    const deltaX = (e.clientX - activeDrag.startClientX) / zoom;
    const deltaY = (e.clientY - activeDrag.startClientY) / zoom;

    if (!activeDrag.hasMoved && (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2)) {
      setActiveDrag(prev => prev ? { ...prev, hasMoved: true } : null);
    }

    let nextX = activeDrag.initialCoordX + deltaX;
    let nextY = activeDrag.initialCoordY + deltaY;

    // Apply snap to grid (10px grid)
    if (snapToGrid) {
      nextX = Math.round(nextX / 10) * 10;
      nextY = Math.round(nextY / 10) * 10;
    }

    // Boundary constraints (within perimeter walls of market)
    nextX = Math.max(30, Math.min(840, nextX));
    nextY = Math.max(30, Math.min(1420, nextY));

    // Update position in local units list
    setLocalUnits(prev =>
      prev.map(u => (u.id === activeDrag.unitId ? { ...u, coord_x: nextX, coord_y: nextY } : u))
    );

    setActiveDrag(prev => prev ? { ...prev, currentX: nextX, currentY: nextY } : null);
    setModifiedIds(prev => new Set(prev).add(activeDrag.unitId));
  };

  // Pointer Up finishes drag
  const handlePointerUp = () => {
    if (activeDrag) {
      if (!activeDrag.hasMoved) {
        // If simply clicked without dragging in edit mode, select the unit
        const u = localUnits.find(item => item.id === activeDrag.unitId);
        if (u) onSelectUnit(u);
      }
      setActiveDrag(null);
    }
  };

  // Reset positions to prop units
  const handleResetPositions = () => {
    setLocalUnits(units);
    setModifiedIds(new Set());
    setActiveDrag(null);
  };

  // Save new positions to backend database
  const handleSavePositions = async () => {
    if (modifiedIds.size === 0) {
      setIsEditMode(false);
      return;
    }

    setIsSaving(true);
    try {
      const updates = localUnits
        .filter(u => modifiedIds.has(u.id))
        .map(u => ({
          id: u.id,
          coord_x: Math.round(u.coord_x),
          coord_y: Math.round(u.coord_y)
        }));

      await api.patch('/market/units/layout/batch', { updates });
      success(`Tata letak ${updates.length} kios berhasil disimpan ke basis data!`);
      setModifiedIds(new Set());
      setIsEditMode(false);
      if (onLayoutSaved) onLayoutSaved();
    } catch (err: any) {
      error(err.message || 'Gagal menyimpan tata letak kios');
    } finally {
      setIsSaving(false);
    }
  };

  const filteredUnits = localUnits.filter((u) => {
    if (filterStatus !== 'all' && u.status !== filterStatus) return false;
    if (filterZone !== 'all' && u.zone_id !== filterZone) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const codeMatch = u.unit_code.toLowerCase().includes(q);
      const merchantMatch = u.merchantName?.toLowerCase().includes(q) || false;
      const ownerMatch = u.owner_name?.toLowerCase().includes(q) || false;
      if (!codeMatch && !merchantMatch && !ownerMatch) return false;
    }
    return true;
  });

  const getStatusFill = (unit: MarketUnit) => {
    if (unit.id === selectedUnit?.id) return '#2563eb'; // Selected unit highlight
    switch (unit.status) {
      case 'terisi':
        return '#10b981'; // Emerald Green
      case 'menunggak':
        return '#ef4444'; // Rose Red
      case 'tersedia':
        return '#0284c7'; // Sky Blue
      case 'pemeliharaan':
        return '#f59e0b'; // Amber Yellow
      default:
        return '#64748b';
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      {/* Edit Mode Notification Banner */}
      {isEditMode && (
        <div className="px-5 py-3 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white flex flex-wrap items-center justify-between gap-3 shadow-inner">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-white/20 rounded-xl backdrop-blur-sm">
              <Move className="w-5 h-5 text-white animate-pulse" />
            </span>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider">
                Mode Edit Tata Letak Kios Aktif (Drag & Drop)
              </h4>
              <p className="text-[11px] text-amber-100">
                Klik dan seret (drag) kotak kios langsung pada denah untuk memindahkan posisinya.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSnapToGrid(!snapToGrid)}
              className={`px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                snapToGrid ? 'bg-white text-amber-900 shadow-sm' : 'bg-black/20 text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              Snap Grid (10px) {snapToGrid ? 'Aktif' : 'Nonaktif'}
            </button>

            {modifiedIds.size > 0 && (
              <button
                onClick={handleResetPositions}
                disabled={isSaving}
                className="px-3 py-1 bg-white/20 hover:bg-white/30 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-colors"
              >
                <Undo2 className="w-3.5 h-3.5" />
                Reset ({modifiedIds.size})
              </button>
            )}

            <button
              onClick={handleSavePositions}
              disabled={isSaving}
              className="px-4 py-1.5 bg-white hover:bg-amber-50 text-amber-900 rounded-xl text-xs font-black shadow-md flex items-center gap-1.5 transition-all disabled:opacity-50"
            >
              <Save className="w-4 h-4 text-emerald-700" />
              {isSaving ? 'Menyimpan...' : `Simpan Posisi Denah (${modifiedIds.size})`}
            </button>

            <button
              onClick={() => {
                if (modifiedIds.size > 0 && !confirm('Ada perubahan posisi yang belum disimpan. Yakin ingin keluar?')) {
                  return;
                }
                handleResetPositions();
                setIsEditMode(false);
              }}
              className="px-2.5 py-1 text-xs text-white/80 hover:text-white"
            >
              Tutup Mode Edit
            </button>
          </div>
        </div>
      )}

      {/* Map Control Bar & Filters */}
      <div className="p-4 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Quick search & status filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kode, pedagang, pemilik..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 w-44 sm:w-60 font-semibold"
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
          >
            <option value="all">Semua Status ({localUnits.length})</option>
            <option value="terisi">🟢 Terisi ({localUnits.filter(u => u.status === 'terisi').length})</option>
            <option value="menunggak">🔴 Menunggak ({localUnits.filter(u => u.status === 'menunggak').length})</option>
            <option value="tersedia">🔵 Tersedia ({localUnits.filter(u => u.status === 'tersedia').length})</option>
            <option value="pemeliharaan">🟡 Pemeliharaan ({localUnits.filter(u => u.status === 'pemeliharaan').length})</option>
          </select>

          <select
            value={filterZone}
            onChange={(e) => setFilterZone(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
          >
            <option value="all">Semua Zona Pasar</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>{z.zone_code}: {z.name}</option>
            ))}
          </select>
        </div>

        {/* Right: Drag mode button & Zoom controls */}
        <div className="flex items-center gap-2">
          {!isEditMode ? (
            <button
              onClick={() => setIsEditMode(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl text-xs font-black shadow-sm transition-all shadow-amber-200"
            >
              <Move className="w-3.5 h-3.5" />
              Edit Layout Denah (Drag & Drop)
            </button>
          ) : (
            <span className="text-[11px] font-black text-amber-700 bg-amber-100 px-3 py-1 rounded-xl border border-amber-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Mode Geser Kios
            </span>
          )}

          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
            <button
              onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
              title="Perkecil"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold px-2 text-slate-700 min-w-[42px] text-center font-mono">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(2.0, z + 0.15))}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
              title="Perbesar"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
              title="Reset Skala 100%"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* SVG Map Canvas with Drag and Zoom */}
      <div 
        className={`relative w-full overflow-auto bg-slate-900 min-h-[500px] max-h-[660px] p-4 select-none ${
          isEditMode ? 'cursor-crosshair' : 'cursor-grab'
        }`}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
            transition: activeDrag ? 'none' : 'transform 0.15s ease-out',
            width: '920px',
            height: '1480px'
          }}
        >
          <svg
            ref={svgRef}
            viewBox="0 0 920 1480"
            className="w-full h-full"
            style={{ minWidth: '920px', minHeight: '1480px' }}
          >
            {/* Background Grid Pattern */}
            <defs>
              <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#1e293b" strokeWidth="0.8" />
              </pattern>
              {snapToGrid && (
                <pattern id="gridSnap" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#334155" strokeWidth="0.3" strokeDasharray="1 3" />
                </pattern>
              )}
            </defs>
            <rect width="920" height="1480" fill="#0f172a" />
            <rect width="920" height="1480" fill="url(#grid)" />
            {snapToGrid && isEditMode && (
              <rect width="920" height="1480" fill="url(#gridSnap)" opacity="0.6" />
            )}

            {/* Perimeter Wall of the Market */}
            <rect x="20" y="20" width="880" height="1440" fill="none" stroke="#334155" strokeWidth="4" rx="16" />

            {/* Zone Boundaries and Labels */}
            {/* Zona A: Kios Depan Kuliner & Sembako */}
            <rect x="30" y="30" width="860" height="280" fill="#064e3b" fillOpacity="0.2" stroke="#059669" strokeWidth="1.5" rx="10" strokeDasharray="6 3" />
            <text x="45" y="55" fill="#34d399" fontSize="13" fontWeight="bold">ZONA A: KIOS KULINER & SEMBAKO (40 UNIT KIOS)</text>

            {/* Zona B: Los Pakaian & Klontong */}
            <rect x="30" y="330" width="860" height="340" fill="#1e3a8a" fillOpacity="0.15" stroke="#3b82f6" strokeWidth="1.5" rx="10" strokeDasharray="6 3" />
            <text x="45" y="355" fill="#60a5fa" fontSize="13" fontWeight="bold">ZONA B: LOS PAKAIAN & KLONTONG KERING (60 UNIT LOS)</text>

            {/* Zona C: Los Basah Daging & Ikan */}
            <rect x="30" y="690" width="860" height="290" fill="#78350f" fillOpacity="0.2" stroke="#f59e0b" strokeWidth="1.5" rx="10" strokeDasharray="6 3" />
            <text x="45" y="715" fill="#fbbf24" fontSize="13" fontWeight="bold">ZONA C: LOS BASAH IKAN & DAGING SEGAR (50 UNIT MEJA KERAMIK)</text>

            {/* Zona D: Lapak Sayur & Buah Terbuka */}
            <rect x="30" y="1000" width="860" height="420" fill="#581c87" fillOpacity="0.15" stroke="#a855f7" strokeWidth="1.5" rx="10" strokeDasharray="6 3" />
            <text x="45" y="1025" fill="#c084fc" fontSize="13" fontWeight="bold">ZONA D: LAPAK SAYUR-MAYUR & BUAH-BUAHAN (70 UNIT LAPAK)</text>

            {/* Interactive Market Booth Units */}
            {filteredUnits.map((u) => {
              const isSelected = selectedUnit?.id === u.id;
              const isBeingDragged = activeDrag?.unitId === u.id;
              const isModified = modifiedIds.has(u.id);
              const fill = getStatusFill(u);

              return (
                <g
                  key={u.id}
                  onPointerDown={(e) => handlePointerDown(e, u)}
                  className={`${isEditMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'} transition-opacity duration-100 hover:opacity-95`}
                >
                  {/* Booth Box */}
                  <rect
                    x={u.coord_x}
                    y={u.coord_y}
                    width={u.width}
                    height={u.height}
                    fill={fill}
                    stroke={
                      isBeingDragged
                        ? '#fbbf24'
                        : isSelected
                        ? '#ffffff'
                        : isModified
                        ? '#f97316'
                        : '#0f172a'
                    }
                    strokeWidth={isBeingDragged ? 3.5 : isSelected ? 3 : isModified ? 2.5 : 1.5}
                    strokeDasharray={isBeingDragged ? '4 2' : isModified ? '3 2' : undefined}
                    rx="6"
                    filter={isBeingDragged ? 'drop-shadow(0px 8px 16px rgba(0,0,0,0.6))' : undefined}
                  />

                  {/* Booth Unit Code */}
                  <text
                    x={u.coord_x + u.width / 2}
                    y={u.coord_y + u.height / 2 - 2}
                    fill="#ffffff"
                    fontSize={u.unit_type === 'lapak' ? '9' : '10'}
                    fontWeight="bold"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {u.unit_code}
                  </text>

                  {/* Status Indicator Dot */}
                  {u.status === 'menunggak' && (
                    <circle
                      cx={u.coord_x + u.width - 7}
                      cy={u.coord_y + 7}
                      r="4"
                      fill="#ffffff"
                    />
                  )}

                  {/* Merchant / Status Label */}
                  <text
                    x={u.coord_x + u.width / 2}
                    y={u.coord_y + u.height / 2 + 10}
                    fill="#e2e8f0"
                    fontSize="7.5"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="opacity-90 font-medium"
                  >
                    {u.merchantName ? u.merchantName.split(' ')[0].slice(0, 7) : 'Kosong'}
                  </text>

                  {/* Drag Tooltip (Hover / Active Drag Coordinates) */}
                  {isBeingDragged && (
                    <g pointerEvents="none">
                      <rect
                        x={u.coord_x - 10}
                        y={u.coord_y - 24}
                        width={u.width + 20}
                        height="20"
                        fill="#f59e0b"
                        rx="4"
                      />
                      <text
                        x={u.coord_x + u.width / 2}
                        y={u.coord_y - 10}
                        fill="#000000"
                        fontSize="9"
                        fontWeight="black"
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {u.unit_code}: {Math.round(u.coord_x)}, {Math.round(u.coord_y)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Legend & Summary Footer */}
      <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5 font-bold text-slate-700">
            <span className="w-3.5 h-3.5 rounded bg-emerald-500 inline-block shadow-sm"></span>
            <span>Terisi ({localUnits.filter(u => u.status === 'terisi').length})</span>
          </div>
          <div className="flex items-center gap-1.5 font-bold text-slate-700">
            <span className="w-3.5 h-3.5 rounded bg-rose-500 inline-block shadow-sm"></span>
            <span>Menunggak ({localUnits.filter(u => u.status === 'menunggak').length})</span>
          </div>
          <div className="flex items-center gap-1.5 font-bold text-slate-700">
            <span className="w-3.5 h-3.5 rounded bg-sky-600 inline-block shadow-sm"></span>
            <span>Tersedia ({localUnits.filter(u => u.status === 'tersedia').length})</span>
          </div>
          <div className="flex items-center gap-1.5 font-bold text-slate-700">
            <span className="w-3.5 h-3.5 rounded bg-amber-500 inline-block shadow-sm"></span>
            <span>Pemeliharaan ({localUnits.filter(u => u.status === 'pemeliharaan').length})</span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 flex items-center gap-1">
          <span>💡 <strong>Tips:</strong> Klik kios untuk melihat/mengedit nama pemilik, bukti hak, harga beli, sewa & riwayat. Aktifkan <strong>Edit Layout</strong> untuk geser visual.</span>
        </div>
      </div>
    </div>
  );
}
export default InteractiveMarketMap;
