import { WizardData, DEFAULT_DIMENSIONS, FIELD_DIMENSIONS } from './venuePresets';

export interface CapacityReport {
  containerAreaM2: number;
  usableAreaM2: number;
  maxSeats: number;
  configuredSeats: number;
  fitRatio: number;
  fits: boolean;
  warning?: string;
  suggestedRows?: number;
  suggestedSeatsPerRow?: number;
}

// Área aproximada del contenedor según shape (m²)
export function containerArea(shape: string | undefined, W: number, H: number): number {
  switch (shape) {
    case 'circular_bowl':
      // elipse: π * a * b
      return Math.PI * (W / 2) * (H / 2);
    case 'horseshoe':
      // aprox: medio círculo + rectángulo base
      return (Math.PI * (H / 2) * (H / 2)) / 2 + (W * H) / 3;
    case 'octagonal':
      return W * H * 0.83;
    case 'custom':
      return W * H * 0.85;
    case 'rectangular':
    default:
      return W * H;
  }
}

// Fracción del área que ocupa el escenario/cancha
export function stageFraction(data: WizardData): number {
  if (data.event_kind === 'sports') {
    // Cancha deportiva: en promedio 40-60% del contenedor (varía por deporte)
    return 0.45;
  }
  const pos = data.stage_config?.position || 'front';
  if (pos === 'center') return 0.28;
  if (pos === 'thrust') return 0.22;
  if (pos === 'back') return 0.15;
  return 0.14; // front
}

// Huella de un asiento con pasillo (m²)
const SEAT_FOOTPRINT_M2 = 0.55 * 0.95; // ~0.52 m²

export function calculateCapacity(data: WizardData): CapacityReport {
  const dims = data.container_dimensions || DEFAULT_DIMENSIONS[data.location_type || 'other'] || { width_m: 25, height_m: 20 };
  const W = dims.width_m;
  const H = dims.height_m;

  const total = containerArea(data.container_shape, W, H);

  let stageArea = 0;
  if (data.event_kind === 'sports') {
    const fd = FIELD_DIMENSIONS[data.stage_config?.field_type || data.event_subtype || 'soccer'] || FIELD_DIMENSIONS.soccer;
    stageArea = Math.min(total * 0.6, fd.width_m * fd.length_m);
  } else {
    stageArea = total * stageFraction(data);
  }

  const usable = Math.max(0, total - stageArea);
  const maxSeats = Math.floor(usable / SEAT_FOOTPRINT_M2);

  // Configurado
  const configured = (data.zones || []).reduce((acc, z) => {
    if (z.seating_type === 'standing') return acc;
    const rowConf = (data.rows || []).find((r) => r.zone_id === z.id);
    return acc + (rowConf ? rowConf.row_count * rowConf.seats_per_row : 0);
  }, 0);

  const fitRatio = maxSeats > 0 ? configured / maxSeats : 0;
  const fits = configured <= maxSeats;

  let warning: string | undefined;
  if (!fits) {
    const over = configured - maxSeats;
    warning = `Excedes la capacidad estimada en ${over} asientos. Reduce filas/butacas o usa un contenedor más grande.`;
  }

  // Sugerencia: si excede, repartir proporcionalmente
  const zoneCount = (data.zones || []).length || 1;
  const suggestedTotalPerZone = Math.max(10, Math.floor(maxSeats / zoneCount * 0.9));
  const suggestedRows = Math.max(1, Math.floor(Math.sqrt(suggestedTotalPerZone / 2)));
  const suggestedSeatsPerRow = Math.max(1, Math.ceil(suggestedTotalPerZone / suggestedRows));

  return {
    containerAreaM2: Math.round(total),
    usableAreaM2: Math.round(usable),
    maxSeats,
    configuredSeats: configured,
    fitRatio,
    fits,
    warning,
    suggestedRows,
    suggestedSeatsPerRow,
  };
}

// Sugerencia automática de filas/butacas para cada zona
export function autoFitRows(data: WizardData): { zone_id: string; row_count: number; seats_per_row: number }[] {
  const report = calculateCapacity(data);
  const zones = data.zones || [];
  if (zones.length === 0) return [];

  // Reparte la capacidad entre zonas según su capacidad objetivo (si tienen) o equitativamente
  const withCap = zones.map((z) => ({
    zone_id: z.id,
    target: z.capacity || Math.floor(report.maxSeats / zones.length),
  }));
  const totalTarget = withCap.reduce((s, z) => s + z.target, 0);
  const scale = totalTarget > report.maxSeats ? report.maxSeats / totalTarget : 1;

  return withCap.map((z) => {
    const target = Math.floor(z.target * scale);
    // Filas ~ sqrt(target/2), butacas ~ target/filas
    const rows = Math.max(1, Math.floor(Math.sqrt(target / 2)));
    const seats = Math.max(1, Math.ceil(target / rows));
    return { zone_id: z.zone_id, row_count: rows, seats_per_row: seats };
  });
}

// Escala visual: cuántos px equivalen a 1 metro para encajar en un viewbox
export function metersToPxScale(W: number, H: number, viewW: number, viewH: number, padX: number, padY: number): number {
  const availW = viewW - padX * 2;
  const availH = viewH - padY * 2;
  return Math.min(availW / Math.max(W, 1), availH / Math.max(H, 1));
}
