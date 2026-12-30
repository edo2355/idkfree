import { useMemo } from 'react';
import { containerOutline, ringPath, wedgePath, innerFraction, rectPath } from '../../data/zoneGeometry';

const VW = 900, VH = 560, PAD_X = 60, PAD_Y = 40;

interface Props { data: any; theme: 'light' | 'dark'; }

export default function VenueEditor({ data, theme }: Props) {
  const isDark = theme === 'dark';
  const bg = isDark ? '#0a0a0a' : '#ffffff';
  const fg = isDark ? '#f2f2f3' : '#111827';
  const muted = isDark ? '#a3a3aa' : '#6b7280';
  const border = isDark ? '#26262b' : '#e5e7eb';
  const stageStroke = '#FF5A5F';
  const stageFill = isDark ? 'rgba(255,90,95,0.18)' : 'rgba(255,90,95,0.12)';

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

    type ZS = { zone: any; path: string; color: string; label: { x: number; y: number }; seats: Array<{ x: number; y: number }> };
    const zshapes: ZS[] = [];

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
    const exits = (data.exits || []).map((ex: any) => ({ x: left + (ex.x_pct / 100) * drawW, y: top + (ex.y_pct / 100) * drawH, type: ex.type || 'main' }));

    return { shape, cx, cy, drawW, drawH, zones: zshapes, stage: { x: stageX, y: stageY, w: stageW, h: stageH, isSports }, exits, containerPath: containerOutline(shape, cx, cy, drawW, drawH) };
  }, [data]);

  const zs = data.zones || [];
  const wM = data.container_dimensions?.width_m || 25, hM = data.container_dimensions?.height_m || 20;

  return (
    <div className="w-full relative" style={{ background: bg }}>
      <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: border }}>
        <span className="text-xs font-mono uppercase tracking-wider" style={{ color: muted }}>
          {model.shape}{zs.length > 0 ? ` · ${zs.length} zona${zs.length === 1 ? '' : 's'}` : ''}
        </span>
        <span className="text-xs font-mono uppercase tracking-wider" style={{ color: muted }}>{wM}m × {hM}m</span>
      </div>
      <svg viewBox={`0 0 ${VW} ${VH}`} style={{ display: 'block', width: '100%', height: 'auto', maxHeight: '70vh' }} preserveAspectRatio="xMidYMid meet">
        <path d={model.containerPath} fill={isDark ? 'rgba(59,130,246,0.04)' : 'rgba(59,130,246,0.03)'} stroke="#3b82f6" strokeWidth={2} strokeDasharray="8 6" />
        {model.zones.map((z, i) => (
          <g key={i}>
            <path d={z.path} fill={z.color} fillOpacity={0.16} stroke={z.color} strokeWidth={1.5} />
            {z.seats.map((s, j) => <circle key={j} cx={s.x} cy={s.y} r={1.8} fill={z.color} fillOpacity={0.85} />)}
            <text x={z.label.x} y={z.label.y} textAnchor="middle" fontSize={11} fontWeight={600} fill={fg} style={{ paintOrder: 'stroke', stroke: bg, strokeWidth: 4 }}>{z.zone.name}</text>
          </g>
        ))}
        <rect x={model.stage.x} y={model.stage.y} width={model.stage.w} height={model.stage.h} rx={8} fill={stageFill} stroke={stageStroke} strokeWidth={2} />
        <text x={model.stage.x + model.stage.w / 2} y={model.stage.y + model.stage.h / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={stageStroke}>{model.stage.isSports ? 'CANCHA' : 'ESCENARIO'}</text>
        {model.exits.map((e, i) => (
          <g key={i}>
            <rect x={e.x - 8} y={e.y - 8} width={16} height={16} rx={3} fill={bg} stroke={fg} strokeWidth={1.5} />
            <text x={e.x} y={e.y + 3} textAnchor="middle" fontSize={9} fontWeight={700} fill={fg}>{e.type === 'stage' ? 'S' : '↑'}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
