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
}

interface ExitPos {
  x: number;
  y: number;
  type: string;
}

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
    const zones = data.zones || [], curves = data.curves || [], rows = data.rows || [];
    const dominant = curves.find((c: any) => c.pattern)?.pattern || 'straight';
    const isRing = dominant === 'arcs' || dominant === 'bowl_360';
    const isRadial = dominant === 'radial_sectors';
    const isFan = dominant === 'fan' || dominant === 'fan_with_center';

    const zshapes: ZoneShape[] = [];

    if (isRing && zones.length > 0) {
      const available = 1 - innerT, tPer = available / zones.length;
      zones.forEach((z: any, i: number) => {
        const t0 = innerT + i * tPer, t1 = t0 + tPer * 0.94;
        const path = ringPath(shape, cx, cy, drawW, drawH, t0, t1);
        const midT = (t0 + t1) / 2;
        const labelR = (midT * Math.min(drawW, drawH)) / 2;
        const rc = rows.find((r: any) => r.zone_id === z.id);
        const nR = rc?.row_count || 8, nC = rc?.seats_per_row || 16;
        const seats: Array<{ x: number; y: number }> = [];
        const R = Math.min(drawW, drawH) / 2;
        const rIn = R * midT * 0.9, rOut = R * midT * 1.05;
        const arcSpan = 2 * Math.PI * 0.96;
        for (let r = 0; r < nR; r++) {
          const rr = rIn + (r / Math.max(1, nR - 1)) * (rOut - rIn);
          for (let c = 0; c < nC; c++) {
            const a = -Math.PI / 2 + (c / nC) * arcSpan + arcSpan * 0.02;
            seats.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr * (drawH / drawW) });
          }
        }
        zshapes.push({ zone: z, path, color: z.color || '#3B82F6', label: { x: cx, y: cy - labelR * 0.55 }, seats });
      });
    } else if ((isRadial || isFan) && zones.length > 0) {
      const fullRing = dominant === 'bowl_360' || !isFan || stagePos === 'center';
      const totalDeg = fullRing ? 360 : 180;
      const startBase = fullRing ? -90 : 180;
      const perAngle = totalDeg / zones.length;
      const rInBase = Math.min(drawW, drawH) * 0.16;
      const rOutBase = Math.min(drawW, drawH) * 0.46;
      zones.forEach((z: any, i: number) => {
        const a0 = ((startBase + i * perAngle) * Math.PI) / 180;
        const a1 = ((startBase + (i + 1) * perAngle) * Math.PI) / 180;
        const path = wedgePath(cx, cy, rInBase, rOutBase, a0, a1);
        const midA = (a0 + a1) / 2, labelR = (rInBase + rOutBase) / 2;
        const rc = rows.find((r: any) => r.zone_id === z.id);
        const nR = rc?.row_count || 8, nC = rc?.seats_per_row || 16;
        const seats: Array<{ x: number; y: number }> = [];
        const aSpan = a1 - a0;
        for (let r = 0; r < nR; r++) {
          const rr = rInBase + (r / Math.max(1, nR - 1)) * (rOutBase - rInBase);
          for (let c = 0; c < nC; c++) {
            const a = a0 + (c / nC) * aSpan * 0.92 + aSpan * 0.04;
            seats.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
          }
        }
        zshapes.push({ zone: z, path, color: z.color || '#3B82F6', label: { x: cx + Math.cos(midA) * labelR * 0.78, y: cy + Math.sin(midA) * labelR * 0.78 }, seats });
      });
    } else if (zones.length > 0) {
      const bandH = drawH / zones.length;
      zones.forEach((z: any, i: number) => {
        const y0 = top + i * bandH;
        const path = rectPath(left, y0, drawW, bandH * 0.9);
        const rc = rows.find((r: any) => r.zone_id === z.id);
        const nR = rc?.row_count || 8, nC = rc?.seats_per_row || 16;
        const seats: Array<{ x: number; y: number }> = [];
        for (let r = 0; r < nR; r++) {
          const yy = y0 + bandH * 0.1 + (r / Math.max(1, nR - 1)) * (bandH * 0.72);
          for (let c = 0; c < nC; c++) seats.push({ x: left + drawW * 0.05 + (c / nC) * drawW * 0.9, y: yy });
        }
        zshapes.push({ zone: z, path, color: z.color || '#3B82F6', label: { x: cx, y: y0 + bandH * 0.45 }, seats });
      });
    }

    const stageW = stageWM * scale * 0.85, stageH = stageDM * scale * 0.85;
    let stageX = cx - stageW / 2, stageY = cy - stageH / 2;
    if (!isSports) {
      if (stagePos === 'front') stageY = top + drawH * 0.08;
      else if (stagePos === 'back') stageY = top + drawH * 0.92 - stageH;
      else if (stagePos === 'thrust') stageY = top + drawH * 0.04;
    }
    const exits: ExitPos[] = (data.exits || []).map((ex: any) => ({
      x: left + (ex.x_pct / 100) * drawW,
      y: top + (ex.y_pct / 100) * drawH,
      type: ex.type || 'main',
    }));

    return {
      shape, cx, cy, drawW, drawH,
      zones: zshapes,
      stage: { x: stageX, y: stageY, w: stageW, h: stageH, isSports },
      exits,
      containerPath: containerOutline(shape, cx, cy, drawW, drawH),
    };
  }, [data]);

  const zones = data.zones || [];
  const selectedZone = zones.find((z: any) => z.id === selectedId);
  const selectedRow = (data.rows || []).find((r: any) => r.zone_id === selectedId);

  const updateZone = (id: string, patch: any) => {
    if (!onChange) return;
    const next = zones.map((z: any) => z.id === id ? { ...z, ...patch } : z);
    onChange({ zones: next });
  };
  const updateRow = (zoneId: string, patch: any) => {
    if (!onChange) return;
    const rows = data.rows || [];
    const exists = rows.some((r: any) => r.zone_id === zoneId);
    const next = exists
      ? rows.map((r: any) => r.zone_id === zoneId ? { ...r, ...patch } : r)
      : [...rows, { zone_id: zoneId, row_count: 8, seats_per_row: 16, ...patch }];
    onChange({ rows: next });
  };
  const addZone = () => {
    if (!onChange) return;
    const id = 'z_' + Math.random().toString(36).slice(2, 8);
    const next = [...zones, { id, name: `Zona ${zones.length + 1}`, color: '#3B82F6', level: 1, seating_type: 'fixed' }];
    onChange({ zones: next });
    setSelectedId(id);
  };
  const deleteZone = (id: string) => {
    if (!onChange) return;
    onChange({
      zones: zones.filter((z: any) => z.id !== id),
      rows: (data.rows || []).filter((r: any) => r.zone_id !== id),
      curves: (data.curves || []).filter((c: any) => c.zone_id !== id),
    });
    setSelectedId(null);
  };

  const wM = data.container_dimensions?.width_m || 25, hM = data.container_dimensions?.height_m || 20;

  return (
    <div className="w-full relative" style={{ background: bg }}>
      <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: border }}>
        <span className="text-xs font-mono uppercase tracking-wider" style={{ color: muted }}>
          {model.shape}{zones.length > 0 ? ` · ${zones.length} zona${zones.length === 1 ? '' : 's'}` : ''}
        </span>
        <div className="flex items-center gap-2">
          <button onClick={addZone} className="text-xs px-2 py-1 rounded border" style={{ borderColor: border, color: fg, background: fieldBg }}>+ Zona</button>
          {selectedZone && (
            <button onClick={() => deleteZone(selectedZone.id)} className="text-xs px-2 py-1 rounded border text-red-500" style={{ borderColor: border, background: fieldBg }}>Eliminar</button>
          )}
          <span className="text-xs font-mono uppercase tracking-wider" style={{ color: muted }}>{wM}m × {hM}m</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${VW} ${VH}`} style={{ display: 'block', width: '100%', height: 'auto', maxHeight: '70vh' }} preserveAspectRatio="xMidYMid meet">
        <path d={model.containerPath} fill={isDark ? 'rgba(59,130,246,0.04)' : 'rgba(59,130,246,0.03)'} stroke="#3b82f6" strokeWidth={2} strokeDasharray="8 6" />
        {model.zones.map((z: ZoneShape, i: number) => {
          const isSel = z.zone.id === selectedId;
          return (
            <g key={i} onClick={() => setSelectedId(z.zone.id)} style={{ cursor: 'pointer' }}>
              <path d={z.path} fill={z.color} fillOpacity={isSel ? 0.28 : 0.16} stroke={z.color} strokeWidth={isSel ? 3 : 1.5} />
              {z.seats.map((s: { x: number; y: number }, j: number) => (
                <circle key={j} cx={s.x} cy={s.y} r={1.8} fill={z.color} fillOpacity={0.85} pointerEvents="none" />
              ))}
              <text x={z.label.x} y={z.label.y} textAnchor="middle" fontSize={11} fontWeight={600} fill={fg} style={{ paintOrder: 'stroke', stroke: bg, strokeWidth: 4, pointerEvents: 'none' }}>{z.zone.name}</text>
            </g>
          );
        })}
        <rect x={model.stage.x} y={model.stage.y} width={model.stage.w} height={model.stage.h} rx={8} fill={stageFill} stroke={stageStroke} strokeWidth={2} pointerEvents="none" />
        <text x={model.stage.x + model.stage.w / 2} y={model.stage.y + model.stage.h / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={stageStroke} pointerEvents="none">{model.stage.isSports ? 'CANCHA' : 'ESCENARIO'}</text>
        {model.exits.map((e: ExitPos, i: number) => (
          <g key={i} pointerEvents="none">
            <rect x={e.x - 8} y={e.y - 8} width={16} height={16} rx={3} fill={bg} stroke={fg} strokeWidth={1.5} />
            <text x={e.x} y={e.y + 3} textAnchor="middle" fontSize={9} fontWeight={700} fill={fg}>{e.type === 'stage' ? 'S' : '↑'}</text>
          </g>
        ))}
      </svg>

      {selectedZone && (
        <div className="border-t p-3 space-y-2" style={{ borderColor: border, background: bg, color: fg }}>
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: muted }}>Inspector · {selectedZone.name}</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="flex flex-col gap-1">
              <span style={{ color: muted }}>Nombre</span>
              <input
                key={selectedZone.id}
                defaultValue={selectedZone.name || ''}
                onBlur={(e) => updateZone(selectedZone.id, { name: e.target.value })}
                className="border rounded px-2 py-1"
                style={{ background: fieldBg, borderColor: border, color: fg }}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: muted }}>Color</span>
              <input
                type="color"
                value={selectedZone.color || '#3B82F6'}
                onChange={(e) => updateZone(selectedZone.id, { color: e.target.value })}
                className="border rounded h-8 cursor-pointer"
                style={{ borderColor: border, background: fieldBg }}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: muted }}>Filas</span>
              <input
                type="number" min={1} max={30}
                value={selectedRow?.row_count ?? 8}
                onChange={(e) => updateRow(selectedZone.id, { row_count: Number(e.target.value) })}
                className="border rounded px-2 py-1"
                style={{ background: fieldBg, borderColor: border, color: fg }}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: muted }}>Asientos/fila</span>
              <input
                type="number" min={1} max={80}
                value={selectedRow?.seats_per_row ?? 16}
                onChange={(e) => updateRow(selectedZone.id, { seats_per_row: Number(e.target.value) })}
                className="border rounded px-2 py-1"
                style={{ background: fieldBg, borderColor: border, color: fg }}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: muted }}>Nivel</span>
              <input
                type="number" min={1} max={10}
                value={selectedZone.level || 1}
                onChange={(e) => updateZone(selectedZone.id, { level: Number(e.target.value) })}
                className="border rounded px-2 py-1"
                style={{ background: fieldBg, borderColor: border, color: fg }}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span style={{ color: muted }}>Tipo</span>
              <select
                value={selectedZone.seating_type || 'fixed'}
                onChange={(e) => updateZone(selectedZone.id, { seating_type: e.target.value })}
                className="border rounded px-2 py-1"
                style={{ background: fieldBg, borderColor: border, color: fg }}
              >
                <option value="fixed">Asientos fijos</option>
                <option value="removable">Asientos removibles</option>
                <option value="standing">De pie</option>
                <option value="table_whole">Mesa entera</option>
                <option value="table_per_place">Silla en mesa</option>
              </select>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
