import type { RowSegment } from '../../../data/rowSegments';
export type AlignMode = 'left' | 'center' | 'right';
export function alignRows(rows: RowSegment[], mode: AlignMode = 'center'): RowSegment[] {
  if (rows.length === 0) return rows;
  const minX = Math.min(...rows.map(r => Math.min(r.x1, r.x2)));
  const maxX = Math.max(...rows.map(r => Math.max(r.x1, r.x2)));
  const midX = (minX + maxX) / 2;
  return rows.map(r => {
    const w = Math.abs(r.x2 - r.x1);
    let nx1 = r.x1;
    if (mode === 'center') nx1 = midX - w / 2;
    else if (mode === 'right') nx1 = maxX - w;
    const delta = nx1 - r.x1;
    return { ...r, x1: r.x1 + delta, x2: r.x2 + delta };
  });
}
