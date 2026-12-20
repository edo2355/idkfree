import type { FastifyInstance } from 'fastify';
import { queryWithFailover as query } from '../db/adapters/index.js';
import { requireAuth } from '../middleware/auth.js';
import { randomUUID } from 'crypto';
import { findCountry, splitBbox, type CountryConfig } from '../data/countriesConfig.js';

const CONTINENT_BY_CC: Record<string, string> = {
  JM:'Caribe',TT:'Caribe',BS:'Caribe',HT:'Caribe',PR:'Caribe',BB:'Caribe',CU:'Caribe',DO:'Caribe',
  AR:'Sudamérica',BR:'Sudamérica',BO:'Sudamérica',CL:'Sudamérica',CO:'Sudamérica',EC:'Sudamérica',
  GY:'Sudamérica',PY:'Sudamérica',PE:'Sudamérica',SR:'Sudamérica',UY:'Sudamérica',VE:'Sudamérica',
  BZ:'Centroamérica',CR:'Centroamérica',SV:'Centroamérica',GT:'Centroamérica',HN:'Centroamérica',NI:'Centroamérica',PA:'Centroamérica',
  CY:'Europa',MT:'Europa',IS:'Europa',EE:'Europa',LV:'Europa',LT:'Europa',SI:'Europa',HR:'Europa',
  BA:'Europa',MK:'Europa',AL:'Europa',ME:'Europa',MD:'Europa',SK:'Europa',PT:'Europa',IE:'Europa',
  BE:'Europa',NL:'Europa',CH:'Europa',AT:'Europa',CZ:'Europa',HU:'Europa',RO:'Europa',BG:'Europa',
  RS:'Europa',GR:'Europa',DK:'Europa',FI:'Europa',NO:'Europa',SE:'Europa',PL:'Europa',ES:'Europa',
  IT:'Europa',DE:'Europa',FR:'Europa',GB:'Europa',TR:'Europa',LU:'Europa',
  LB:'Asia/Oceanía',JO:'Asia/Oceanía',IL:'Asia/Oceanía',KW:'Asia/Oceanía',BH:'Asia/Oceanía',
  QA:'Asia/Oceanía',AE:'Asia/Oceanía',SG:'Asia/Oceanía',HK:'Asia/Oceanía',MO:'Asia/Oceanía',
  BN:'Asia/Oceanía',LK:'Asia/Oceanía',NP:'Asia/Oceanía',BD:'Asia/Oceanía',PK:'Asia/Oceanía',
  MY:'Asia/Oceanía',PH:'Asia/Oceanía',VN:'Asia/Oceanía',TH:'Asia/Oceanía',KR:'Asia/Oceanía',
  TW:'Asia/Oceanía',IR:'Asia/Oceanía',SA:'Asia/Oceanía',ID:'Asia/Oceanía',JP:'Asia/Oceanía',
  IN:'Asia/Oceanía',FJ:'Asia/Oceanía',PG:'Asia/Oceanía',NZ:'Asia/Oceanía',AU:'Asia/Oceanía',
  TN:'África',MA:'África',DZ:'África',EG:'África',ZA:'África',NG:'África',KE:'África',
  GH:'África',ET:'África',SN:'África',CI:'África',CM:'África',AO:'África',MZ:'África',TZ:'África',UG:'África',
};

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

interface GeoPoint { lat: number; lon: number }
interface Metrics {
  area: number; bboxArea: number; fillRatio: number; compactness: number;
  corners: number; aspect: number; width_m: number; height_m: number;
}

function computeMetrics(coords: GeoPoint[]): Metrics | null {
  if (!Array.isArray(coords) || coords.length < 4) return null;
  let pts = coords.map((p) => [p.lon, p.lat]);
  if (pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) {
    pts = pts.slice(0, -1);
  }
  if (pts.length < 3) return null;
  const latMean = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const cosLat = Math.cos((latMean * Math.PI) / 180);
  const local = pts.map(([lon, lat]) => [lon * cosLat * 111320, lat * 111320]);
  const xs = local.map((p) => p[0]);
  const ys = local.map((p) => p[1]);
  const bw = Math.max(...xs) - Math.min(...xs);
  const bh = Math.max(...ys) - Math.min(...ys);
  const bboxArea = bw * bh;
  if (bboxArea < 100) return null;
  let area = 0;
  for (let i = 0; i < local.length; i++) {
    const [x1, y1] = local[i];
    const [x2, y2] = local[(i + 1) % local.length];
    area += x1 * y2 - x2 * y1;
  }
  area = Math.abs(area) / 2;
  let perim = 0;
  for (let i = 0; i < local.length; i++) {
    const [x1, y1] = local[i];
    const [x2, y2] = local[(i + 1) % local.length];
    perim += Math.hypot(x2 - x1, y2 - y1);
  }
  let corners = 0;
  const thresh = (30 * Math.PI) / 180;
  for (let i = 0; i < local.length; i++) {
    const p0 = local[(i - 1 + local.length) % local.length];
    const p1 = local[i];
    const p2 = local[(i + 1) % local.length];
    const v1 = [p1[0] - p0[0], p1[1] - p0[1]];
    const v2 = [p2[0] - p1[0], p2[1] - p1[1]];
    const mag = Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]);
    if (mag < 1e-6) continue;
    const cosA = (v1[0] * v2[0] + v1[1] * v2[1]) / mag;
    const ang = Math.acos(Math.max(-1, Math.min(1, cosA)));
    if (Math.PI - ang > thresh) corners++;
  }
  const fillRatio = area / bboxArea;
  const compactness = (4 * Math.PI * area) / (perim * perim);
  const aspect = bw / Math.max(bh, 1);
  return {
    area: Math.round(area), bboxArea: Math.round(bboxArea),
    fillRatio: +fillRatio.toFixed(3), compactness: +compactness.toFixed(3),
    corners, aspect: +aspect.toFixed(2),
    width_m: Math.round(bw), height_m: Math.round(bh),
  };
}

function classify(m: Metrics): { shape: string; confidence: number } {
  const { fillRatio: F, compactness: K, corners: C, aspect: A } = m;
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const sCircle = clamp(1 - Math.abs(F - 0.785) / 0.12) * clamp(1 - Math.abs(K - 1.0) / 0.25) * clamp(1 - Math.abs(A - 1.0) / 0.45);
  const sRect = clamp(1 - Math.abs(F - 1.0) / 0.12) * clamp(1 - Math.abs(K - 0.785) / 0.30);
  const sOct = clamp(1 - Math.abs(C - 8) / 3.5) * clamp(1 - Math.abs(F - 0.828) / 0.15) * clamp(1 - Math.abs(K - 0.95) / 0.22);
  const sCap = clamp(1 - Math.abs(F - 0.89) / 0.12) * clamp(1 - Math.abs(K - 0.85) / 0.18) * (A > 1.4 || A < 0.72 ? 1 : 0);
  const scores: Record<string, number> = { circular_bowl: sCircle, rectangular: sRect, octagonal: sOct, capsule: sCap };
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [topShape, topScore] = sorted[0];
  const secondScore = sorted[1]?.[1] ?? 0;
  if (topScore < 0.55 || topScore - secondScore < 0.15) {
    return { shape: 'custom', confidence: +Math.min(0.5, topScore).toFixed(2) };
  }
  return { shape: topShape, confidence: +Math.min(0.95, topScore).toFixed(2) };
}

function typeFromTags(tags: Record<string, string>): string {
  const t = (tags.building || tags.leisure || tags.amenity || '').toLowerCase();
  if (t === 'stadium') return 'stadium';
  if (t === 'sports_hall' || t === 'sports_centre') return 'arena';
  if (t === 'theatre') return 'theater';
  if (t === 'cinema') return 'cinema';
  if (t === 'concert_hall') return 'concert_hall';
  if (t === 'nightclub') return 'club';
  if (t === 'events_venue' || t === 'arena') return 'arena';
  return 'other';
}

function buildQueryMulti(bboxes: Array<[number, number, number, number]>): string {
  const parts: string[] = [];
  for (const [minLon, minLat, maxLon, maxLat] of bboxes) {
    const bb = `${minLat},${minLon},${maxLat},${maxLon}`;
    parts.push(
      `way["building"~"stadium|sports_hall|arena|theatre|cinema|events_venue"](${bb});`,
      `way["leisure"~"stadium|sports_centre"](${bb});`,
      `way["amenity"~"theatre|cinema|concert_hall|nightclub|events_venue"](${bb});`
    );
  }
  return `[out:json][timeout:300][maxsize:1073741824];
(
${parts.join('\n')}
);
out geom tags;`;
}

async function fetchOverpass(queryStr: string): Promise<any | null> {
  for (const url of MIRRORS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'idkfree-venue-ingest/1.0 (contact idkfree@app)',
        },
        body: 'data=' + encodeURIComponent(queryStr),
        signal: AbortSignal.timeout(240000),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as any;
      if (data.elements) return data;
    } catch { /* next mirror */ }
  }
  return null;
}

async function runCountryIngest(cc: string, config: CountryConfig, logId: string, app: any) {
  const boxes = splitBbox(config.bbox, config.grid);
  app.log.info(`[ingest ${cc}] ${boxes.length} bboxes → 1 query`);

  const q = buildQueryMulti(boxes);
  const data = await fetchOverpass(q);
  if (!data || !data.elements) {
    await query(
      `UPDATE venue_ingest_log SET status = 'error', notes = 'Overpass fetch failed', finished_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [logId]
    );
    app.log.warn(`[ingest ${cc}] Overpass failed`);
    return;
  }

  const elements: any[] = data.elements;
  app.log.info(`[ingest ${cc}] ${elements.length} elements`);

  // Preload existing
  const existing = new Map<string, any>();
  try {
    const res = await query(`SELECT id, osm_id FROM venues WHERE country = ? AND osm_id IS NOT NULL`, [cc]);
    for (const row of res.rows as any[]) existing.set(row.osm_id, row);
  } catch (e: any) {
    app.log.warn(`[ingest ${cc}] preload failed: ${e.message}`);
  }

  let classified = 0, inserted = 0, updated = 0, skipped = 0, errors = 0;

  for (const el of elements) {
    try {
      const tags = el.tags || {};
      const name = tags.name || tags['name:es'] || tags['name:en'];
      const geometry: GeoPoint[] = el.geometry;
      if (!name || !geometry || geometry.length < 4) { skipped++; continue; }

      const metrics = computeMetrics(geometry);
      if (!metrics) { skipped++; continue; }

      const { shape, confidence } = classify(metrics);
      if (confidence < 0.4) { skipped++; continue; }
      classified++;

      const lat = geometry.reduce((s, p) => s + p.lat, 0) / geometry.length;
      const lon = geometry.reduce((s, p) => s + p.lon, 0) / geometry.length;
      const osmId = `way/${el.id}`;
      const id = `osm_${el.id}`;
      const type = typeFromTags(tags);
      const city = (tags['addr:city'] || '').slice(0, 100) || null;
      const cap = parseInt(tags.capacity || tags.seats || '', 10) || null;

      if (existing.has(osmId)) { skipped++; continue; }

      const continent = CONTINENT_BY_CC[cc] || null;
      await query(
        `INSERT OR IGNORE INTO venues (id, name, type, country, continent, city, shape, seated_capacity, latitude, longitude, source, osm_id, shape_confidence, shape_metrics_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'osm', ?, ?, ?)`,
        [id, String(name).slice(0, 200), type, cc, continent, city, shape, cap, lat, lon, osmId, confidence, JSON.stringify(metrics)]
      );
      inserted++;
    } catch (e: any) {
      errors++;
      if (errors <= 3) app.log.error(`[ingest ${cc}] elem err: ${e.message?.slice(0, 80)}`);
    }
  }

  await query(
    `UPDATE venue_ingest_log SET status = 'done', fetched = ?, classified = ?, inserted = ?, updated = ?, skipped = ?, errors = ?, finished_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [elements.length, classified, inserted, updated, skipped, errors, logId]
  );
  app.log.info(`[ingest ${cc}] done: +${inserted} new, ${skipped} skipped, ${errors} errors`);
}

export async function venueIngestRoutes(app: FastifyInstance) {
  // POST /venues/ingest/run — sync, 1 country, background work
  app.post('/venues/ingest/run', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { country } = req.body || {};
    if (!country || String(country).length !== 2) return reply.code(400).send({ error: 'country ISO2 requerido' });
    const cc = String(country).toUpperCase();
    const config = findCountry(cc);
    if (!config) return reply.code(404).send({ error: `País ${cc} no está en config` });

    const logId = randomUUID();
    await query(
      `INSERT INTO venue_ingest_log (id, source, country_code, status, started_at) VALUES (?, 'osm', ?, 'running', CURRENT_TIMESTAMP)`,
      [logId, cc]
    );

    setImmediate(() => {
      runCountryIngest(cc, config, logId, app).catch((e: any) => {
        app.log.error(`[ingest ${cc}] fatal: ${e?.message || e}`);
        query(
          `UPDATE venue_ingest_log SET status = 'error', notes = ?, finished_at = CURRENT_TIMESTAMP WHERE id = ?`,
          [String(e?.message || e).slice(0, 500), logId]
        ).catch(() => {});
      });
    });

    return reply.send({ success: true, job_id: logId, country: cc });
  });

  // GET /venues/ingest/status — recent logs
  app.get('/venues/ingest/status', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const limit = Math.min(parseInt(req.query?.limit || '20', 10) || 20, 100);
    try {
      const res = await query(
        `SELECT id, country_code, status, fetched, classified, inserted, updated, skipped, errors,
                started_at, finished_at, notes, created_at
         FROM venue_ingest_log ORDER BY created_at DESC LIMIT ?`,
        [limit]
      );
      return reply.send({ logs: res.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // POST /venues/ingest/run-batch — multiple countries async sequential
  app.post('/venues/ingest/run-batch', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { countries } = req.body || {};
    if (!Array.isArray(countries) || countries.length === 0) {
      return reply.code(400).send({ error: 'countries array requerido' });
    }

    const jobs: Array<{ country: string; job_id: string }> = [];
    for (const raw of countries) {
      const cc = String(raw).toUpperCase();
      const config = findCountry(cc);
      if (!config) { jobs.push({ country: cc, job_id: 'NOT_FOUND' }); continue; }
      const logId = randomUUID();
      await query(
        `INSERT INTO venue_ingest_log (id, source, country_code, status, started_at) VALUES (?, 'osm', ?, 'running', CURRENT_TIMESTAMP)`,
        [logId, cc]
      );
      jobs.push({ country: cc, job_id: logId });
    }

    setImmediate(async () => {
      for (const job of jobs) {
        if (job.job_id === 'NOT_FOUND') continue;
        const config = findCountry(job.country);
        if (!config) continue;
        try {
          await runCountryIngest(job.country, config, job.job_id, app);
          await new Promise((r) => setTimeout(r, 8000));
        } catch (e: any) {
          app.log.error(`[ingest ${job.country}] fatal: ${e?.message || e}`);
          query(
            `UPDATE venue_ingest_log SET status = 'error', notes = ?, finished_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [String(e?.message || e).slice(0, 500), job.job_id]
          ).catch(() => {});
        }
      }
    });

    return reply.send({ success: true, jobs, message: `Batch de ${jobs.length} países iniciado en background` });
  });
}
