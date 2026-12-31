import type { VenueFloor } from '../model/types';
export function filterByFloor<T extends { floorId?: string }>(rows: T[], floors: VenueFloor[], activeFloorId?: string): T[] {
  if (!activeFloorId) return rows;
  const f = floors.find(x => x.id === activeFloorId);
  if (!f) return rows;
  return rows.filter(r => r.floorId === activeFloorId || !r.floorId);
}
