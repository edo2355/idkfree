export type SeatKind = 'normal' | 'vip' | 'accessible' | 'companion' | 'blocked' | 'standing';
export type NumberingDir = 'ltr' | 'rtl' | 'center-out';
export interface SeatTypeConfig { kind: SeatKind; color?: string; priceMultiplier?: number; label?: string; }
export interface VenueFloor { id: string; name: string; level: number; visible: boolean; }
