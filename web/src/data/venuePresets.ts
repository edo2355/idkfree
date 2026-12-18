// venuePresets.ts — mapeos entre wizard steps, taxonomía y venuekit

export const API_BASE = 'https://idkfree.onrender.com/api';

// ============================================================
// Tipos de datos del wizard (lo que se guarda en data_json)
// ============================================================
export interface WizardData {
  version: 1;
  location_type?: string;
  container_shape?: string;
  container_dimensions?: { width_m: number; height_m: number };
  event_kind?: string;
  event_subtype?: string;
  stage_config?: StageConfig;
  zones?: ZoneConfig[];
  curves?: CurveConfig[];
  rows?: RowConfig[];
  exits?: ExitConfig[];
  stage_seats?: StageSeatConfig[];
}

export interface StageConfig {
  // cultural
  position?: 'front' | 'thrust' | 'center' | 'back';
  orientation?: 'north' | 'south' | 'east' | 'west';
  style?: string; // taxonomy style.slug
  // sports
  field_type?: string; // taxonomy event_subtype.slug
  // dimensions (en metros)
  width_m?: number;
  depth_m?: number;
  height_m?: number;
}

export interface ZoneConfig {
  id: string;
  level: number;
  name: string;
  color: string;
  seating_type: 'fixed' | 'removable' | 'standing' | 'table_whole' | 'table_per_place';
  accepts?: 'seats' | 'tableWhole' | 'tablePerPlace';
  capacity?: number;
}

export interface CurveConfig {
  zone_id: string;
  pattern: 'arcs' | 'radial_sectors' | 'fan' | 'fan_with_center' | 'bowl_360' | 'straight';
  radius_m?: number;
  angle_deg?: number;
  sectors?: number;
  sector_gap_deg?: number;
}

export interface RowConfig {
  zone_id: string;
  pattern: 'straight_h' | 'straight_v' | 'angled' | 'grid';
  row_count: number;
  seats_per_row: number;
  aisle_after?: number[];       // [5, 15] = pasillo después de la butaca 5 y 15
  start_label?: string;         // "A" o "1"
  direction?: 'ltr' | 'rtl';
  spacing?: { x: number; y: number };
}

export interface ExitConfig {
  type: 'main' | 'emergency' | 'vip' | 'stage' | 'accessible';
  label: string;
  x_pct: number;   // 0-100 relativo al ancho del contenedor
  y_pct: number;   // 0-100 relativo al alto
}

export interface StageSeatConfig {
  type: 'chairs' | 'pit' | 'vip_tables' | 'standing';
  rows: number;
  seats_per_row: number;
  removable: boolean;
}

// ============================================================
// Fallbacks de taxonomía (si API tarda o falla)
// ============================================================
export const FALLBACK_LOCATION_TYPES = [
  { slug: 'stadium', label: 'Estadio', icon: '🏟️' },
  { slug: 'arena', label: 'Arena', icon: '🎪' },
  { slug: 'coliseum', label: 'Coliseo', icon: '🏛️' },
  { slug: 'amphitheater', label: 'Anfiteatro', icon: '🏞️' },
  { slug: 'theater', label: 'Teatro', icon: '🎭' },
  { slug: 'club', label: 'Discoteca', icon: '🎉' },
  { slug: 'cinema', label: 'Cine', icon: '🎬' },
  { slug: 'house', label: 'Casa', icon: '🏠' },
  { slug: 'street', label: 'Calle / Aire libre', icon: '🌳' },
  { slug: 'other', label: 'Otro', icon: '📍' },
];

export const FALLBACK_CONTAINER_SHAPES = [
  { slug: 'circular_bowl', label: 'Bowl circular', icon: '⭕', description: 'Arena, estadio moderno' },
  { slug: 'rectangular', label: 'Rectangular', icon: '⬛', description: 'Teatro, cine, caja' },
  { slug: 'horseshoe', label: 'Herradura', icon: '🔲', description: 'Ópera, teatro clásico' },
  { slug: 'capsule', label: 'Píldora / Estadio', icon: '💊', description: 'Recto en lados, curvo en puntas' },
  { slug: 'octagonal', label: 'Octagonal', icon: '⬡', description: 'Arena polivalente' },
  { slug: 'custom', label: 'Personalizado', icon: '✏️', description: 'Dibujar libre' },
];

export const FALLBACK_STAGE_STYLES = [
  { slug: 'proscenium', label: 'Proscenio', description: 'Clásico frontal con arco' },
  { slug: 'end_stage', label: 'Escenario frontal', description: 'Todo el público de frente' },
  { slug: 'thrust', label: 'Península', description: 'Escenario que avanza entre el público' },
  { slug: 'arena_360', label: 'Arena 360°', description: 'Público alrededor del escenario' },
  { slug: 'runway', label: 'Pasarela', description: 'Extensión tipo pasarela de moda' },
  { slug: 'black_box', label: 'Caja negra', description: 'Espacio flexible, escenario bajo' },
];

export const FALLBACK_SPORT_FIELDS = [
  { slug: 'soccer', label: 'Fútbol' },
  { slug: 'basketball', label: 'Baloncesto' },
  { slug: 'baseball', label: 'Béisbol' },
  { slug: 'rugby', label: 'Fútbol Rugby' },
  { slug: 'tennis', label: 'Tenis' },
  { slug: 'boxing', label: 'Boxeo' },
  { slug: 'mma', label: 'MMA' },
  { slug: 'volleyball', label: 'Voleibol' },
  { slug: 'other_sport', label: 'Otro deporte' },
];

// ============================================================
// Dimensiones default por tipo de locación
// ============================================================
export const DEFAULT_DIMENSIONS: Record<string, { width_m: number; height_m: number }> = {
  stadium: { width_m: 105, height_m: 68 },      // cancha FIFA
  arena: { width_m: 60, height_m: 40 },
  coliseum: { width_m: 50, height_m: 35 },
  amphitheater: { width_m: 40, height_m: 40 },
  theater: { width_m: 25, height_m: 15 },
  club: { width_m: 20, height_m: 15 },
  cinema: { width_m: 18, height_m: 12 },
  house: { width_m: 10, height_m: 8 },
  street: { width_m: 30, height_m: 20 },
  other: { width_m: 25, height_m: 20 },
};

// ============================================================
// Colores de ticket types (paleta accesible, tipo Eventbrite)
// ============================================================
export const TICKET_COLORS = [
  '#3B82F6', // azul
  '#8B5CF6', // violeta
  '#EC4899', // rosa
  '#EF4444', // rojo
  '#F97316', // naranja
  '#EAB308', // amarillo
  '#22C55E', // verde
  '#14B8A6', // teal
  '#6366F1', // indigo
  '#F43F5E', // rose
];

// ============================================================
// Hooks/helpers para llamar la API
// ============================================================
export async function fetchTaxonomy(
  kind: string,
  opts?: { parent_id?: string; token?: string | null }
): Promise<Array<{ id: string; slug: string; label: string; description?: string; icon?: string; parent_id?: string }>> {
  const qs = new URLSearchParams();
  qs.set('kind', kind);
  if (opts?.parent_id) qs.set('parent_id', opts.parent_id);
  try {
    const res = await fetch(`${API_BASE}/venues/taxonomy?${qs.toString()}`);
    if (!res.ok) throw new Error('taxonomy fetch failed');
    const j = await res.json();
    return j.taxonomy || [];
  } catch {
    return [];
  }
}

export async function createLayoutDraft(
  token: string,
  payload: {
    event_id?: string;
    location_type?: string;
    container_shape?: string;
    event_kind?: string;
    event_subtype?: string;
  }
): Promise<{ id: string; root_id: string } | null> {
  try {
    const res = await fetch(`${API_BASE}/venues/layouts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('create failed');
    return await res.json();
  } catch {
    return null;
  }
}

export async function updateLayoutDraft(
  token: string,
  id: string,
  payload: Partial<{ wizard_step: number; data_json: WizardData; location_type: string; container_shape: string; event_kind: string; event_subtype: string }>
): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/venues/layouts/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getLayout(token: string | null, id: string): Promise<any | null> {
  try {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_BASE}/venues/layouts/${id}`, { headers });
    if (!res.ok) return null;
    const j = await res.json();
    return j.layout;
  } catch {
    return null;
  }
}

// ============================================================
// Step 3: Escenario / Cancha
// ============================================================
export interface FieldDimensions {
  width_m: number;
  length_m: number;
  description: string;
}

export const FIELD_DIMENSIONS: Record<string, FieldDimensions> = {
  soccer:      { width_m: 68, length_m: 105, description: 'FIFA estándar' },
  basketball:  { width_m: 15, length_m: 28,  description: 'FIBA estándar' },
  baseball:    { width_m: 27, length_m: 27,  description: 'Infield' },
  rugby:       { width_m: 70, length_m: 100, description: 'IRB estándar' },
  tennis:      { width_m: 11, length_m: 24,  description: 'Individual/dobles' },
  boxing:      { width_m: 6,  length_m: 6,   description: 'Ring 6x6m' },
  mma:         { width_m: 10, length_m: 10,  description: 'Octágono 10m' },
  volleyball:  { width_m: 9,  length_m: 18,  description: 'FIVB estándar' },
  other_sport: { width_m: 50, length_m: 80,  description: 'Ajusta manualmente' },
};

export const STAGE_POSITIONS = [
  { slug: 'front',  label: 'Frontal',      description: 'Al frente',        icon: '➡️' },
  { slug: 'thrust', label: 'Península',    description: 'Avanza al público', icon: '⬆️' },
  { slug: 'center', label: 'Centro 360°',  description: 'Público alrededor', icon: '⭕' },
  { slug: 'back',   label: 'Al fondo',     description: 'Poco común',       icon: '⬅️' },
];

export const STAGE_ORIENTATIONS = [
  { slug: 'north', label: 'Norte', arrow: '↑' },
  { slug: 'south', label: 'Sur',   arrow: '↓' },
  { slug: 'east',  label: 'Este',  arrow: '→' },
  { slug: 'west',  label: 'Oeste', arrow: '←' },
];

export const STAGE_DIMENSIONS_DEFAULT = { width_m: 15, depth_m: 10, height_m: 8 };

export function suggestEventKind(locationType?: string): 'cultural' | 'sports' {
  if (!locationType) return 'cultural';
  if (['stadium', 'arena', 'coliseum'].includes(locationType)) return 'sports';
  return 'cultural';
}

// ============================================================
// Step 4: Zonas, niveles y tipos de entrada
// ============================================================
export interface ZoneSeatingOption {
  value: 'fixed' | 'removable' | 'standing' | 'table_whole' | 'table_per_place';
  label: string;
  description: string;
  accepts: 'seats' | 'tableWhole' | 'tablePerPlace' | 'zone';
  icon: string;
}

export const ZONE_SEATING_TYPES: ZoneSeatingOption[] = [
  { value: 'fixed',           label: 'Butacas fijas',        description: 'Asientos numerados fijos',            accepts: 'seats',          icon: '💺' },
  { value: 'removable',       label: 'Butacas removibles',   description: 'Sillas que se pueden retirar',        accepts: 'seats',          icon: '🪑' },
  { value: 'standing',        label: 'Pista / De pie',       description: 'Admisión general sin asiento fijo',   accepts: 'zone',           icon: '🧍' },
  { value: 'table_whole',     label: 'Mesas / Palcos',       description: 'La mesa o palco entero es 1 unidad',  accepts: 'tableWhole',     icon: '🍽️' },
  { value: 'table_per_place', label: 'Sillas en mesa',       description: 'Cada silla alrededor de la mesa',     accepts: 'tablePerPlace',  icon: '🪑' },
];

export function getSuggestedZones(eventKind?: string, locationType?: string): Omit<ZoneConfig, 'id'>[] {
  if (eventKind === 'sports' || ['stadium', 'arena', 'coliseum'].includes(locationType || '')) {
    return [
      { level: 1, name: 'Tribuna Principal', color: TICKET_COLORS[0], seating_type: 'fixed',     accepts: 'seats', capacity: 200 },
      { level: 1, name: 'Tribuna Lateral',   color: TICKET_COLORS[2], seating_type: 'fixed',     accepts: 'seats', capacity: 150 },
      { level: 2, name: 'Upper Bowl',        color: TICKET_COLORS[5], seating_type: 'fixed',     accepts: 'seats', capacity: 120 },
      { level: 1, name: 'Pista / Fan Zone',  color: TICKET_COLORS[6], seating_type: 'standing',  accepts: 'zone',  capacity: 300 },
    ];
  }
  if (eventKind === 'other' || ['club', 'house', 'street'].includes(locationType || '')) {
    return [
      { level: 1, name: 'Pista General',     color: TICKET_COLORS[0], seating_type: 'standing',  accepts: 'zone',  capacity: 200 },
      { level: 1, name: 'VIP Mesa',          color: TICKET_COLORS[3], seating_type: 'table_whole', accepts: 'tableWhole', capacity: 40 },
      { level: 2, name: 'Balcón',            color: TICKET_COLORS[1], seating_type: 'fixed',     accepts: 'seats', capacity: 80 },
    ];
  }
  // Cultural / theater / cinema default
  return [
    { level: 1, name: 'Platea VIP',          color: TICKET_COLORS[1], seating_type: 'fixed',     accepts: 'seats', capacity: 80 },
    { level: 1, name: 'Platea General',      color: TICKET_COLORS[0], seating_type: 'fixed',     accepts: 'seats', capacity: 200 },
    { level: 2, name: 'Balcón / Upper',      color: TICKET_COLORS[5], seating_type: 'fixed',     accepts: 'seats', capacity: 120 },
    { level: 1, name: 'Palcos VIP',          color: TICKET_COLORS[3], seating_type: 'table_whole', accepts: 'tableWhole', capacity: 30 },
  ];
}

// ============================================================
// Step 5: Curvas (patrones de organización interna)
// ============================================================
export interface CurvePatternOption {
  value: CurveConfig['pattern'];
  label: string;
  description: string;
  icon: string;
  curved: boolean;
}

export const CURVE_PATTERNS: CurvePatternOption[] = [
  { value: 'straight',        label: 'Filas rectas',          description: 'Bloques rectangulares paralelos',         icon: '⬛', curved: false },
  { value: 'arcs',            label: 'Arcos concéntricos',    description: 'Filas curvas paralelas al frente',        icon: '◜', curved: true },
  { value: 'radial_sectors',  label: 'Sectores radiales',     description: 'Cuñas trapezoidales hacia el centro',     icon: '◰', curved: true },
  { value: 'fan',             label: 'Abanico',               description: 'Semicírculo abierto',                     icon: '◠', curved: true },
  { value: 'fan_with_center', label: 'Abanico + central',     description: 'Bloque recto al centro + costados curvos', icon: '⬭', curved: true },
  { value: 'bowl_360',        label: 'Anillo 360°',           description: 'Anillos concéntricos completos',          icon: '◯', curved: true },
];

export function suggestCurvePattern(containerShape?: string): CurveConfig['pattern'] {
  if (containerShape === 'capsule')       return 'arcs';
  if (containerShape === 'circular_bowl') return 'arcs';
  if (containerShape === 'horseshoe')     return 'fan';
  if (containerShape === 'octagonal')     return 'radial_sectors';
  return 'straight';
}

export const CURVE_DEFAULTS = { radius_m: 20, sectors: 6, angle_deg: 180, sector_gap_deg: 3 };

// ============================================================
// Step 6: Filas (filas, butacas, numeración)
// ============================================================
export const ROW_DEFAULTS = {
  row_count: 10,
  seats_per_row: 20,
  aisle_after: [] as number[],
  start_label: 'A',
  direction: 'ltr' as 'ltr' | 'rtl',
  spacing: { x: 55, y: 80 },
};

export function suggestRowPattern(curvePattern?: CurveConfig['pattern']): RowConfig['pattern'] {
  if (curvePattern === 'arcs' || curvePattern === 'fan' || curvePattern === 'fan_with_center' || curvePattern === 'bowl_360') return 'grid';
  if (curvePattern === 'radial_sectors') return 'angled';
  return 'straight_h';
}
