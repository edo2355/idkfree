import { RowSegment, Marker } from '../../data/rowSegments';
import { generateGrid } from '../engine/generator';

export interface VenuePreset {
  id: string;
  name: string;
  city: string;
  shape: 'rectangular' | 'capsule' | 'oval' | 'circular' | 'horseshoe' | 'fan';
  dims: { width_m: number; height_m: number };
  capacity_hint: number;
  rows: () => RowSegment[];
}

export const VENUE_PRESETS: VenuePreset[] = [
  {
    id: 'teatro-sauto', name: 'Teatro Sauto', city: 'Matanzas',
    shape: 'rectangular', dims: { width_m: 30, height_m: 25 }, capacity_hint: 775,
    rows: () => [
      ...generateGrid({ zone_id: 'platea', x0: 25, y0: 30, x1: 75, y1: 30, rows: 12, cols: 24 }),
      ...generateGrid({ zone_id: 'palcos', x0: 20, y0: 60, x1: 80, y1: 60, rows: 4, cols: 30 }),
      ...generateGrid({ zone_id: 'galeria', x0: 15, y0: 85, x1: 85, y1: 85, rows: 5, cols: 32 }),
    ],
  },
  {
    id: 'karl-marx', name: 'Teatro Karl Marx', city: 'La Habana',
    shape: 'fan', dims: { width_m: 60, height_m: 45 }, capacity_hint: 5000,
    rows: () => generateGrid({ zone_id: 'platea', x0: 15, y0: 30, x1: 85, y1: 30, rows: 20, cols: 50, curve: 25 }),
  },
  {
    id: 'latinoamericano', name: 'Estadio Latinoamericano', city: 'La Habana',
    shape: 'fan', dims: { width_m: 105, height_m: 68 }, capacity_hint: 55000,
    rows: () => [
      ...generateGrid({ zone_id: 'home-plate', x0: 20, y0: 20, x1: 80, y1: 20, rows: 25, cols: 60, curve: 30 }),
      ...generateGrid({ zone_id: 'left-field', x0: 15, y0: 45, x1: 55, y1: 45, rows: 12, cols: 40 }),
      ...generateGrid({ zone_id: 'right-field', x0: 45, y0: 60, x1: 85, y1: 60, rows: 12, cols: 40 }),
    ],
  },
  {
    id: 'varadero-anfiteatro', name: 'Anfiteatro Varadero', city: 'Matanzas',
    shape: 'fan', dims: { width_m: 80, height_m: 60 }, capacity_hint: 15000,
    rows: () => generateGrid({ zone_id: 'general', x0: 10, y0: 40, x1: 90, y1: 40, rows: 18, cols: 60, curve: 35 }),
  },
  {
    id: 'club-habana', name: 'Club · La Habana', city: 'La Habana',
    shape: 'rectangular', dims: { width_m: 20, height_m: 20 }, capacity_hint: 300,
    rows: () => [
      ...generateGrid({ zone_id: 'pista', x0: 20, y0: 55, x1: 80, y1: 55, rows: 3, cols: 30, skipPositions: [5, 6, 15] }),
      ...generateGrid({ zone_id: 'vip', x0: 15, y0: 30, x1: 85, y1: 30, rows: 4, cols: 20 }),
    ],
  },
];

export function presetById(id: string): VenuePreset | undefined {
  return VENUE_PRESETS.find(p => p.id === id);
}
