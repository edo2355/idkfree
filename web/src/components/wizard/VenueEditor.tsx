import { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { containerOutline, ringPath, wedgePath, innerFraction, rectPath } from '../../data/zoneGeometry';

const VW = 900, VH = 560, PAD_X = 60, PAD_Y = 40;
const SNAP = 1;

interface Props { data: any; theme: 'light' | 'dark'; onChange?: (patch: any) => void; }
interface SeatDot { x: number; y: number; row: number; col: number; }
interface ZoneShape { zone: any; path: string; color: string; label: { x: number; y: number }; seats: SeatDot[]; }
interface ExitPos { x: number; y: number; type: string; }
interface Hist { zones: any[]; curves: any[]; rows: any[]; exits: any[]; stage_config: any; manual_seats: any; }

const RING_SHAPES = new Set(['capsule','oval','circular','horseshoe']);
const FAN_SHAPES = new Set(['fan','wedge','semicircle']);

export default function VenueEditor({ data, theme, onChange }: Props) {
  const isDark = theme === 'dark';
  const bg = isDark ? '#0a0a0a' : '#ffffff';
  const fg = isDark ? '#f2f2f3' : '#111827';
  const muted = isDark ? '#a3a3aa' : '#6b7280';
  const border = isDark ? '#26262b' : '#e5e7eb';
  const fieldBg = isDark ? '#141418' : '#f9fafb';
  const stageStroke = '#FF5A5F';
  const stageFill = isDark ? 'rgba(255,90,95,0.18)' : 'rgba(255,90,95,0.12)';

  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drag, setDrag] = useState<null | { kind: 'stage' | 'exit'; id: string }>(null);
  const [history, setHistory] = useState<Hist[]>([]);
  const [future, setFuture] = useState<Hist[]>([]);

  const zones = data.zones || [];
  const curves = data.curves || [];
  const rows = data.rows || [];
  const exits = data.exits || [];
  const stageConfig = data.stage_config || {};
  const manualSeats = data.manual_seats || {};

  const snapshot = (): Hist => ({
    zones: JSON.parse(JSON.stringify(zones)),
    curves: JSON.parse(JSON.stringify(curves)),
    rows: JSON.parse(JSON.stringify(rows)),
    exits: JSON.parse(JSON.stringify(exits)),
    stage_config: JSON.parse(JSON.stringify(stageConfig)),
    manual_seats: JSON.parse(JSON.stringify(manualSeats)),
  });

  const pushHistory = useCallback(() => {
    setHistory((h) => [...h.slice(-29), snapshot()]);
    setFuture([]);
  }, [zones, curves, rows, exits, stageConfig, manualSeats]);

  const undo = useCallback(() => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setFuture((f) => [snapshot(), ...f.slice(0, 29)]);
    setHistory((h) => h.slice(0, -1));
    onChange?.(prev);
  }, [history, onChange, snapshot]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory((h) => [...h, snapshot()]);
    setFuture((f) => f.slice(1));
    onChange?.(next);
  }, [future, onChange, snapshot]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      const inField = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
      else if (e.key === 'Escape') setSelectedId(null);
      else if ((e.key === 'Delete' || e.key === 'Backspace') && !inField && selectedId && onChange) {
        pushHistory();
        onChange({
          zones: zones.filter((z: any) => z.id !== selectedId && z.parent_id !== selectedId),
          rows: rows.filter((r: any) => r.zone_id !== selectedId),
          curves: curves.filter((c: any) => c.zone_id !== selectedId),
        });
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, selectedId, zones, rows, curves, onChange, pushHistory]);

  useEffect(() => {
    if (!drag) return;
    const svg = svgRef.current;
    if (!svg) return;
    const onMove = (e: PointerEvent) => {
      const pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const p = pt.matrixTransform(ctm.inverse());
      const dims = data.container_dimensions || { width_m: 25, height_m: 20 };
      const W = Number(dims.width_m) || 25, H = Number(dims.height_m) || 20;
      const scale = Math.min((VW - 2 * PAD_X) / W, (VH - 2 * PAD_Y) / H);
      const drawW = W * scale, drawH = H * scale;
      const left = VW / 2 - drawW / 2, top = VH / 2 - drawH / 2;
      let xPct = ((p.x - left) / drawW) * 100;
      let yPct = ((p.y - top) / drawH) * 100;
      xPct = Math.round(xPct / SNAP) * SNAP;
      yPct = Math.round(yPct / SNAP) * SNAP;
      xPct = Math.max(0, Math.min(100, xPct));
      yPct = Math.max(0, Math.min(100, yPct));
      if (drag.kind === 'stage') {
        onChange?.({ stage_config: { ...stageConfig, x_pct: xPct, y_pct: yPct } });
      } else if (drag.kind === 'exit') {
        const idx = Number(drag.id);
        onChange?.({ exits: exits.map((ex: any, i: number) => i === idx ? { ...ex, x_pct: xPct, y_pct: yPct } : ex) });
      }
    };
    const onUp = () => setDrag(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [drag, data, stageConfig, exits, onChange]);

  const toggleSeat = (zoneId: string, row: number, col: number) => {
    if (!onChange) return;
    pushHistory();
    const key = `${zoneId}:${row}:${col}`;
    const cur = manualSeats[key] || 'available';
    const next = cur === 'available' ? 'removed' : cur === 'removed' ? 'reserved' : 'available';
    const ns = { ...manualSeats };
    if (next === 'available') delete ns[key];
    else ns[key] = next;
    onChange({ manual_seats: ns });
  };

  const model = useMemo(() => {
    const dims = data.container_dimensions || { width_m: 25, height_m: 20 };
    const W = Number(dims.width_m) || 25, H = Number(dims.height_m) || 20;
    const shape = data.container_shape || 'rectangular';
    const scale = Math.min((VW - 2 * PAD_X) / W, (VH - 2 * PAD_Y) / H);
    const drawW = W * scale, drawH = H * scale;
    const cx = VW / 2, cy = VH / 2;
    const left = cx - drawW / 2, top = cy - drawH / 2;
    const sc = data.stage_config || {};
    const isSports = data.event_kind === 'sports';
    const stageWM = Number(sc.width_m) || 15, stageDM = Number(sc.depth_m) || 10;
    const stagePos = sc.position || 'front';
    const innerT = innerFraction(W, H, stageWM, stageDM);
    const R = Math.min(drawW, drawH) / 2;

    const parents = zones.filter((z: any) => !z.parent_id);
    const childrenOf = (pid: string) => zones.filter((z: any) => z.parent_id === pid);
    const zshapes: ZoneShape[] = [];

    const defaultPattern = (z: any): string => {
      const c = curves.find((cc: any) => cc.zone_id === z.id);
      if (c?.pattern) return c.pattern;
      if (RING_SHAPES.has(shape)) return 'arcs';
      if (FAN_SHAPES.has(shape)) return 'radial_sectors';
      return 'straight';
    };
    const angleOffsetRad = (zid: string): number => {
      const c = curves.find((cc: any) => cc.zone_id === zid);
      return ((c?.angle_offset || 0) * Math.PI) / 180;
    };

    const seatsForRing = (z: any, rInF: number, rOutF: number, arcStart: number, arcSpan: number): SeatDot[] => {
      const rc = rows.find((r: any) => r.zone_id === z.id);
      const nR = rc?.row_count || 8, nC = rc?.seats_per_row || 16;
      const out: SeatDot[] = [];
      const rIn = R * rInF, rOut = R * rOutF;
      const ratioH = drawH / Math.max(drawW, 1);
      for (let r = 0; r < nR; r++) {
        const rr = rIn + (r / Math.max(1, nR - 1)) * (rOut - rIn);
        for (let c = 0; c < nC; c++) {
          const a = arcStart + (c / Math.max(1, nC - 1)) * arcSpan;
          out.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr * ratioH, row: r, col: c });
        }
      }
      return out;
    };
    const seatsForWedge = (z: any, rInF: number, rOutF: number, a0: number, a1: number): SeatDot[] => {
      const rc = rows.find((r: any) => r.zone_id === z.id);
      const nR = rc?.row_count || 8, nC = rc?.seats_per_row || 16;
      const out: SeatDot[] = [];
      const rIn = R * rInF, rOut = R * rOutF;
      const span = a1 - a0;
      for (let r = 0; r < nR; r++) {
        const rr = rIn + (r / Math.max(1, nR - 1)) * (rOut - rIn);
        for (let c = 0; c < nC; c++) {
          const a = a0 + (c / Math.max(1, nC - 1)) * span;
          out.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, row: r, col: c });
        }
      }
      return out;
    };
    const seatsForRect = (z: any, x0: number, y0: number, w: number, h: number): SeatDot[] => {
      const rc = rows.find((r: any) => r.zone_id === z.id);
      const nR = rc?.row_count || 8, nC = rc?.seats_per_row || 16;
      const out: SeatDot[] = [];
      const px = w * 0.06, py = h * 0.14;
      for (let r = 0; r < nR; r++) {
        const yy = y0 + py + (r / Math.max(1, nR - 1)) * (h - 2 * py);
        for (let c = 0; c < nC; c++) {
          out.push({ x: x0 + px + (c / Math.max(1, nC - 1)) * (w - 2 * px), y: yy, row: r, col: c });
        }
      }
      return out;
    };

    const parentCount = Math.max(1, parents.length);
    parents.forEach((z: any, i: number) => {
      const pat = defaultPattern(z);
      const isRing = pat === 'arcs' || pat === 'bowl_360';
      const isRadial = pat === 'radial_sectors' || pat === 'fan' || pat === 'fan_with_center';
      const off = angleOffsetRad(z.id);

      if (isRing) {
        const avail = 1 - innerT, tPer = avail / parentCount;
        const t0 = innerT + i * tPer, t1 = t0 + tPer * 0.92;
        const path = ringPath(shape, cx, cy, drawW, drawH, t0, t1);
        const midT = (t0 + t1) / 2;
        zshapes.push({ zone: z, path, color: z.color || '#3B82F6', label: { x: cx, y: cy - midT * R }, seats: seatsForRing(z, midT * 0.94, midT * 1.04, -Math.PI / 2 + off, Math.PI * 2 * 0.94) });
        childrenOf(z.id).forEach((cz: any) => {
          const cpat = defaultPattern(cz);
          const coff = angleOffsetRad(cz.id);
          if (cpat === 'radial_sectors' || cpat === 'fan') {
            const full = cpat === 'radial_sectors' || stagePos === 'center';
            const a0 = (full ? -Math.PI / 2 : 0) + coff;
            const a1 = a0 + (full ? Math.PI * 2 : Math.PI);
            const rOuter = R * Math.max(0.42, midT * 1.02);
            const rInner = Math.max(R * innerT, R * midT * 0.85);
            const path = wedgePath(cx, cy, rInner, rOuter, a0, a1);
            const midA = (a0 + a1) / 2;
            zshapes.push({
              zone: cz, path, color: cz.color || '#FF5A5F',
              label: { x: cx + Math.cos(midA) * (rInner + rOuter) / 2 * 0.9, y: cy + Math.sin(midA) * (rInner + rOuter) / 2 * 0.9 },
              seats: seatsForWedge(cz, midT * 0.9, midT * 1.01, a0, a1),
            });
          } else {
            const bandH = (drawH * (t1 - t0)) * 0.7;
            const y0 = top + drawH * t0 + (drawH * (t1 - t0) - bandH) / 2;
            const path = rectPath(left + drawW * 0.15, y0, drawW * 0.7, bandH);
            zshapes.push({ zone: cz, path, color: cz.color || '#FF5A5F', label: { x: cx, y: y0 + bandH / 2 }, seats: seatsForRect(cz, left + drawW * 0.15, y0, drawW * 0.7, bandH) });
          }
        });
      } else if (isRadial) {
        const full = pat === 'radial_sectors' || stagePos === 'center';
        const totalDeg = full ? 360 : 180;
        const startBase = full ? -90 : 180;
        const perAngle = totalDeg / parentCount;
        const a0 = ((startBase + i * perAngle) * Math.PI) / 180 + off;
        const a1 = ((startBase + (i + 1) * perAngle) * Math.PI) / 180 + off;
        const rIn = R * Math.max(innerT, 0.16);
        const rOut = R * 0.46;
        const path = wedgePath(cx, cy, rIn, rOut, a0, a1);
        const midA = (a0 + a1) / 2;
        zshapes.push({ zone: z, path, color: z.color || '#3B82F6', label: { x: cx + Math.cos(midA) * (rIn + rOut) / 2 * 0.85, y: cy + Math.sin(midA) * (rIn + rOut) / 2 * 0.85 }, seats: seatsForWedge(z, 0.18, 0.44, a0, a1) });
      } else {
        const bandH = drawH / parentCount;
        const y0 = top + i * bandH;
        const path = rectPath(left, y0, drawW, bandH * 0.9);
        zshapes.push({ zone: z, path, color: z.color || '#3B82F6', label: { x: cx, y: y0 + bandH * 0.45 }, seats: seatsForRect(z, left, y0, drawW, bandH * 0.9) });
      }
    });

    const stageW = stageWM * scale * 0.85, stageH = stageDM * scale * 0.85;
    let stageX: number, stageY: number;
    if (sc.x_pct != null && sc.y_pct != null) {
      stageX = left + (sc.x_pct / 100) * drawW - stageW / 2;
      stageY = top + (sc.y_pct / 100) * drawH - stageH / 2;
    } else {
      stageX = cx - stageW / 2; stageY = cy - stageH / 2;
      if (!isSports) {
        if (stagePos === 'front') stageY = top + drawH * 0.06;
        else if (stagePos === 'back') stageY = top + drawH * 0.94 - stageH;
        else if (stagePos === 'thrust') stageY = top + drawH * 0.04;
      }
    }
    const exitPos: ExitPos[] = (data.exits || []).map((ex: any) => ({ x: left + (ex.x_pct / 100) * drawW, y: top + (ex.y_pct / 100) * drawH, type: ex.type || 'main' }));
    const totalSeats = zshapes.reduce((s, z) => s + z.seats.length, 0);
    return { shape, cx, cy, drawW, drawH, left, top, zones: zshapes, stage: { x: stageX, y: stageY, w: stageW, h: stageH, isSports }, exits: exitPos, containerPath: containerOutline(shape, cx, cy, drawW, drawH), totalSeats };
  }, [data, zones, curves, rows]);

  const selectedZone = zones.find((z: any) => z.id === selectedId);
  const selectedRow = rows.find((r: any) => r.zone_id === selectedId);
  const selectedCurve = curves.find((c: any) => c.zone_id === selectedId);

  const updZone = (id: string, patch: any) => { if (!onChange) return; pushHistory(); onChange({ zones: zones.map((z: any) => z.id === id ? { ...z, ...patch } : z) }); };
  const updRow = (zoneId: string, patch: any) => { if (!onChange) return; pushHistory(); const ex = rows.some((r: any) => r.zone_id === zoneId); const next = ex ? rows.map((r: any) => r.zone_id === zoneId ? { ...r, ...patch } : r) : [...rows, { zone_id: zoneId, row_count: 8, seats_per_row: 16, ...patch }]; onChange({ rows: next }); };
  const updCurve = (zoneId: string, patch: any) => { if (!onChange) return; pushHistory(); const ex = curves.some((c: any) => c.zone_id === zoneId); const next = ex ? curves.map((c: any) => c.zone_id === zoneId ? { ...c, ...patch } : c) : [...curves, { zone_id: zoneId, pattern: patch.pattern || 'arcs', ...patch }]; onChange({ curves: next }); };
  const addZone = () => { if (!onChange) return; pushHistory(); const id = 'z_' + Math.random().toString(36).slice(2, 8); onChange({ zones: [...zones, { id, name: `Zona ${zones.length + 1}`, color: '#3B82F6', level: 1, seating_type: 'fixed' }] }); setSelectedId(id); };
  const addSubZone = (pid: string) => { if (!onChange) return; pushHistory(); const id = 'z_' + Math.random().toString(36).slice(2, 8); onChange({ zones: [...zones, { id, parent_id: pid, name: 'Sub', color: '#FF5A5F', level: 1, seating_type: 'fixed' }] }); setSelectedId(id); };
  const delZone = (id: string) => { if (!onChange) return; pushHistory(); onChange({ zones: zones.filter((z: any) => z.id !== id && z.parent_id !== id), rows: rows.filter((r: any) => r.zone_id !== id), curves: curves.filter((c: any) => c.zone_id !== id) }); setSelectedId(null); };

  const fnameBase = String(data.event_subtype || 'venue').replace(/[^a-z0-9-]/gi, '-').toLowerCase();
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
  const exportPng = async () => {
    const svg = svgRef.current; if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(VW)); clone.setAttribute('height', String(VH));
    const xml = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([xml], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = VW * 2; c.height = VH * 2;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => {
          if (b) { const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = `${fnameBase}-${Date.now()}.png`; a.click(); URL.revokeObjectURL(u); }
          URL.revokeObjectURL(url); resolve();
        });
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(); };
      img.src = url;
    });
  };

  const wM = data.container_dimensions?.width_m || 25;
  const hM = data.container_dimensions?.height_m || 20;

  return (
    <div className="w-full relative" style={{ background: bg }}>
      <div className="flex items-center justify-between px-3 py-2 border-b flex-wrap gap-2" style={{ borderColor: border }}>
        <span className="text-xs font-mono uppercase tracking-wider" style={{ color: muted }}>
          {model.shape} · {zones.filter((z: any) => !z.parent_id).length} zona{zones.filter((z: any) => !z.parent_id).length === 1 ? '' : 's'}
          {zones.some((z: any) => z.parent_id) ? ` + ${zones.filter((z: any) => z.parent_id).length} sub` : ''}
          {' · '}{model.totalSeats} asientos
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button onClick={undo} disabled={history.length === 0} title="Deshacer (Cmd+Z)" className="text-xs px-2 py-1 rounded border disabled:opacity-30" style={{ borderColor: border, color: fg, background: fieldBg }}>↶</button>
          <button onClick={redo} disabled={future.length === 0} title="Rehacer (Cmd+Shift+Z)" className="text-xs px-2 py-1 rounded border disabled:opacity-30" style={{ borderColor: border, color: fg, background: fieldBg }}>↷</button>
          <button onClick={addZone} className="text-xs px-2 py-1 rounded border" style={{ borderColor: border, color: fg, background: fieldBg }}>+ Zona</button>
          {selectedZone && !selectedZone.parent_id && (
            <button onClick={() => addSubZone(selectedZone.id)} className="text-xs px-2 py-1 rounded border" style={{ borderColor: border, color: fg, background: fieldBg }}>+ Sub</button>
          )}
          {selectedZone && (
            <button onClick={() => delZone(selectedZone.id)} className="text-xs px-2 py-1 rounded border text-red-500" style={{ borderColor: border, background: fieldBg }}>×</button>
          )}
          <button onClick={exportSvg} className="text-xs px-2 py-1 rounded border" style={{ borderColor: border, color: fg, background: fieldBg }}>↓SVG</button>
          <button onClick={exportPng} className="text-xs px-2 py-1 rounded border" style={{ borderColor: border, color: fg, background: fieldBg }}>↓PNG</button>
          <span className="text-xs font-mono uppercase tracking-wider" style={{ color: muted }}>{wM}×{hM}m</span>
        </div>
      </div>

      <svg ref={svgRef} viewBox={`0 0 ${VW} ${VH}`} style={{ display: 'block', width: '100%', height: 'auto', maxHeight: '70vh' }} preserveAspectRatio="xMidYMid meet">
        <path d={model.containerPath} fill={isDark ? 'rgba(59,130,246,0.04)' : 'rgba(59,130,246,0.03)'} stroke="#3b82f6" strokeWidth={2} strokeDasharray="8 6" />
        {model.zones.map((z: ZoneShape, i: number) => {
          const isSel = z.zone.id === selectedId;
          const isSub = !!z.zone.parent_id;
          return (
            <g key={i}>
              <path d={z.path} fill={z.color} fillOpacity={isSel ? 0.30 : (isSub ? 0.20 : 0.16)} stroke={z.color} strokeWidth={isSel ? 3 : (isSub ? 2 : 1.5)} strokeDasharray={isSub ? '6 4' : ''} onClick={(e) => { e.stopPropagation(); setSelectedId(z.zone.id); }} style={{ cursor: 'pointer' }} />
              {z.seats.map((s, j) => {
                const key = `${z.zone.id}:${s.row}:${s.col}`;
                const st = manualSeats[key] || 'available';
                const fill = st === 'removed' ? bg : (st === 'reserved' ? '#f59e0b' : z.color);
                const stroke = st === 'removed' ? z.color : 'none';
                return (
                  <circle key={j} cx={s.x} cy={s.y} r={st === 'available' ? 1.7 : 2.1} fill={fill} stroke={stroke} strokeWidth={1} fillOpacity={st === 'available' ? 0.85 : 0.65} onClick={(e) => { e.stopPropagation(); toggleSeat(z.zone.id, s.row, s.col); }} style={{ cursor: 'pointer' }} />
                );
              })}
              <text x={z.label.x} y={z.label.y} textAnchor="middle" fontSize={isSub ? 9 : 11} fontWeight={600} fill={fg} style={{ paintOrder: 'stroke', stroke: bg, strokeWidth: 4, pointerEvents: 'none' }}>{z.zone.name}</text>
            </g>
          );
        })}
        <rect x={model.stage.x} y={model.stage.y} width={model.stage.w} height={model.stage.h} rx={8} fill={stageFill} stroke={stageStroke} strokeWidth={2} onPointerDown={(e) => { e.stopPropagation(); pushHistory(); setDrag({ kind: 'stage', id: 'stage' }); }} style={{ cursor: 'move' }} />
        <text x={model.stage.x + model.stage.w / 2} y={model.stage.y + model.stage.h / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={stageStroke} pointerEvents="none">{model.stage.isSports ? 'CANCHA' : 'ESCENARIO'}</text>
        {model.exits.map((e, i) => (
          <g key={i} onPointerDown={(ev) => { ev.stopPropagation(); pushHistory(); setDrag({ kind: 'exit', id: String(i) }); }} style={{ cursor: 'move' }}>
            <circle cx={e.x} cy={e.y} r={16} fill="transparent" />
            <rect x={e.x - 8} y={e.y - 8} width={16} height={16} rx={3} fill={bg} stroke={fg} strokeWidth={1.5} pointerEvents="none" />
            <text x={e.x} y={e.y + 3} textAnchor="middle" fontSize={9} fontWeight={700} fill={fg} pointerEvents="none">{e.type === 'stage' ? 'S' : '↑'}</text>
          </g>
        ))}
      </svg>

      {selectedZone && (
        <div className="border-t p-3 space-y-2" style={{ borderColor: border, background: bg, color: fg }}>
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: muted }}>
            Inspector · {selectedZone.name}{selectedZone.parent_id && <span className="ml-2 text-[10px] opacity-70">(sub-zona)</span>}
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Nombre</span>
              <input key={selectedZone.id + '-n'} defaultValue={selectedZone.name || ''} onBlur={(e) => updZone(selectedZone.id, { name: e.target.value })} className="border rounded px-2 py-1" style={{ background: fieldBg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Color</span>
              <input type="color" value={selectedZone.color || '#3B82F6'} onChange={(e) => updZone(selectedZone.id, { color: e.target.value })} className="border rounded h-8 cursor-pointer" style={{ borderColor: border, background: fieldBg }} />
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Filas</span>
              <input type="number" min={1} max={30} value={selectedRow?.row_count ?? 8} onChange={(e) => updRow(selectedZone.id, { row_count: Number(e.target.value) })} className="border rounded px-2 py-1" style={{ background: fieldBg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Asientos/fila</span>
              <input type="number" min={1} max={80} value={selectedRow?.seats_per_row ?? 16} onChange={(e) => updRow(selectedZone.id, { seats_per_row: Number(e.target.value) })} className="border rounded px-2 py-1" style={{ background: fieldBg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Forma</span>
              <select value={selectedCurve?.pattern || ''} onChange={(e) => updCurve(selectedZone.id, { pattern: e.target.value })} className="border rounded px-2 py-1" style={{ background: fieldBg, borderColor: border, color: fg }}>
                <option value="">Auto</option>
                <option value="arcs">Arcos (anillo)</option>
                <option value="bowl_360">Anillo 360°</option>
                <option value="radial_sectors">Sectores radiales</option>
                <option value="fan">Abanico</option>
                <option value="fan_with_center">Abanico + centro</option>
                <option value="straight">Recta</option>
              </select>
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Rotación (°)</span>
              <input type="number" min={-180} max={180} value={selectedCurve?.angle_offset ?? 0} onChange={(e) => updCurve(selectedZone.id, { pattern: selectedCurve?.pattern || 'radial_sectors', angle_offset: Number(e.target.value) })} className="border rounded px-2 py-1" style={{ background: fieldBg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Nivel</span>
              <input type="number" min={1} max={10} value={selectedZone.level || 1} onChange={(e) => updZone(selectedZone.id, { level: Number(e.target.value) })} className="border rounded px-2 py-1" style={{ background: fieldBg, borderColor: border, color: fg }} />
            </label>
          </div>
          <div className="text-[10px] opacity-60 mt-1">
            Clic asiento: disponible→bloqueado→reservado. Arrastra escenario o salidas. Del borra zona. Cmd/Ctrl+Z deshace.
          </div>
        </div>
      )}
    </div>
  );
}
