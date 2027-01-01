import { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { containerOutline } from '../../data/zoneGeometry';
import { RowSegment, Marker, seatPositions, rowPath, legacyToRowSegments, markersFromExits } from '../../data/rowSegments';

const VW = 1200, VH = 860, VOFF = -150;
const CTN_L = 200, CTN_T = 200, CTN_W = 800, CTN_H = 460;

const sx = (p: number) => CTN_L + (p / 100) * CTN_W;
const sy = (p: number) => CTN_T + (p / 100) * CTN_H;
const ux = (px: number) => ((px - CTN_L) / CTN_W) * 100;
const uy = (py: number) => ((py - CTN_T) / CTN_H) * 100;

interface Props { data: any; theme: 'light' | 'dark'; onChange?: (patch: any) => void; }
interface Hist { rows: RowSegment[]; markers: Marker[]; zones: any[]; }

export default function VenueEditor({ data, theme, onChange }: Props) {
  const isDark = theme === 'dark';
  const bg = isDark ? '#0a0a0a' : '#ffffff';
  const fg = isDark ? '#f2f2f3' : '#111827';
  const muted = isDark ? '#a3a3aa' : '#6b7280';
  const border = isDark ? '#26262b' : '#e5e7eb';
  const fieldBg = isDark ? '#141418' : '#f9fafb';

  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [drag, setDrag] = useState<null | { kind: 'endpoint' | 'marker'; id: string; end?: 'a' | 'b' }>(null);
  const [history, setHistory] = useState<Hist[]>([]);
  const [future, setFuture] = useState<Hist[]>([]);
  const [showZones, setShowZones] = useState(true);
  const [showPeople, setShowPeople] = useState(false);

  const zones = data.zones || [];
  const rows: RowSegment[] = data.row_segments || [];
  const markers: Marker[] = data.markers || [];

  const snap = (): Hist => ({
    rows: JSON.parse(JSON.stringify(rows)),
    markers: JSON.parse(JSON.stringify(markers)),
    zones: JSON.parse(JSON.stringify(zones)),
  });
  const push = useCallback(() => { setHistory(h => [...h.slice(-29), snap()]); setFuture([]); }, [rows, markers, zones]);
  const undo = useCallback(() => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setFuture(f => [snap(), ...f.slice(0, 29)]);
    setHistory(h => h.slice(0, -1));
    onChange?.(prev);
  }, [history, onChange]);
  const redo = useCallback(() => {
    if (!future.length) return;
    const next = future[0];
    setHistory(h => [...h, snap()]);
    setFuture(f => f.slice(1));
    onChange?.(next);
  }, [future, onChange]);

  useEffect(() => {
    if (!drag) return;
    const svg = svgRef.current; if (!svg) return;
    const onMove = (e: PointerEvent) => {
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const ctm = svg.getScreenCTM(); if (!ctm) return;
      const p = pt.matrixTransform(ctm.inverse());
      const xPct = Math.max(-20, Math.min(120, Math.round(ux(p.x))));
      const yPct = Math.max(-20, Math.min(120, Math.round(uy(p.y))));
      if (drag.kind === 'marker') {
        onChange?.({ markers: markers.map(m => m.id === drag.id ? { ...m, x: xPct, y: yPct } : m) });
      } else if (drag.kind === 'endpoint') {
        onChange?.({ row_segments: rows.map(r => r.id === drag.id ? (drag.end === 'a' ? { ...r, x1: xPct, y1: yPct } : { ...r, x2: xPct, y2: yPct }) : r) });
      }
    };
    const onUp = () => setDrag(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
  }, [drag, markers, rows, onChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = document.activeElement?.tagName;
      const inField = t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA';
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
      else if (e.key === 'Escape') { setSelectedRowId(null); setSelectedMarkerId(null); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && !inField) {
        if (selectedRowId && onChange) { push(); onChange({ row_segments: rows.filter(r => r.id !== selectedRowId) }); setSelectedRowId(null); }
        else if (selectedMarkerId && onChange) { push(); onChange({ markers: markers.filter(m => m.id !== selectedMarkerId) }); setSelectedMarkerId(null); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, selectedRowId, selectedMarkerId, rows, markers, onChange, push]);

  const selectedRow = rows.find(r => r.id === selectedRowId);
  const selectedMarker = markers.find(m => m.id === selectedMarkerId);
  const zoneOf = (zid: string) => zones.find((z: any) => z.id === zid);
  const totalSeats = rows.reduce((s, r) => s + (r.kind === 'seats' ? Math.max(0, r.count - (r.skips?.length || 0)) : 0), 0);

  const toggleSkip = (rid: string, idx: number) => {
    if (!onChange) return;
    push();
    const r = rows.find(x => x.id === rid); if (!r) return;
    const sk = new Set(r.skips || []);
    if (sk.has(idx)) sk.delete(idx); else sk.add(idx);
    onChange({ row_segments: rows.map(x => x.id === rid ? { ...x, skips: Array.from(sk).sort((a, b) => a - b) } : x) });
  };

  const updRow = (rid: string, patch: Partial<RowSegment>) => {
    if (!onChange) return;
    push();
    onChange({ row_segments: rows.map(r => r.id === rid ? { ...r, ...patch } : r) });
  };
  const updMarker = (mid: string, patch: Partial<Marker>) => {
    if (!onChange) return;
    push();
    onChange({ markers: markers.map(m => m.id === mid ? { ...m, ...patch } : m) });
  };

  const addRow = (kind: 'seats' | 'bench') => {
    if (!onChange) return;
    const zid = zones[0]?.id || 'z1';
    const id = `r_${Math.random().toString(36).slice(2, 8)}`;
    const cy = 50 + (Math.random() * 20 - 10);
    push();
    onChange({ row_segments: [...rows, { id, zone_id: zid, kind, x1: 25, y1: cy, x2: 75, y2: cy, curve: 0, count: kind === 'bench' ? 1 : 12, label_start: 'A', numbering: 'ltr', skips: [] }] });
    setSelectedRowId(id);
  };
  const addMarker = () => {
    if (!onChange) return;
    const id = `m_${Math.random().toString(36).slice(2, 8)}`;
    push();
    onChange({ markers: [...markers, { id, kind: 'entrance', x: 50, y: 110, label: 'Entrada' }] });
    setSelectedMarkerId(id);
  };
  const delRow = (id: string) => { if (!onChange) return; push(); onChange({ row_segments: rows.filter(r => r.id !== id) }); setSelectedRowId(null); };
  const delMarker = (id: string) => { if (!onChange) return; push(); onChange({ markers: markers.filter(m => m.id !== id) }); setSelectedMarkerId(null); };
  const regenFromWizard = () => { if (!onChange) return; push(); onChange({ row_segments: legacyToRowSegments(data), markers: markersFromExits(data.exits) }); };

  const fnameBase = String(data.event_subtype || 'venue').replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  const exportPdf = () => {
    const svg = svgRef.current; if (!svg) return;
    const w = window.open('', '_blank', 'width=900,height=600');
    if (!w) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(VW)); clone.setAttribute('height', String(VH));
    const html = `<!doctype html><html><head><title>Plano · ${data.event_subtype || 'venue'}</title>
<style>body{margin:24px;font-family:system-ui}@page{size:A4 landscape;margin:12mm}h1{font-size:14px;margin:0 0 8px}svg{max-width:100%;height:auto;border:1px solid #ddd}</style>
</head><body><h1>${data.event_subtype || 'Venue'} · ${data.container_dimensions?.width_m || '?'}×${data.container_dimensions?.height_m || '?'}m</h1>
${new XMLSerializer().serializeToString(clone)}<script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`;
    w.document.write(html);
    w.document.close();
  };

  const exportSvg = () => {
    const svg = svgRef.current; if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(VW)); clone.setAttribute('height', String(VH));
    const blob = new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `${fnameBase}-${Date.now()}.svg`; a.click();
    URL.revokeObjectURL(url);
  };

  const shape = data.container_shape || 'rectangular';
  const ctnPath = containerOutline(shape, CTN_L + CTN_W / 2, CTN_T + CTN_H / 2, CTN_W, CTN_H);

  return (
    <div className="w-full" style={{ background: bg }}>
      <div className="flex items-center justify-between px-3 py-2 border-b flex-wrap gap-2" style={{ borderColor: border }}>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button onClick={undo} disabled={!history.length} title="Undo (Ctrl+Z)" className="w-8 h-8 rounded-lg border disabled:opacity-30 flex items-center justify-center" style={{ borderColor: border, color: fg }}>↶</button>
          <button onClick={redo} disabled={!future.length} title="Redo" className="w-8 h-8 rounded-lg border disabled:opacity-30 flex items-center justify-center" style={{ borderColor: border, color: fg }}>↷</button>
          <button onClick={() => addRow('seats')} className="text-xs px-2.5 h-8 rounded-lg border font-medium" style={{ borderColor: border, color: fg, background: fieldBg }}>+ Fila</button>
          <button onClick={() => addRow('bench')} className="text-xs px-2.5 h-8 rounded-lg border font-medium" style={{ borderColor: border, color: fg, background: fieldBg }}>+ Grada</button>
          <button onClick={addMarker} className="text-xs px-2.5 h-8 rounded-lg border font-medium" style={{ borderColor: border, color: fg, background: fieldBg }}>+ Punto</button>
          <button onClick={() => setShowPeople(s => !s)} title="Personas de referencia" className="text-xs px-2.5 h-8 rounded-lg border" style={{ borderColor: border, color: showPeople ? fg : muted, background: showPeople ? fieldBg : 'transparent' }}>👥</button>
          <button onClick={() => setShowZones(s => !s)} className="text-xs px-2.5 h-8 rounded-lg border" style={{ borderColor: border, color: muted, background: showZones ? fieldBg : 'transparent' }}>Zonas</button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono uppercase tracking-wider" style={{ color: muted }}>{rows.length} filas · {totalSeats} asientos · {markers.length} puntos</span>
          <button onClick={exportSvg} className="text-xs px-2.5 h-8 rounded-lg border" style={{ borderColor: border, color: fg, background: fieldBg }}>↓ SVG</button>
          <button onClick={exportPdf} className="text-xs px-2.5 h-8 rounded-lg border" style={{ borderColor: border, color: fg, background: fieldBg }}>↓ PDF</button>
        </div>
      </div>

      <svg ref={svgRef} viewBox={`${VOFF} ${VOFF} ${VW} ${VH}`} style={{ display: 'block', width: '100%', height: 'auto', maxHeight: '65vh' }} preserveAspectRatio="xMidYMid meet" onClick={() => { setSelectedRowId(null); setSelectedMarkerId(null); }}>
        <defs>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke={border} strokeOpacity="0.25" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect x={VOFF} y={VOFF} width={VW} height={VH} fill="url(#grid)" />

        <path d={ctnPath} fill={isDark ? 'rgba(59,130,246,0.04)' : 'rgba(59,130,246,0.03)'} stroke="#3b82f6" strokeWidth={2} strokeDasharray="10 6" pointerEvents="none" />
        <text x={CTN_L + 8} y={CTN_T - 10} fontSize={11} fontFamily="monospace" fill={muted} pointerEvents="none">{shape.toUpperCase()} · {data.container_dimensions?.width_m || 25}×{data.container_dimensions?.height_m || 20}m</text>

        {showZones && zones.filter((z: any) => !z.parent_id).map((z: any, i: number) => {
          const bandH = CTN_H / Math.max(1, zones.filter((zz: any) => !zz.parent_id).length);
          return <rect key={z.id} x={CTN_L} y={CTN_T + i * bandH} width={CTN_W} height={bandH} fill={z.color || '#3B82F6'} fillOpacity={0.06} pointerEvents="none" />;
        })}

        {rows.map(r => {
          const z = zoneOf(r.zone_id);
          const color = z?.color || '#3B82F6';
          const isSel = r.id === selectedRowId;
          const positions = r.kind === 'seats' ? seatPositions(r) : [];
          const path = r.curve === 0
            ? `M ${sx(r.x1)} ${sy(r.y1)} L ${sx(r.x2)} ${sy(r.y2)}`
            : (() => {
                const x1 = sx(r.x1), y1 = sy(r.y1), x2 = sx(r.x2), y2 = sy(r.y2);
                const dx = x2 - x1, dy = y2 - y1;
                const chord = Math.hypot(dx, dy);
                const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
                const cR = (r.curve * Math.PI) / 180;
                const sag = (chord / 2) * Math.tan(cR / 4);
                const a = Math.atan2(dy, dx), p = a + Math.PI / 2;
                const cxp = mx + Math.cos(p) * sag * 2, cyp = my + Math.sin(p) * sag * 2;
                return `M ${x1} ${y1} Q ${cxp} ${cyp} ${x2} ${y2}`;
              })();
          return (
            <g key={r.id} opacity={selectedRowId && !isSel ? 0.45 : 1}>
              {r.kind === 'bench' ? (
                <path d={path} fill="none" stroke={color} strokeWidth={isSel ? 14 : 10} strokeLinecap="round" opacity={0.65} onClick={(e) => { e.stopPropagation(); setSelectedRowId(r.id); setSelectedMarkerId(null); }} style={{ cursor: 'pointer' }} />
              ) : (
                <path d={path} fill="none" stroke={color} strokeWidth={isSel ? 3 : 1.5} strokeOpacity={0.4} pointerEvents="none" />
              )}
              {positions.map(p => {
                const px = sx(p.x), py = sy(p.y);
                const st = p.skipped ? 'skip' : 'ok';
                const fill = st === 'skip' ? bg : color;
                const stroke = st === 'skip' ? color : 'none';
                return <circle key={p.index} cx={px} cy={py} r={isSel ? 5 : 3.5} fill={fill} stroke={stroke} strokeWidth={st === 'skip' ? 1.5 : 0} fillOpacity={st === 'ok' ? 0.9 : 1} onClick={(e) => { e.stopPropagation(); if (isSel) toggleSkip(r.id, p.index); else { setSelectedRowId(r.id); setSelectedMarkerId(null); } }} style={{ cursor: 'pointer' }} />;
              })}
              {isSel && (
                <>
                  <circle cx={sx(r.x1)} cy={sy(r.y1)} r={10} fill={color} stroke={bg} strokeWidth={2.5} onPointerDown={(e) => { e.stopPropagation(); push(); setDrag({ kind: 'endpoint', id: r.id, end: 'a' }); }} style={{ cursor: 'grab' }} />
                  <circle cx={sx(r.x2)} cy={sy(r.y2)} r={10} fill={color} stroke={bg} strokeWidth={2.5} onPointerDown={(e) => { e.stopPropagation(); push(); setDrag({ kind: 'endpoint', id: r.id, end: 'b' }); }} style={{ cursor: 'grab' }} />
                </>
              )}
            </g>
          );
        })}

        {markers.map(m => {
          const isSel = m.id === selectedMarkerId;
          const px = sx(m.x), py = sy(m.y);
          const ic = m.kind === 'stage' ? 'S' : m.kind === 'parking' ? 'P' : m.kind === 'accessible' ? '♿' : m.kind === 'bar' ? '🍺' : m.kind === 'bathroom' ? '🚻' : m.kind === 'exit' ? '←' : m.kind === 'info' ? 'i' : '↑';
          return (
            <g key={m.id} onPointerDown={(e) => { e.stopPropagation(); setSelectedMarkerId(m.id); setSelectedRowId(null); push(); setDrag({ kind: 'marker', id: m.id }); }} style={{ cursor: 'grab' }}>
              <circle cx={px} cy={py} r={22} fill={isSel ? '#FF5A5F' : (isDark ? '#1a1a1f' : '#f3f4f6')} stroke={isSel ? '#FF5A5F' : fg} strokeWidth={2} opacity={0.95} />
              <text x={px} y={py + 5} textAnchor="middle" fontSize={16} fontWeight={700} fill={isSel ? '#fff' : fg} pointerEvents="none">{ic}</text>
              {m.label && <text x={px} y={py + 36} textAnchor="middle" fontSize={10} fill={muted} style={{ paintOrder: 'stroke', stroke: bg, strokeWidth: 3 }} pointerEvents="none">{m.label}</text>}
            </g>
          );
        })}
        {showPeople && (() => {
          const PAD_X = 60, PAD_Y = 40;
          const dims = data.container_dimensions || { width_m: 25, height_m: 20 };
          const W = Number(dims.width_m) || 25, H = Number(dims.height_m) || 20;
          const scale = Math.min((VW - 2*PAD_X)/W, (VH - 2*PAD_Y)/H);
          const drawW = W * scale, drawH = H * scale;
          const left = VW/2 - drawW/2, top = VH/2 - drawH/2;
          const ph = 1.7 * scale * 0.6;
          const ppl = [
            { x: left - 30, y: top + drawH + 30 },
            { x: left + drawW + 30, y: top + drawH + 30 },
            { x: left - 30, y: top + drawH * 0.5 },
            { x: left + drawW + 30, y: top + drawH * 0.5 },
            { x: left + drawW * 0.5, y: top + drawH + 40 },
          ];
          return ppl.map((p, i) => (
            <g key={`pp-${i}`} opacity={0.55} pointerEvents="none">
              <circle cx={p.x} cy={p.y - ph * 0.75} r={ph * 0.16} fill={fg} />
              <rect x={p.x - ph * 0.18} y={p.y - ph * 0.55} width={ph * 0.36} height={ph * 0.55} rx={ph * 0.08} fill={fg} />
            </g>
          ));
        })()}
      </svg>

      {selectedRow && (
        <div className="border-t p-3 space-y-2" style={{ borderColor: border, background: fieldBg, color: fg }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ background: zoneOf(selectedRow.zone_id)?.color || '#3B82F6' }} />
              <span className="text-sm font-semibold">Fila {selectedRow.label_start} · {selectedRow.kind === 'bench' ? 'Grada' : `${selectedRow.count} asientos`}</span>
            </div>
            <button onClick={() => setSelectedRowId(null)} className="w-7 h-7 text-lg flex items-center justify-center" style={{ color: muted }}>×</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Asientos</span>
              <input type="number" min={1} max={100} value={selectedRow.count} onChange={(e) => updRow(selectedRow.id, { count: Math.max(1, Number(e.target.value) || 1) })} className="border rounded-lg px-2 py-1.5" style={{ background: bg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Curva (°)</span>
              <input type="number" min={-180} max={180} value={selectedRow.curve} onChange={(e) => updRow(selectedRow.id, { curve: Number(e.target.value) || 0 })} className="border rounded-lg px-2 py-1.5" style={{ background: bg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Etiqueta</span>
              <input type="text" maxLength={3} value={selectedRow.label_start} onChange={(e) => updRow(selectedRow.id, { label_start: e.target.value.toUpperCase().slice(0, 3) })} className="border rounded-lg px-2 py-1.5" style={{ background: bg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Zona</span>
              <select value={selectedRow.zone_id} onChange={(e) => updRow(selectedRow.id, { zone_id: e.target.value })} className="border rounded-lg px-2 py-1.5" style={{ background: bg, borderColor: border, color: fg }}>
                {zones.filter((z: any) => !z.parent_id).map((z: any) => <option key={z.id} value={z.id}>{z.name}</option>)}
              </select>
            </label>
          </div>
          <div className="flex items-center gap-2 pt-1 flex-wrap">
            <button onClick={() => updRow(selectedRow.id, { kind: selectedRow.kind === 'bench' ? 'seats' : 'bench' })} className="text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: border, color: fg, background: bg }}>
              {selectedRow.kind === 'bench' ? '→ Asientos' : '→ Grada continua'}
            </button>
            {selectedRow.skips && selectedRow.skips.length > 0 && (
              <button onClick={() => updRow(selectedRow.id, { skips: [] })} className="text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: border, color: '#f59e0b', background: bg }}>
                Restaurar {selectedRow.skips.length} asiento{selectedRow.skips.length > 1 ? 's' : ''} roto{selectedRow.skips.length > 1 ? 's' : ''}
              </button>
            )}
            <button onClick={() => delRow(selectedRow.id)} className="text-xs px-3 py-1.5 rounded-lg border text-red-500 ml-auto" style={{ borderColor: border, background: bg }}>Eliminar fila</button>
          </div>
          <div className="text-[10px] opacity-70 pt-1">Arrastrá los círculos en los extremos para mover. Toca un asiento (con la fila seleccionada) para marcar/desmarcar roto.</div>
        </div>
      )}

      {selectedMarker && (
        <div className="border-t p-3 space-y-2" style={{ borderColor: border, background: fieldBg, color: fg }}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Punto · {selectedMarker.label}</span>
            <button onClick={() => setSelectedMarkerId(null)} className="w-7 h-7 text-lg flex items-center justify-center" style={{ color: muted }}>×</button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Nombre</span>
              <input type="text" value={selectedMarker.label} onChange={(e) => updMarker(selectedMarker.id, { label: e.target.value })} className="border rounded-lg px-2 py-1.5" style={{ background: bg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Tipo</span>
              <select value={selectedMarker.kind} onChange={(e) => updMarker(selectedMarker.id, { kind: e.target.value as any })} className="border rounded-lg px-2 py-1.5" style={{ background: bg, borderColor: border, color: fg }}>
                <option value="entrance">Entrada</option>
                <option value="exit">Salida</option>
                <option value="parking">Parqueo</option>
                <option value="accessible">Accesible</option>
                <option value="bar">Bar</option>
                <option value="bathroom">Baños</option>
                <option value="stage">Escenario</option>
                <option value="info">Info</option>
              </select>
            </label>
          </div>
          <button onClick={() => delMarker(selectedMarker.id)} className="text-xs px-3 py-1.5 rounded-lg border text-red-500" style={{ borderColor: border, background: bg }}>Eliminar punto</button>
        </div>
      )}

      <div className="flex items-center justify-between px-3 py-2 border-t text-[10px]" style={{ borderColor: border, color: muted }}>
        <span>Toca fila para editar · toca asiento para marcar roto · arrastra extremos y puntos · Ctrl+Z deshace</span>
        <button onClick={regenFromWizard} className="hover:underline" style={{ color: muted }}>↺ Regenerar desde wizard</button>
      </div>
    </div>
  );
}
