import { useMemo, useState } from 'react';
import { containerOutline, ringPath, wedgePath, innerFraction, rectPath } from '../../data/zoneGeometry';

const VW = 900, VH = 560, PAD_X = 60, PAD_Y = 40;

interface Props {
  data: any;
  theme: 'light' | 'dark';
  onChange?: (patch: any) => void;
}

interface ZoneShape {
  zone: any;
  path: string;
  color: string;
  label: { x: number; y: number };
  seats: Array<{ x: number; y: number }>;
  parentIdx: number;
}

interface ExitPos { x: number; y: number; type: string; }

interface History { zones: any[]; curves: any[]; rows: any[]; }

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

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [history, setHistory] = useState<History[]>([]);
  const [future, setFuture] = useState<History[]>([]);

  const zones = data.zones || [];
  const curves = data.curves || [];
  const rows = data.rows || [];

  const pushHistory = () => {
    setHistory((h) => [...h.slice(-19), { zones: JSON.parse(JSON.stringify(zones)), curves: JSON.parse(JSON.stringify(curves)), rows: JSON.parse(JSON.stringify(rows)) }]);
    setFuture([]);
  };
  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setFuture((f) => [{ zones, curves, rows }, ...f.slice(0, 19)]);
    setHistory((h) => h.slice(0, -1));
    onChange?.({ zones: prev.zones, curves: prev.curves, rows: prev.rows });
  };
  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory((h) => [...h, { zones, curves, rows }]);
    setFuture((f) => f.slice(1));
    onChange?.({ zones: next.zones, curves: next.curves, rows: next.rows });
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

    // Agrupar: parent zones (sin parent_id) y sus hijos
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

    const seatsForRing = (z: any, rInFrac: number, rOutFrac: number, arcStart: number, arcSpan: number) => {
      const rc = rows.find((r: any) => r.zone_id === z.id);
      const nR = rc?.row_count || 8, nC = rc?.seats_per_row || 16;
      const out: Array<{ x: number; y: number }> = [];
      const rIn = R * rInFrac, rOut = R * rOutFrac;
      for (let r = 0; r < nR; r++) {
        const rr = rIn + (r / Math.max(1, nR - 1)) * (rOut - rIn);
        const ratioH = drawH / Math.max(drawW, 1);
        for (let c = 0; c < nC; c++) {
          const a = arcStart + (c / Math.max(1, nC - 1)) * arcSpan;
          out.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr * ratioH });
        }
      }
      return out;
    };

    const seatsForWedge = (z: any, rInFrac: number, rOutFrac: number, a0: number, a1: number) => {
      const rc = rows.find((r: any) => r.zone_id === z.id);
      const nR = rc?.row_count || 8, nC = rc?.seats_per_row || 16;
      const out: Array<{ x: number; y: number }> = [];
      const rIn = R * rInFrac, rOut = R * rOutFrac;
      const span = a1 - a0;
      for (let r = 0; r < nR; r++) {
        const rr = rIn + (r / Math.max(1, nR - 1)) * (rOut - rIn);
        for (let c = 0; c < nC; c++) {
          const a = a0 + (c / Math.max(1, nC - 1)) * span;
          out.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
        }
      }
      return out;
    };

    const seatsForRect = (z: any, x0: number, y0: number, w: number, h: number) => {
      const rc = rows.find((r: any) => r.zone_id === z.id);
      const nR = rc?.row_count || 8, nC = rc?.seats_per_row || 16;
      const out: Array<{ x: number; y: number }> = [];
      const padX = w * 0.06, padY = h * 0.14;
      for (let r = 0; r < nR; r++) {
        const yy = y0 + padY + (r / Math.max(1, nR - 1)) * (h - 2 * padY);
        for (let c = 0; c < nC; c++) {
          out.push({ x: x0 + padX + (c / Math.max(1, nC - 1)) * (w - 2 * padX), y: yy });
        }
      }
      return out;
    };

    // Para cada parent, distribuir en el contenedor según su pattern
    const parentCount = Math.max(1, parents.length);
    parents.forEach((z: any, i: number) => {
      const pat = defaultPattern(z);
      const isRing = pat === 'arcs' || pat === 'bowl_360';
      const isRadial = pat === 'radial_sectors' || pat === 'fan' || pat === 'fan_with_center';

      if (isRing) {
        const avail = 1 - innerT, tPer = avail / parentCount;
        const t0 = innerT + i * tPer, t1 = t0 + tPer * 0.92;
        const path = ringPath(shape, cx, cy, drawW, drawH, t0, t1);
        const midT = (t0 + t1) / 2;
        const seats = seatsForRing(z, midT * 0.94, midT * 1.04, -Math.PI / 2, Math.PI * 2 * 0.94);
        const labelR = midT * R * 0.94;
        zshapes.push({ zone: z, path, color: z.color || '#3B82F6', label: { x: cx, y: cy - labelR }, seats, parentIdx: -1 });
        childrenOf(z.id).forEach((cz: any) => {
          const cpat = defaultPattern(cz);
          if (cpat === 'radial_sectors' || cpat === 'fan') {
            const fullRing = cpat === 'radial_sectors' || stagePos === 'center';
            const a0 = fullRing ? -Math.PI / 2 : 0;
            const a1 = fullRing ? a0 + Math.PI * 2 : Math.PI;
            const rOuter = R * Math.max(0.42, midT * 1.02);
            const rInner = Math.max(R * innerT, R * midT * 0.85);
            const path = wedgePath(cx, cy, rInner, rOuter, a0, a1);
            const midA = (a0 + a1) / 2;
            zshapes.push({
              zone: cz, path, color: cz.color || '#FF5A5F',
              label: { x: cx + Math.cos(midA) * (rInner + rOuter) / 2 * 0.9, y: cy + Math.sin(midA) * (rInner + rOuter) / 2 * 0.9 },
              seats: seatsForWedge(cz, midT * 0.9, midT * 1.01, a0, a1),
              parentIdx: zshapes.length - 1,
            });
          } else {
            const bandH = (drawH * (t1 - t0)) * 0.7;
            const y0 = top + drawH * t0 + (drawH * (t1 - t0) - bandH) / 2;
            const path = rectPath(left + drawW * 0.15, y0, drawW * 0.7, bandH);
            zshapes.push({
              zone: cz, path, color: cz.color || '#FF5A5F',
              label: { x: cx, y: y0 + bandH / 2 },
              seats: seatsForRect(cz, left + drawW * 0.15, y0, drawW * 0.7, bandH),
              parentIdx: zshapes.length - 1,
            });
          }
        });
      } else if (isRadial) {
        const fullRing = pat === 'radial_sectors' || stagePos === 'center';
        const totalDeg = fullRing ? 360 : 180;
        const startBase = fullRing ? -90 : 180;
        const perAngle = totalDeg / parentCount;
        const a0 = ((startBase + i * perAngle) * Math.PI) / 180;
        const a1 = ((startBase + (i + 1) * perAngle) * Math.PI) / 180;
        const rIn = R * Math.max(innerT, 0.16);
        const rOut = R * 0.46;
        const path = wedgePath(cx, cy, rIn, rOut, a0, a1);
        const midA = (a0 + a1) / 2;
        zshapes.push({
          zone: z, path, color: z.color || '#3B82F6',
          label: { x: cx + Math.cos(midA) * (rIn + rOut) / 2 * 0.85, y: cy + Math.sin(midA) * (rIn + rOut) / 2 * 0.85 },
          seats: seatsForWedge(z, 0.18, 0.44, a0, a1),
          parentIdx: -1,
        });
      } else {
        const bandH = drawH / parentCount;
        const y0 = top + i * bandH;
        const path = rectPath(left, y0, drawW, bandH * 0.9);
        zshapes.push({
          zone: z, path, color: z.color || '#3B82F6',
          label: { x: cx, y: y0 + bandH * 0.45 },
          seats: seatsForRect(z, left, y0, drawW, bandH * 0.9),
          parentIdx: -1,
        });
      }
    });

    const stageW = stageWM * scale * 0.85, stageH = stageDM * scale * 0.85;
    let stageX = cx - stageW / 2, stageY = cy - stageH / 2;
    if (!isSports) {
      if (stagePos === 'front') stageY = top + drawH * 0.06;
      else if (stagePos === 'back') stageY = top + drawH * 0.94 - stageH;
      else if (stagePos === 'thrust') stageY = top + drawH * 0.04;
    }
    const exits: ExitPos[] = (data.exits || []).map((ex: any) => ({
      x: left + (ex.x_pct / 100) * drawW,
      y: top + (ex.y_pct / 100) * drawH,
      type: ex.type || 'main',
    }));

    const totalSeats = zshapes.reduce((s, z) => s + z.seats.length, 0);

    return {
      shape, cx, cy, drawW, drawH, left, top,
      zones: zshapes,
      stage: { x: stageX, y: stageY, w: stageW, h: stageH, isSports },
      exits,
      containerPath: containerOutline(shape, cx, cy, drawW, drawH),
      totalSeats,
    };
  }, [data]);

  const selectedZone = zones.find((z: any) => z.id === selectedId);
  const selectedRow = rows.find((r: any) => r.zone_id === selectedId);
  const selectedCurve = curves.find((c: any) => c.zone_id === selectedId);

  const updZone = (id: string, patch: any) => {
    if (!onChange) return;
    pushHistory();
    onChange({ zones: zones.map((z: any) => z.id === id ? { ...z, ...patch } : z) });
  };
  const updRow = (zoneId: string, patch: any) => {
    if (!onChange) return;
    pushHistory();
    const exists = rows.some((r: any) => r.zone_id === zoneId);
    const next = exists
      ? rows.map((r: any) => r.zone_id === zoneId ? { ...r, ...patch } : r)
      : [...rows, { zone_id: zoneId, row_count: 8, seats_per_row: 16, ...patch }];
    onChange({ rows: next });
  };
  const updCurve = (zoneId: string, pattern: string) => {
    if (!onChange) return;
    pushHistory();
    const exists = curves.some((c: any) => c.zone_id === zoneId);
    const next = exists
      ? curves.map((c: any) => c.zone_id === zoneId ? { ...c, pattern } : c)
      : [...curves, { zone_id: zoneId, pattern }];
    onChange({ curves: next });
  };
  const addZone = () => {
    if (!onChange) return;
    pushHistory();
    const id = 'z_' + Math.random().toString(36).slice(2, 8);
    onChange({ zones: [...zones, { id, name: `Zona ${zones.length + 1}`, color: '#3B82F6', level: 1, seating_type: 'fixed' }] });
    setSelectedId(id);
  };
  const addSubZone = (parentId: string) => {
    if (!onChange) return;
    pushHistory();
    const id = 'z_' + Math.random().toString(36).slice(2, 8);
    onChange({ zones: [...zones, { id, parent_id: parentId, name: `Sub`, color: '#FF5A5F', level: 1, seating_type: 'fixed' }] });
    setSelectedId(id);
  };
  const delZone = (id: string) => {
    if (!onChange) return;
    pushHistory();
    onChange({
      zones: zones.filter((z: any) => z.id !== id && z.parent_id !== id),
      rows: rows.filter((r: any) => r.zone_id !== id),
      curves: curves.filter((c: any) => c.zone_id !== id),
    });
    setSelectedId(null);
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
        <div className="flex items-center gap-1.5">
          <button onClick={undo} disabled={history.length === 0} title="Deshacer" className="text-xs px-2 py-1 rounded border disabled:opacity-30" style={{ borderColor: border, color: fg, background: fieldBg }}>↶</button>
          <button onClick={redo} disabled={future.length === 0} title="Rehacer" className="text-xs px-2 py-1 rounded border disabled:opacity-30" style={{ borderColor: border, color: fg, background: fieldBg }}>↷</button>
          <button onClick={addZone} className="text-xs px-2 py-1 rounded border" style={{ borderColor: border, color: fg, background: fieldBg }}>+ Zona</button>
          {selectedZone && !selectedZone.parent_id && (
            <button onClick={() => addSubZone(selectedZone.id)} className="text-xs px-2 py-1 rounded border" style={{ borderColor: border, color: fg, background: fieldBg }}>+ Sub</button>
          )}
          {selectedZone && (
            <button onClick={() => delZone(selectedZone.id)} className="text-xs px-2 py-1 rounded border text-red-500" style={{ borderColor: border, background: fieldBg }}>×</button>
          )}
          <span className="text-xs font-mono uppercase tracking-wider" style={{ color: muted }}>{wM}×{hM}m</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${VW} ${VH}`} style={{ display: 'block', width: '100%', height: 'auto', maxHeight: '70vh' }} preserveAspectRatio="xMidYMid meet">
        <path d={model.containerPath} fill={isDark ? 'rgba(59,130,246,0.04)' : 'rgba(59,130,246,0.03)'} stroke="#3b82f6" strokeWidth={2} strokeDasharray="8 6" />
        {model.zones.map((z: ZoneShape, i: number) => {
          const isSel = z.zone.id === selectedId;
          const isSub = !!z.zone.parent_id;
          return (
            <g key={i} onClick={(e) => { e.stopPropagation(); setSelectedId(z.zone.id); }} style={{ cursor: 'pointer' }}>
              <path d={z.path} fill={z.color} fillOpacity={isSel ? 0.30 : (isSub ? 0.20 : 0.16)} stroke={z.color} strokeWidth={isSel ? 3 : (isSub ? 2 : 1.5)} strokeDasharray={isSub ? '6 4' : ''} />
              {z.seats.map((s, j) => (
                <circle key={j} cx={s.x} cy={s.y} r={1.7} fill={z.color} fillOpacity={0.85} pointerEvents="none" />
              ))}
              <text x={z.label.x} y={z.label.y} textAnchor="middle" fontSize={isSub ? 9 : 11} fontWeight={600} fill={fg} style={{ paintOrder: 'stroke', stroke: bg, strokeWidth: 4, pointerEvents: 'none' }}>{z.zone.name}</text>
            </g>
          );
        })}
        <rect x={model.stage.x} y={model.stage.y} width={model.stage.w} height={model.stage.h} rx={8} fill={stageFill} stroke={stageStroke} strokeWidth={2} pointerEvents="none" />
        <text x={model.stage.x + model.stage.w / 2} y={model.stage.y + model.stage.h / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={stageStroke} pointerEvents="none">{model.stage.isSports ? 'CANCHA' : 'ESCENARIO'}</text>
        {model.exits.map((e, i) => (
          <g key={i} pointerEvents="none">
            <rect x={e.x - 8} y={e.y - 8} width={16} height={16} rx={3} fill={bg} stroke={fg} strokeWidth={1.5} />
            <text x={e.x} y={e.y + 3} textAnchor="middle" fontSize={9} fontWeight={700} fill={fg}>{e.type === 'stage' ? 'S' : '↑'}</text>
          </g>
        ))}
      </svg>

      {selectedZone && (
        <div className="border-t p-3 space-y-2" style={{ borderColor: border, background: bg, color: fg }}>
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: muted }}>
              Inspector · {selectedZone.name}
              {selectedZone.parent_id && <span className="ml-2 text-[10px] opacity-70">(sub-zona)</span>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="flex flex-col gap-1">
              <span style={{ color: muted }}>Nombre</span>
              <input key={selectedZone.id + '-n'} defaultValue={selectedZone.name || ''} onBlur={(e) => updZone(selectedZone.id, { name: e.target.value })} className="border rounded px-2 py-1" style={{ background: fieldBg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: muted }}>Color</span>
              <input type="color" value={selectedZone.color || '#3B82F6'} onChange={(e) => updZone(selectedZone.id, { color: e.target.value })} className="border rounded h-8 cursor-pointer" style={{ borderColor: border, background: fieldBg }} />
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: muted }}>Filas</span>
              <input type="number" min={1} max={30} value={selectedRow?.row_count ?? 8} onChange={(e) => updRow(selectedZone.id, { row_count: Number(e.target.value) })} className="border rounded px-2 py-1" style={{ background: fieldBg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: muted }}>Asientos/fila</span>
              <input type="number" min={1} max={80} value={selectedRow?.seats_per_row ?? 16} onChange={(e) => updRow(selectedZone.id, { seats_per_row: Number(e.target.value) })} className="border rounded px-2 py-1" style={{ background: fieldBg, borderColor: border, color: fg }} />
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: muted }}>Forma</span>
              <select value={selectedCurve?.pattern || ''} onChange={(e) => updCurve(selectedZone.id, e.target.value)} className="border rounded px-2 py-1" style={{ background: fieldBg, borderColor: border, color: fg }}>
                <option value="">Auto (según contenedor)</option>
                <option value="arcs">Arcos (anillo)</option>
                <option value="bowl_360">Anillo 360°</option>
                <option value="radial_sectors">Sectores radiales</option>
                <option value="fan">Abanico</option>
                <option value="fan_with_center">Abanico + centro</option>
                <option value="straight">Recta</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: muted }}>Nivel</span>
              <input type="number" min={1} max={10} value={selectedZone.level || 1} onChange={(e) => updZone(selectedZone.id, { level: Number(e.target.value) })} className="border rounded px-2 py-1" style={{ background: fieldBg, borderColor: border, color: fg }} />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
