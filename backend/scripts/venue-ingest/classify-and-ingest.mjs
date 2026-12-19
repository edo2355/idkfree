#!/usr/bin/env node
// classify-and-ingest.mjs <ISO2> [--dry-run]
// Preload de venues del país en 1 query → clasificar en memoria → batch upsert.
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { createClient } from '@libsql/client/web';
import { randomUUID } from 'crypto';

const country = process.argv[2];
const DRY = process.argv.includes('--dry-run');
const RECLASSIFY = process.argv.includes('--reclassify');
if (!country || country.length !== 2) {
  console.error('Uso: node classify-and-ingest.mjs <ISO2> [--dry-run]');
  process.exit(1);
}
const cc = country.toUpperCase();
const rawFile = resolve(process.cwd(), 'data/osm', `${cc}.json`);
if (!existsSync(rawFile)) {
  console.error(`❌ No existe ${rawFile}. Corre fetch-osm.mjs ${cc} primero.`);
  process.exit(1);
}

const c = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

// Retry wrapper para Turso (transient failures)
async function exec(sql, args, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      return await c.execute({ sql, args });
    } catch (e) {
      if (i === retries - 1) throw e;
      await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
}

// ─── MÉTRICAS DE POLÍGONO ─────────────────────────────
function computeMetrics(coords) {
  if (!Array.isArray(coords) || coords.length < 4) return null;
  let pts = coords.map(p => [p.lon, p.lat]);
  if (pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts = pts.slice(0, -1);
  if (pts.length < 3) return null;

  const latMean = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const cosLat = Math.cos(latMean * Math.PI / 180);
  const local = pts.map(([lon, lat]) => [lon * cosLat * 111320, lat * 111320]);

  const xs = local.map(p => p[0]), ys = local.map(p => p[1]);
  const bw = Math.max(...xs) - Math.min(...xs);
  const bh = Math.max(...ys) - Math.min(...ys);
  const bboxArea = bw * bh;
  if (bboxArea < 100) return null;

  let area = 0;
  for (let i = 0; i < local.length; i++) {
    const [x1, y1] = local[i]; const [x2, y2] = local[(i + 1) % local.length];
    area += x1 * y2 - x2 * y1;
  }
  area = Math.abs(area) / 2;

  let perim = 0;
  for (let i = 0; i < local.length; i++) {
    const [x1, y1] = local[i]; const [x2, y2] = local[(i + 1) % local.length];
    perim += Math.hypot(x2 - x1, y2 - y1);
  }

  let corners = 0; const thresh = 30 * Math.PI / 180;
  for (let i = 0; i < local.length; i++) {
    const p0 = local[(i - 1 + local.length) % local.length];
    const p1 = local[i];
    const p2 = local[(i + 1) % local.length];
    const v1 = [p1[0] - p0[0], p1[1] - p0[1]];
    const v2 = [p2[0] - p1[0], p2[1] - p1[1]];
    const mag = Math.hypot(...v1) * Math.hypot(...v2);
    if (mag < 1e-6) continue;
    const cosA = (v1[0] * v2[0] + v1[1] * v2[1]) / mag;
    const ang = Math.acos(Math.max(-1, Math.min(1, cosA)));
    if ((Math.PI - ang) > thresh) corners++;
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

function classify(metrics) {
  const { fillRatio: F, compactness: K, corners: C, aspect: A } = metrics;
  const clamp = (v) => Math.max(0, Math.min(1, v));

  // Scores multiplicativos (0..1). Tolerancias más amplias para no forzar custom de más.
  const sCircle = clamp(1 - Math.abs(F - 0.785) / 0.12) *
                  clamp(1 - Math.abs(K - 1.0) / 0.25) *
                  clamp(1 - Math.abs(A - 1.0) / 0.45);

  const sRect = clamp(1 - Math.abs(F - 1.0) / 0.12) *
                clamp(1 - Math.abs(K - 0.785) / 0.30);

  const sOct = clamp(1 - Math.abs(C - 8) / 3.5) *
               clamp(1 - Math.abs(F - 0.828) / 0.15) *
               clamp(1 - Math.abs(K - 0.95) / 0.22);

  const sCap = clamp(1 - Math.abs(F - 0.89) / 0.12) *
               clamp(1 - Math.abs(K - 0.85) / 0.18) *
               (A > 1.4 || A < 0.72 ? 1 : 0);

  // horseshoe NO se auto-clasifica (ambigua). Se elige manual en el wizard.
  const scores = { circular_bowl: sCircle, rectangular: sRect, octagonal: sOct, capsule: sCap };
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [topShape, topScore] = sorted[0];
  const secondScore = sorted[1]?.[1] ?? 0;
  const margin = topScore - secondScore;

  if (topScore < 0.55 || margin < 0.15) {
    return { shape: 'custom', confidence: +Math.min(0.5, topScore).toFixed(2) };
  }
  return { shape: topShape, confidence: +Math.min(0.95, topScore).toFixed(2) };
}

function typeFromTags(tags) {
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

// ─── MAIN ─────────────────────────────────────────────
const raw = JSON.parse(readFileSync(rawFile, 'utf8'));
const elements = raw.elements || [];
console.log(`📂 ${elements.length} elementos leídos`);

// 1) Preload de existentes del país en UNA query (con retry)
let existingByOsm = new Map();
let existingByCoord = [];
let preloadOk = false;

if (!DRY) {
  try {
    const r = await exec(
      `SELECT id, osm_id, latitude, longitude, shape, source FROM venues WHERE country = ?`,
      [cc]
    );
    for (const row of r.rows) {
      if (row.osm_id) existingByOsm.set(row.osm_id, row);
      if (row.latitude != null && row.longitude != null) {
        existingByCoord.push({ id: row.id, lat: +row.latitude, lon: +row.longitude, shape: row.shape });
      }
    }
    preloadOk = true;
    console.log(`📚 Preload: ${existingByOsm.size} con osm_id · ${existingByCoord.length} con coords`);
  } catch (e) {
    console.warn(`⚠️  Preload falló (${e.message.slice(0, 60)}). Continuando en modo "asumir todos nuevos".`);
  }
} else {
  console.log(`🧪 DRY-RUN — sin conexión a Turso (solo clasificación local)`);
}

// 2) Loop de clasificación en memoria
let classified = 0, skipped = 0, wouldInsert = [], wouldUpdate = [];
let skipReasons = { no_name: 0, no_geom: 0, small: 0, low_conf: 0 };

for (let i = 0; i < elements.length; i++) {
  const el = elements[i];
  try {
    const tags = el.tags || {};
    const name = tags.name || tags['name:es'] || tags['name:en'];
    const geometry = el.geometry;
    if (!name) { skipReasons.no_name++; skipped++; continue; }
    if (!geometry || geometry.length < 4) { skipReasons.no_geom++; skipped++; continue; }

    const metrics = computeMetrics(geometry);
    if (!metrics) { skipReasons.small++; skipped++; continue; }

    const { shape, confidence } = classify(metrics);
    if (confidence < 0.4) { skipReasons.low_conf++; skipped++; continue; }
    classified++;

    const lat = geometry.reduce((s, p) => s + p.lat, 0) / geometry.length;
    const lon = geometry.reduce((s, p) => s + p.lon, 0) / geometry.length;
    const osmId = `way/${el.id}`;

    const insertPayload = {
      id: `osm_${el.id}`,
      name: name.slice(0, 200),
      type: typeFromTags(tags),
      country: cc,
      city: (tags['addr:city'] || '').slice(0, 100) || null,
      shape,
      seated_capacity: parseInt(tags.capacity || tags.seats || '', 10) || null,
      latitude: lat, longitude: lon,
      osm_id: osmId,
      shape_confidence: confidence,
      shape_metrics_json: JSON.stringify(metrics),
    };

    if (preloadOk) {
      const byOsm = existingByOsm.get(osmId);
      if (byOsm) {
        if (RECLASSIFY || !byOsm.shape || byOsm.shape === 'unknown' || byOsm.shape === 'Desconocido') {
          wouldUpdate.push({ id: byOsm.id, shape, confidence, metrics, osm_id: osmId });
        } else { skipped++; skipReasons.low_conf++; continue; }
      } else {
        // buscar por coords cercanas
        const near = existingByCoord.find(v => Math.abs(v.lat - lat) < 0.0015 && Math.abs(v.lon - lon) < 0.0015);
        if (near) {
          if (RECLASSIFY || !near.shape || near.shape === 'unknown' || near.shape === 'Desconocido') {
            wouldUpdate.push({ id: near.id, shape, confidence, metrics, osm_id: osmId });
          } else { skipped++; skipReasons.low_conf++; continue; }
        } else {
          wouldInsert.push(insertPayload);
        }
      }
    } else {
      wouldInsert.push(insertPayload);
    }

    if ((i + 1) % 200 === 0) console.log(`   ... ${i + 1}/${elements.length} procesados`);

  } catch (e) {
    console.error('❌ elem', el.id, e.message.slice(0, 80));
  }
}

console.log('');
console.log(`📊 Resumen ${cc} (${DRY ? 'DRY-RUN' : 'aplicado'}):`);
console.log(`   fetched:    ${elements.length}`);
console.log(`   classified: ${classified}`);
console.log(`   would ins:  ${wouldInsert.length}`);
console.log(`   would upd:  ${wouldUpdate.length}`);
console.log(`   skipped:    ${skipped}`);
console.log(`     - sin name:  ${skipReasons.no_name}`);
console.log(`     - sin geom:  ${skipReasons.no_geom}`);
console.log(`     - área <100m²: ${skipReasons.small}`);
console.log(`     - low conf o ya tenía shape: ${skipReasons.low_conf}`);

if (DRY) {
  console.log('');
  console.log('🧪 DRY-RUN — nada escrito a Turso. Corre sin --dry-run para aplicar.');
  process.exit(0);
}

// 3) Aplicar: batches de 50
const logId = randomUUID();
await exec(`INSERT INTO venue_ingest_log (id, source, country_code, status, fetched, classified, started_at) VALUES (?, 'osm', ?, 'running', ?, ?, CURRENT_TIMESTAMP)`,
  [logId, cc, elements.length, classified]);

let inserted = 0, updated = 0, errors = 0;

// Inserts
for (let i = 0; i < wouldInsert.length; i += 50) {
  const batch = wouldInsert.slice(i, i + 50);
  for (const b of batch) {
    try {
      await exec(
        `INSERT OR IGNORE INTO venues (id, name, type, country, city, shape, seated_capacity, latitude, longitude, source, osm_id, shape_confidence, shape_metrics_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'osm', ?, ?, ?)`,
        [b.id, b.name, b.type, b.country, b.city, b.shape, b.seated_capacity, b.latitude, b.longitude, b.osm_id, b.shape_confidence, b.shape_metrics_json]
      );
      inserted++;
    } catch (e) { errors++; console.error('ins err', b.name, e.message.slice(0, 60)); }
  }
  console.log(`   ↳ insert batch ${Math.floor(i / 50) + 1}: ${inserted} total`);
}

// Updates
for (const u of wouldUpdate) {
  try {
    await exec(`UPDATE venues SET shape = ?, shape_confidence = ?, shape_metrics_json = ?, osm_id = ?, source = COALESCE(source, 'osm') WHERE id = ?`,
      [u.shape, u.confidence, JSON.stringify(u.metrics), u.osm_id, u.id]);
    updated++;
  } catch (e) { errors++; console.error('upd err', u.id, e.message.slice(0, 60)); }
}

await exec(`UPDATE venue_ingest_log SET status = 'done', inserted = ?, updated = ?, skipped = ?, errors = ?, finished_at = CURRENT_TIMESTAMP WHERE id = ?`,
  [inserted, updated, skipped, errors, logId]);

console.log('');
console.log(`✅ APLICADO: ${inserted} insertados, ${updated} actualizados, ${skipped} saltados, ${errors} errores`);
console.log(`📋 Log: ${logId.slice(0, 8)}`);
