import type { RowSegment } from '../../../data/rowSegments';
export interface GridOptions { zone_id: string; x0: number; y0: number; x1: number; y1: number; rows: number; cols: number; curve?: number; skipPositions?: number[]; }
export function generateGrid(opts: GridOptions): RowSegment[] {
  const out: RowSegment[] = [];
  const { zone_id, x0, y0, x1, y1, rows, cols } = opts;
  const dy = y1 - y0;
  for (let r = 0; r < rows; r++) {
    const t = rows === 1 ? 0.5 : r / (rows - 1);
    const yy = y0 + dy * t;
    out.push({
      id: `r_${zone_id}_${r}`, zone_id, kind: 'seats',
      x1: x0, y1: yy, x2: x1, y2: yy,
      curve: opts.curve ?? 0, count: cols,
      label_start: String.fromCharCode(65 + (r % 26)),
      numbering: 'ltr', skips: opts.skipPositions ?? [],
    });
  }
  return out;
}
