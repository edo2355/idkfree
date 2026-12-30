import { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { containerOutline, ringPath, wedgePath, innerFraction, rectPath } from '../../data/zoneGeometry';

const VW = 900, VH = 560, PAD_X = 40, PAD_Y = 40;

interface Props { data: any; theme: 'light' | 'dark'; onChange?: (patch: any) => void; }
interface SeatDot { x: number; y: number; row: number; col: number; }
interface ZoneShape { zone: any; path: string; color: string; label: { x: number; y: number }; seats: SeatDot[]; isSub: boolean; }
interface ExitPos { x: number; y: number; type: string; }
type Axis = 'x' | 'y';

const RING_SHAPES = new Set(['capsule','oval','circular','horseshoe']);
const FAN_SHAPES = new Set(['fan','wedge','semicircle']);

export default function VenueEditor({ data, theme, onChange }: Props) {
  const isDark = theme === 'dark';
  const bg = isDark ? '#0a0a0a' : '#ffffff';
  const panelBg = isDark ? '#111114' : '#fafafa';
  const fg = isDark ? '#f2f2f3' : '#111827';
  const muted = isDark ? '#a3a3aa' : '#6b7280';
  const border = isDark ? '#222226' : '#e5e7eb';
  const fieldBg = isDark ? '#0f0f12' : '#ffffff';
  const stageStroke = '#FF5A5F';
  const stageFill = isDark ? 'rgba(255,90,95,0.18)' : 'rgba(255,90,95,0.12)';

  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drag, setDrag] = useState<null | { kind: 'stage' | 'exit'; id: string }>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [future, setFuture] = useState<any[]>([]);

  const zones = data.zones || [];
  const curves = data.curves || [];
  const rows = data.rows || [];
  const exits = data.exits || [];
  const stageConfig = data.stage_config || {};
  const manualSeats = data.manual_seats || {};

  const snapshot = () => ({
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
  }, [history, onChange]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory((h) => [...h, snapshot()]);
    setFuture((f) => f.slice(1));
    onChange?.(next);
  }, [future, onChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      const inField = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
      else if (e.key === 'Escape') { setSelectedId(null); }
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
      const scale = Math.min((VW - 2*PAD_X)/W, (VH - 2*PAD_Y)/H);
      const drawW = W * scale, drawH = H * scale;
      const left = VW/2 - drawW/2, top = VH/2 - drawH/2;
      let xPct = ((p.x - left) / drawW) * 100;
      let yPct = ((p.y - top) / drawH) * 100;
      xPct = Math.max(0, Math.min(100, Math.round(xPct)));
      yPct = Math.max(0, Math.min(100, Math.round(yPct)));
      if (drag.kind === 'stage') {
        onChange?.({ stage_config: { ...stageConfig, x_pct: xPct, y_pct: yPct } });
      } else {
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
    const scale = Math.min((VW - 2*PAD_X)/W, (VH - 2*PAD_Y)/H);
    const drawW = W * scale, drawH = H * scale;
    const cx = VW/2, cy = VH/2;
    const left = cx - drawW/2, top = cy - drawH/2;
    const sc = data.stage_config || {};
    const isSports = data.event_kind === 'sports';
    const stageWM = Number(sc.width_m) || 15, stageDM = Number(sc.depth_m) || 10;
    const stagePos = sc.position || 'front';
    const innerT = innerFraction(W, H, stageWM, stageDM);
    const R = Math.min(drawW, drawH) / 2;
    const ratioH = drawH / Math.max(drawW, 1);

    const parents = zones.filter((z: any) => !z.parent_id);
    const childrenOf = (pid: string) => zones.filter((z: any) => z.parent_id === pid);
    const zshapes: ZoneShape[] = [];

    const getAxis = (zid: string): Axis => {
      const r = rows.find((rr: any) => rr.zone_id === zid);
      return r?.row_axis === 'y' ? 'y' : 'x';
    };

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

    // axis 'x' -> anillos concéntricos (radio varía por fila, ángulo por asiento)
    // axis 'y' -> filas radiales (ángulo varía por fila, radio por asiento)
    const ringSeats = (rIn: number, rOut: number, a0: number, a1: number, nR: number, nC: number, axis: Axis = 'x'): SeatDot[] => {
      const out: SeatDot[] = [];
      if (axis === 'y') {
        for (let r = 0; r < nR; r++) {
          const a = nR === 1 ? (a0 + a1) / 2 : a0 + (r / (nR - 1)) * (a1 - a0);
          for (let c = 0; c < nC; c++) {
            const rr = nC === 1 ? (rIn + rOut) / 2 : rIn + (c / (nC - 1)) * (rOut - rIn);
            out.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr * ratioH, row: r, col: c });
          }
        }
      } else {
        for (let r = 0; r < nR; r++) {
          const rr = nR === 1 ? (rIn + rOut) / 2 : rIn + (r / (nR - 1)) * (rOut - rIn);
          for (let c = 0; c < nC; c++) {
            const a = nC === 1 ? (a0 + a1) / 2 : a0 + (c / (nC - 1)) * (a1 - a0);
            out.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr * ratioH, row: r, col: c });
          }
        }
      }
      return out;
    };

    const wedgeSeats = (rIn: number, rOut: number, a0: number, a1: number, nR: number, nC: number, axis: Axis = 'x'): SeatDot[] => {
      const out: SeatDot[] = [];
      if (axis === 'y') {
        for (let r = 0; r < nR; r++) {
          const a = nR === 1 ? (a0 + a1) / 2 : a0 + (r / (nR - 1)) * (a1 - a0);
          for (let c = 0; c < nC; c++) {
            const rr = nC === 1 ? (rIn + rOut) / 2 : rIn + (c / (nC - 1)) * (rOut - rIn);
            out.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, row: r, col: c });
          }
        }
      } else {
        for (let r = 0; r < nR; r++) {
          const rr = nR === 1 ? (rIn + rOut) / 2 : rIn + (r / (nR - 1)) * (rOut - rIn);
          for (let c = 0; c < nC; c++) {
            const a = nC === 1 ? (a0 + a1) / 2 : a0 + (c / (nC - 1)) * (a1 - a0);
            out.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, row: r, col: c });
          }
        }
      }
      return out;
    };

    // axis 'x' -> filas horizontales (filas se apilan en Y, asientos a lo largo de X)
    // axis 'y' -> filas verticales (filas se apilan en X, asientos a lo largo de Y)
    const rectSeats = (x0: number, y0: number, w: number, h: number, nR: number, nC: number, axis: Axis = 'x'): SeatDot[] => {
      const out: SeatDot[] = [];
      const padX = w * 0.05, padY = h * 0.12;
      if (axis === 'y') {
        for (let r = 0; r < nR; r++) {
          const xx = nR === 1 ? x0 + w / 2 : x0 + padX + (r / (nR - 1)) * (w - 2 * padX);
          for (let c = 0; c < nC; c++) {
            const yy = nC === 1 ? y0 + h / 2 : y0 + padY + (c / (nC - 1)) * (h - 2 * padY);
            out.push({ x: xx, y: yy, row: r, col: c });
          }
        }
      } else {
        for (let r = 0; r < nR; r++) {
          const yy = nR === 1 ? y0 + h / 2 : y0 + padY + (r / (nR - 1)) * (h - 2 * padY);
          for (let c = 0; c < nC; c++) {
            const xx = nC === 1 ? x0 + w / 2 : x0 + padX + (c / (nC - 1)) * (w - 2 * padX);
            out.push({ x: xx, y: yy, row: r, col: c });
          }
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
      const rc = rows.find((r: any) => r.zone_id === z.id);
      const nR = rc?.row_count || 8, nC = rc?.seats_per_row || 16;
      const axis = getAxis(z.id);

      if (isRing) {
        const avail = 1 - innerT, tPer = avail / parentCount;
        const t0 = innerT + i * tPer, t1 = t0 + tPer * 0.92;
        const path = ringPath(shape, cx, cy, drawW, drawH, t0, t1);
        const midT = (t0 + t1) / 2;
        const seats = ringSeats(
          Math.max(R * innerT * 1.02, R * t0 * 0.99),
          R * t1 * 0.95,
          -Math.PI/2 + off,
          Math.PI * 2 * 0.94,
          nR, nC, axis
        );
        zshapes.push({ zone: z, path, color: z.color || '#3B82F6', label: { x: cx, y: cy - midT * R * 0.85 }, seats, isSub: false });

        childrenOf(z.id).forEach((cz: any) => {
          const cOff = angleOffsetRad(cz.id);
          const crc = rows.find((r: any) => r.zone_id === cz.id);
          const cnR = crc?.row_count || 4, cnC = crc?.seats_per_row || 12;
          const caxis = getAxis(cz.id);
          const ct0 = t0 + (t1 - t0) * 0.10;
          const ct1 = t0 + (t1 - t0) * 0.40;
          const cpath = ringPath(shape, cx, cy, drawW, drawH, ct0, ct1);
          const cseats = ringSeats(R * ct0 * 1.02, R * ct1 * 0.95, -Math.PI/2 + cOff, Math.PI * 2 * 0.94, cnR, cnC, caxis);
          zshapes.push({
            zone: cz, path: cpath, color: cz.color || '#FF5A5F',
            label: { x: cx, y: cy - ((ct0 + ct1) / 2) * R * 0.85 },
            seats: cseats, isSub: true,
          });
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
        const seats = wedgeSeats(rIn * 1.05, rOut * 0.95, a0 + (a1-a0)*0.05, a1 - (a1-a0)*0.05, nR, nC, axis);
        zshapes.push({ zone: z, path, color: z.color || '#3B82F6', label: { x: cx + Math.cos(midA) * (rIn + rOut) / 2 * 0.85, y: cy + Math.sin(midA) * (rIn + rOut) / 2 * 0.85 }, seats, isSub: false });

        const kids = childrenOf(z.id);
        if (kids.length > 0) {
          const k = kids.length;
          kids.forEach((cz: any, j: number) => {
            const crc = rows.find((r: any) => r.zone_id === cz.id);
            const cnR = crc?.row_count || 4, cnC = crc?.seats_per_row || 8;
            const caxis = getAxis(cz.id);
            const ca0 = a0 + (j / k) * (a1 - a0);
            const ca1 = a0 + ((j + 1) / k) * (a1 - a0);
            const cpath = wedgePath(cx, cy, rIn, rOut, ca0, ca1);
            const cseats = wedgeSeats(rIn * 1.05, rOut * 0.95, ca0 + (ca1-ca0)*0.05, ca1 - (ca1-ca0)*0.05, cnR, cnC, caxis);
            const cmidA = (ca0 + ca1) / 2;
            zshapes.push({
              zone: cz, path: cpath, color: cz.color || '#FF5A5F',
              label: { x: cx + Math.cos(cmidA) * (rIn + rOut) / 2 * 0.85, y: cy + Math.sin(cmidA) * (rIn + rOut) / 2 * 0.85 },
              seats: cseats, isSub: true,
            });
          });
        }
      } else {
        const bandH = drawH / parentCount;
        const y0 = top + i * bandH;
        const path = rectPath(left, y0, drawW, bandH * 0.9);
        const seats = rectSeats(left, y0, drawW, bandH * 0.9, nR, nC, axis);
        zshapes.push({ zone: z, path, color: z.color || '#3B82F6', label: { x: cx, y: y0 + bandH * 0.45 }, seats, isSub: false });

        const kids = childrenOf(z.id);
        if (kids.length > 0) {
          const k = kids.length;
          const bandW = drawW, bandHUse = bandH * 0.9;
          const splitHoriz = bandW >= bandHUse; // si la banda es ancha, sub-zonas en columnas
          kids.forEach((cz: any, j: number) => {
            const crc = rows.find((r: any) => r.zone_id === cz.id);
            const cnR = crc?.row_count || 4, cnC = crc?.seats_per_row || 8;
            const caxis = getAxis(cz.id);
            let sx = left, sy = y0, sw = drawW, sh = bandHUse;
            if (splitHoriz) {
              sw = bandW / k; sx = left + j * sw;
            } else {
              sh = bandHUse / k; sy = y0 + j * sh;
            }
            const cpath = rectPath(sx, sy, sw, sh);
            const cseats = rectSeats(sx, sy, sw, sh, cnR, cnC, caxis);
            zshapes.push({
              zone: cz, path: cpath, color: cz.color || '#FF5A5F',
              label: { x: sx + sw / 2, y: sy + sh / 2 },
              seats: cseats, isSub: true,
            });
          });
        }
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
  const children = selectedZone ? zones.filter((z: any) => z.parent_id === selectedZone.id) : [];

  const updZone = (id: string, patch: any) => { if (!onChange) return; pushHistory(); onChange({ zones: zones.map((z: any) => z.id === id ? { ...z, ...patch } : z) }); };
  const updRow = (zoneId: string, patch: any) => { if (!onChange) return; pushHistory(); const ex = rows.some((r: any) => r.zone_id === zoneId); const next = ex ? rows.map((r: any) => r.zone_id === zoneId ? { ...r, ...patch } : r) : [...rows, { zone_id: zoneId, row_count: 8, seats_per_row: 16, row_axis: 'x', ...patch }]; onChange({ rows: next }); };
  const addZone = () => { if (!onChange) return; pushHistory(); const id = 'z_' + Math.random().toString(36).slice(2, 8); onChange({ zones: [...zones, { id, name: `Zona ${zones.length + 1}`, color: '#3B82F6', level: 1, seating_type: 'fixed' }] }); setSelectedId(id); };
  const addSubZone = (pid: string) => { if (!onChange) return; pushHistory(); const id = 'z_' + Math.random().toString(36).slice(2, 8); onChange({ zones: [...zones, { id, parent_id: pid, name: 'Sub', color: '#FF5A5F', level: 1, seating_type: 'fixed' }], rows: [...rows, { zone_id: id, row_count: 4, seats_per_row: 8, row_axis: 'x' }] }); setSelectedId(id); };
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

  const parents = zones.filter((z: any) => !z.parent_id);
  const wM = data.container_dimensions?.width_m || 25;
  const hM = data.container_dimensions?.height_m || 20;
  const selAxis: Axis = selectedRow?.row_axis === 'y' ? 'y' : 'x';
  const selSeatCount = (selectedRow?.row_count ?? 8) * (selectedRow?.seats_per_row ?? 16);

  return (
    <div className="w-full" style={{ background: bg }}>
      {/* Toolbar minimal */}
      <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: border }}>
        <div className="flex items-center gap-1.5">
          <button onClick={undo} disabled={history.length === 0} title="Deshacer (Ctrl+Z)" className="w-8 h-8 rounded-lg border flex items-center justify-center disabled:opacity-30 hover:bg-black/5" style={{ borderColor: border, color: fg }}>↶</button>
          <button onClick={redo} disabled={future.length === 0} title="Rehacer (Ctrl+Shift+Z)" className="w-8 h-8 rounded-lg border flex items-center justify-center disabled:opacity-30 hover:bg-black/5" style={{ borderColor: border, color: fg }}>↷</button>
          <span className="text-[11px] font-mono uppercase tracking-wider ml-2" style={{ color: muted }}>
            {wM}×{hM}m · {model.totalSeats} asientos
          </span>
        </div>
        <button onClick={exportSvg} className="text-xs px-3 h-8 rounded-lg border hover:bg-black/5" style={{ borderColor: border, color: fg }}>↓ SVG</button>
      </div>

      {/* Zone chips */}
      <div className="flex items-center gap-1.5 px-3 py-2 overflow-x-auto border-b" style={{ borderColor: border, background: panelBg, scrollbarWidth: 'none' }}>
        {parents.map((z: any) => {
          const isSel = z.id === selectedId;
          return (
            <button key={z.id} onClick={() => setSelectedId(z.id)} className="flex items-center gap-1.5 px-2.5 h-7 rounded-full text-xs font-medium whitespace-nowrap transition-all" style={{ background: isSel ? z.color : fieldBg, color: isSel ? '#fff' : fg, border: `1px solid ${isSel ? z.color : border}`, boxShadow: isSel ? `0 2px 8px ${z.color}55` : 'none' }}>
              <span className="w-2 h-2 rounded-full" style={{ background: isSel ? '#fff' : z.color }} />
              {z.name}
            </button>
          );
        })}
        <button onClick={addZone} className="flex items-center gap-1 px-2.5 h-7 rounded-full text-xs font-medium whitespace-nowrap border border-dashed hover:bg-black/5" style={{ borderColor: border, color: muted }}>+ Zona</button>
      </div>

      {/* Canvas */}
      <svg ref={svgRef} viewBox={`0 0 ${VW} ${VH}`} style={{ display: 'block', width: '100%', height: 'auto', maxHeight: '60vh' }} preserveAspectRatio="xMidYMid meet" onClick={() => setSelectedId(null)}>
        <path d={model.containerPath} fill={isDark ? 'rgba(59,130,246,0.04)' : 'rgba(59,130,246,0.03)'} stroke="#3b82f6" strokeWidth={2} strokeDasharray="8 6" />
        {model.zones.map((z: ZoneShape, i: number) => {
          const isSel = z.zone.id === selectedId;
          return (
            <g key={i} opacity={selectedId && !isSel ? 0.55 : 1}>
              <path d={z.path} fill={z.color} fillOpacity={isSel ? 0.32 : (z.isSub ? 0.20 : 0.16)} stroke={z.color} strokeWidth={isSel ? 3 : (z.isSub ? 2 : 1.5)} strokeDasharray={z.isSub ? '6 4' : ''} onClick={(e) => { e.stopPropagation(); setSelectedId(z.zone.id); }} style={{ cursor: 'pointer' }} />
              {z.seats.map((s, j) => {
                const key = `${z.zone.id}:${s.row}:${s.col}`;
                const st = manualSeats[key] || 'available';
                const fill = st === 'removed' ? bg : (st === 'reserved' ? '#f59e0b' : z.color);
                const stroke = st === 'removed' ? z.color : 'none';
                return <circle key={j} cx={s.x} cy={s.y} r={st === 'available' ? 2.4 : 2.8} fill={fill} stroke={stroke} strokeWidth={1} fillOpacity={st === 'available' ? 0.92 : 0.72} onClick={(e) => { e.stopPropagation(); toggleSeat(z.zone.id, s.row, s.col); }} style={{ cursor: 'pointer' }} />;
              })}
              <text x={z.label.x} y={z.label.y} textAnchor="middle" fontSize={z.isSub ? 9 : 12} fontWeight={600} fill={fg} style={{ paintOrder: 'stroke', stroke: bg, strokeWidth: 4, pointerEvents: 'none' }}>{z.zone.name}</text>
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

      {/* Bottom sheet inspector */}
      {selectedZone && (
        <div className="border-t" style={{ borderColor: border, background: panelBg }}>
          <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: border }}>
            <div className="flex items-center gap-2 min-w-0">
              {selectedZone.parent_id && (
                <button onClick={() => setSelectedId(selectedZone.parent_id)} title="Volver al padre" className="w-7 h-7 rounded-lg border flex items-center justify-center shrink-0" style={{ borderColor: border, color: fg, background: fieldBg }}>←</button>
              )}
              <span className="w-3 h-3 rounded-full shrink-0" style={{ background: selectedZone.color || '#3B82F6' }} />
              <span className="text-sm font-semibold truncate" style={{ color: fg }}>{selectedZone.name}</span>
              {selectedZone.parent_id && <span className="text-[10px] uppercase opacity-60 shrink-0" style={{ color: muted }}>sub</span>}
            </div>
            <button onClick={() => setSelectedId(null)} className="w-7 h-7 rounded-lg hover:bg-black/5 flex items-center justify-center text-lg shrink-0" style={{ color: muted }}>×</button>
          </div>

          <div className="p-3 grid grid-cols-2 gap-3 text-xs">
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Nombre</span>
              <input key={selectedZone.id + '-n'} defaultValue={selectedZone.name || ''} onBlur={(e) => updZone(selectedZone.id, { name: e.target.value })} className="border rounded-lg px-2.5 py-2" style={{ background: fieldBg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Color</span>
              <input type="color" value={selectedZone.color || '#3B82F6'} onChange={(e) => updZone(selectedZone.id, { color: e.target.value })} className="border rounded-lg h-9 cursor-pointer" style={{ borderColor: border, background: fieldBg }} />
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Filas</span>
              <input type="number" min={1} max={60} value={selectedRow?.row_count ?? 8} onChange={(e) => updRow(selectedZone.id, { row_count: Number(e.target.value) })} className="border rounded-lg px-2.5 py-2" style={{ background: fieldBg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1"><span style={{ color: muted }}>Asientos/fila</span>
              <input type="number" min={1} max={120} value={selectedRow?.seats_per_row ?? 16} onChange={(e) => updRow(selectedZone.id, { seats_per_row: Number(e.target.value) })} className="border rounded-lg px-2.5 py-2" style={{ background: fieldBg, borderColor: border, color: fg }} />
            </label>

            {/* Orientación de filas X / Y */}
            <div className="col-span-2 flex flex-col gap-1">
              <span style={{ color: muted }}>Orientación de filas</span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => updRow(selectedZone.id, { row_axis: 'x' })}
                  className="flex-1 px-2.5 py-2 rounded-lg border text-xs font-medium"
                  style={{
                    background: selAxis === 'x' ? '#0A2540' : fieldBg,
                    color: selAxis === 'x' ? '#fff' : fg,
                    borderColor: selAxis === 'x' ? '#0A2540' : border,
                  }}
                >
                  ↔ Filas en X (horizontales)
                </button>
                <button
                  onClick={() => updRow(selectedZone.id, { row_axis: 'y' })}
                  className="flex-1 px-2.5 py-2 rounded-lg border text-xs font-medium"
                  style={{
                    background: selAxis === 'y' ? '#0A2540' : fieldBg,
                    color: selAxis === 'y' ? '#fff' : fg,
                    borderColor: selAxis === 'y' ? '#0A2540' : border,
                  }}
                >
                  ↕ Filas en Y (verticales)
                </button>
              </div>
              <span className="text-[10px]" style={{ color: muted }}>
                {selSeatCount} asientos en esta zona ({(selectedRow?.row_count ?? 8)} × {(selectedRow?.seats_per_row ?? 16)})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 pb-3">
            {!selectedZone.parent_id && (
              <button onClick={() => addSubZone(selectedZone.id)} className="flex-1 text-xs px-3 py-2 rounded-lg border hover:bg-black/5" style={{ borderColor: border, color: fg, background: fieldBg }}>+ Sub-zona</button>
            )}
            <button onClick={() => delZone(selectedZone.id)} className="text-xs px-3 py-2 rounded-lg border text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30" style={{ borderColor: border, background: fieldBg }}>Eliminar</button>
          </div>

          {/* Editor de sub-zonas debajo */}
          {children.length > 0 && (
            <div className="border-t px-3 py-2.5" style={{ borderColor: border }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: muted }}>Sub-zonas ({children.length})</span>
                <button onClick={() => addSubZone(selectedZone.id)} className="text-[11px] px-2 py-1 rounded-md border hover:bg-black/5" style={{ borderColor: border, color: fg, background: fieldBg }}>+ Añadir</button>
              </div>
              <div className="flex flex-col gap-1.5">
                {children.map((cz: any) => {
                  const crc = rows.find((r: any) => r.zone_id === cz.id) || {};
                  const caxis: Axis = crc.row_axis === 'y' ? 'y' : 'x';
                  return (
                    <div key={cz.id} className="flex items-center gap-1.5 rounded-lg border p-1.5" style={{ borderColor: border, background: fieldBg }}>
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: cz.color || '#FF5A5F' }} />
                      <input
                        key={cz.id + '-sn'}
                        defaultValue={cz.name || ''}
                        onBlur={(e) => updZone(cz.id, { name: e.target.value })}
                        className="text-xs border rounded px-1.5 py-1 min-w-0 flex-1"
                        style={{ background: fieldBg, borderColor: border, color: fg }}
                      />
                      <input
                        type="number" min={1} max={60}
                        value={crc.row_count ?? 4}
                        onChange={(e) => updRow(cz.id, { row_count: Number(e.target.value) })}
                        title="Filas"
                        className="text-xs border rounded px-1 py-1 w-10 text-center"
                        style={{ background: fieldBg, borderColor: border, color: fg }}
                      />
                      <span className="text-[10px]" style={{ color: muted }}>×</span>
                      <input
                        type="number" min={1} max={120}
                        value={crc.seats_per_row ?? 8}
                        onChange={(e) => updRow(cz.id, { seats_per_row: Number(e.target.value) })}
                        title="Asientos/fila"
                        className="text-xs border rounded px-1 py-1 w-11 text-center"
                        style={{ background: fieldBg, borderColor: border, color: fg }}
                      />
                      <button
                        onClick={() => updRow(cz.id, { row_axis: caxis === 'x' ? 'y' : 'x' })}
                        title="Cambiar orientación de filas"
                        className="text-[11px] font-mono px-1.5 py-1 rounded border"
                        style={{
                          background: caxis === 'y' ? '#0A2540' : fieldBg,
                          color: caxis === 'y' ? '#fff' : fg,
                          borderColor: caxis === 'y' ? '#0A2540' : border,
                        }}
                      >
                        {caxis === 'x' ? '↔' : '↕'}
                      </button>
                      <button
                        onClick={() => setSelectedId(cz.id)}
                        title="Editar sub-zona"
                        className="text-[11px] px-1.5 py-1 rounded border hover:bg-black/5"
                        style={{ borderColor: border, color: fg, background: fieldBg }}
                      >
                        ✎
                      </button>
                      <button
                        onClick={() => delZone(cz.id)}
                        title="Eliminar sub-zona"
                        className="text-[11px] px-1.5 py-1 rounded border text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                        style={{ borderColor: border, background: fieldBg }}
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
