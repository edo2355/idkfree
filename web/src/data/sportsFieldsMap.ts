// sportsFieldsMap.ts — mapping field_type → SVG custom (/public/fields/)
const FIELD_MAP: Record<string, string> = {
  soccer:      '/fields/soccer.svg',
  basketball:  '/fields/basketball.svg',
  baseball:    '/fields/baseball.svg',
  rugby:       '/fields/rugby.svg',
  tennis:      '/fields/tennis.svg',
  volleyball:  '/fields/volleyball.svg',
  boxing:      '/fields/boxing.svg',
  mma:         '/fields/mma.svg',
  other_sport: '/fields/soccer.svg',
};

const verifiedCache = new Map<string, string | null>();

function testImage(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') { resolve(false); return; }
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

export async function getFieldSvg(fieldType: string): Promise<string | null> {
  const key = fieldType.toLowerCase();
  if (verifiedCache.has(key)) return verifiedCache.get(key)!;
  const path = FIELD_MAP[key];
  if (!path) { verifiedCache.set(key, null); return null; }
  const ok = await testImage(path);
  verifiedCache.set(key, ok ? path : null);
  return ok ? path : null;
}

export function getFieldSvgSync(fieldType: string): string | null {
  return FIELD_MAP[fieldType.toLowerCase()] || null;
}

export const AVAILABLE_FIELD_SLUGS = Object.keys(FIELD_MAP);
