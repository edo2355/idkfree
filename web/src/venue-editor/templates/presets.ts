import { generateGrid } from '../engine/generator';
export const PRESETS = {
  theater: () => generateGrid({ zone_id: 'platea', x0: 20, y0: 30, x1: 80, y1: 30, rows: 10, cols: 20 }),
  club: () => generateGrid({ zone_id: 'pista', x0: 10, y0: 50, x1: 90, y1: 50, rows: 1, cols: 40, skipPositions: [15, 16] }),
  stadium: () => [
    ...generateGrid({ zone_id: 'norte', x0: 15, y0: 15, x1: 85, y1: 15, rows: 12, cols: 40 }),
    ...generateGrid({ zone_id: 'sur', x0: 15, y0: 85, x1: 85, y1: 85, rows: 12, cols: 40 }),
  ],
};
