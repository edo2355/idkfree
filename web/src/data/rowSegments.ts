export interface RowSegment {
  id: string;
  zone_id: string;
  kind: 'seats' | 'bench';
  x1: number; y1: number;
  x2: number; y2: number;
  curve: number;
  count: number;
  label_start: string;
  numbering: 'ltr' | 'rtl';
  skips: number[];
  level?: number;
}

export interface Marker {
  id: string;
  kind: 'entrance' | 'exit' | 'parking' | 'accessible' | 'bar' | 'bathroom' | 'stage' | 'info' | 'custom';
  x: number; y: number;
  label: string;
}

export interface SeatPos { x: number; y: number; index: number; skipped: boolean; }

export function seatPositions(row: RowSegment): SeatPos[] {
  if (row.kind === 'bench') return [];
  const out: SeatPos[] = [];
  const skips = new Set((row.skips || []).filter(s => s >= 0 && s < row.count));
  const n = Math.max(1, row.count | 0);
  if (row.curve === 0 || n < 2) {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      out.push({ x: row.x1 + (row.x2 - row.x1) * t, y: row.y1 + (row.y2 - row.y1) * t, index: i, skipped: skips.has(i) });
    }
    return out;
  }
  const dx = row.x2 - row.x1, dy = row.y2 - row.y1;
  const chord = Math.hypot(dx, dy);
  const midX = (row.x1 + row.x2) / 2, midY = (row.y1 + row.y2) / 2;
  const curveRad = (row.curve * Math.PI) / 180;
  const sagitta = (chord / 2) * Math.tan(curveRad / 4);
  const ang = Math.atan2(dy, dx), perp = ang + Math.PI / 2;
  const ctrlX = midX + Math.cos(perp) * sagitta * 2;
  const ctrlY = midY + Math.sin(perp) * sagitta * 2;
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const mt = 1 - t;
    out.push({
      x: mt*mt*row.x1 + 2*mt*t*ctrlX + t*t*row.x2,
      y: mt*mt*row.y1 + 2*mt*t*ctrlY + t*t*row.y2,
      index: i, skipped: skips.has(i),
    });
  }
  return out;
}

export function rowPath(row: RowSegment): string {
  if (row.curve === 0) return `M ${row.x1} ${row.y1} L ${row.x2} ${row.y2}`;
  const dx = row.x2 - row.x1, dy = row.y2 - row.y1;
  const chord = Math.hypot(dx, dy);
  const midX = (row.x1 + row.x2) / 2, midY = (row.y1 + row.y2) / 2;
  const curveRad = (row.curve * Math.PI) / 180;
  const sagitta = (chord / 2) * Math.tan(curveRad / 4);
  const ang = Math.atan2(dy, dx), perp = ang + Math.PI / 2;
  const ctrlX = midX + Math.cos(perp) * sagitta * 2;
  const ctrlY = midY + Math.sin(perp) * sagitta * 2;
  return `M ${row.x1} ${row.y1} Q ${ctrlX} ${ctrlY} ${row.x2} ${row.y2}`;
}

export function legacyToRowSegments(data: any): RowSegment[] {
  const out: RowSegment[] = [];
  const zones = data.zones || [];
  const rowsData = data.rows || [];
  const parents = zones.filter((z: any) => !z.parent_id);
  const total = Math.max(1, parents.length);
  parents.forEach((z: any, zi: number) => {
    const rc = rowsData.find((r: any) => r.zone_id === z.id);
    const nR = rc?.row_count || 8;
    const nC = rc?.seats_per_row || 16;
    const bandH = 70 / total;
    const y0 = 15 + zi * bandH;
    for (let r = 0; r < nR; r++) {
      const yy = y0 + (r / Math.max(1, nR - 1)) * (bandH * 0.82);
      out.push({
        id: `r_${z.id}_${r}`,
        zone_id: z.id,
        kind: 'seats',
        x1: 15, y1: yy, x2: 85, y2: yy,
        curve: 0,
        count: nC,
        label_start: String.fromCharCode(65 + (r % 26)),
        numbering: 'ltr',
        skips: [],
        level: z.level || 1,
      });
    }
  });
  return out;
}

export function markersFromExits(exits: any[]): Marker[] {
  return (exits || []).map((ex: any, i: number) => ({
    id: `m_${i}_${ex.type || 'main'}`,
    kind: ex.type === 'stage' ? 'stage' : ex.type === 'emergency' ? 'exit' : ex.type === 'vip' ? 'info' : ex.type === 'accessible' ? 'accessible' : 'entrance',
    x: ex.x_pct ?? 50,
    y: ex.y_pct ?? 50,
    label: ex.label || (ex.type === 'stage' ? 'Escenario' : `Entrada ${i + 1}`),
  }));
}

export function rowSegmentsToLegacyRows(rows: RowSegment[]): any[] {
  const byZone: Record<string, RowSegment[]> = {};
  rows.forEach(r => { if (!byZone[r.zone_id]) byZone[r.zone_id] = []; byZone[r.zone_id].push(r); });
  return Object.entries(byZone).map(([zid, list]) => ({
    zone_id: zid,
    row_count: list.length,
    seats_per_row: Math.max(...list.map(r => r.count), 1),
  }));
}
