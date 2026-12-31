import type { RowSegment } from '../../data/rowSegments';
export interface ValidationResult { ok: boolean; errors: string[]; warnings: string[]; totalSeats: number; }
export function validateVenue(rows: RowSegment[]): ValidationResult {
  const errors: string[] = []; const warnings: string[] = []; let totalSeats = 0;
  rows.forEach(r => {
    const avail = r.kind === 'seats' ? Math.max(0, r.count - (r.skips?.length || 0)) : 0;
    totalSeats += avail;
    if (r.kind === 'seats' && r.count < 1) errors.push(`Fila ${r.id} sin asientos`);
    (r.skips || []).forEach((i: number) => { if (i < 0 || i >= r.count) warnings.push(`Skip fuera de rango en ${r.id}`); });
  });
  return { ok: errors.length === 0, errors, warnings, totalSeats };
}
