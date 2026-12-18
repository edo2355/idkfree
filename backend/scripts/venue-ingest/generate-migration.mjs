#!/usr/bin/env node
// generate-migration.mjs CU UY CR ... → crea SQL con INSERTs para todos los países
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { createHash } from 'crypto';

// Reutilizar el clasificador
const countries = process.argv.slice(2).filter(a => a.length === 2);
if (countries.length === 0) {
  console.error('Uso: node generate-migration.mjs CU UY CR ...');
  process.exit(1);
}

// ─── MÉTRICAS (idénticas al classify-and-ingest) ──────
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
  const sCircle = clamp(1 - Math.abs(F - 0.785) / 0.12) * clamp(1 - Math.abs(K - 1.0) / 0.25) * clamp(1 - Math.abs(A - 1.0) / 0.45);
  const sRect = clamp(1 - Math.abs(F - 1.0) / 0.12) * clamp(1 - Math.abs(K - 0.785) / 0.30);
  const sOct = clamp(1 - Math.abs(C - 8) / 3.5) * clamp(1 - Math.abs(F - 0.828) / 0.15) * clamp(1 - Math.abs(K - 0.95) / 0.22);
  const sCap = clamp(1 - Math.abs(F - 0.89) / 0.12) * clamp(1 - Math.abs(K - 0.85) / 0.18) * (A > 1.4 || A < 0.72 ? 1 : 0);
  const scores = { circular_bowl: sCircle, rectangular: sRect, octagonal: sOct, capsule: sCap };
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [topShape, topScore] = sorted[0];
  const secondScore = sorted[1]?.[1] ?? 0;
  const margin = topScore - secondScore;
  if (topScore < 0.55 || margin < 0.15) return { shape: 'custom', confidence: +Math.min(0.5, topScore).toFixed(2) };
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

function esc(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  return "'" + String(v).replace(/'/g, "''").replace(/\\/g, '\\\\') + "'";
}

// ─── PROCESAR ──────────────────────────────────────────
const lines = [];
lines.push('-- Auto-generado por generate-migration.mjs');
lines.push('-- Países: ' + countries.join(', '));
lines.push('-- Inserta venues con osm_id vía INSERT OR IGNORE (idempotente).');
lines.push('');

let totalClassified = 0, totalCustom = 0;

for (const cc of countries) {
  const rawFile = resolve(process.cwd(), 'data/osm', `${cc}.json`);
  if (!existsSync(rawFile)) {
    console.warn(`⚠️  ${cc}.json no existe, saltando`);
    continue;
  }
  const raw = JSON.parse(readFileSync(rawFile, 'utf8'));
  const elements = raw.elements || [];
  let ccCount = 0;

  for (const el of elements) {
    const tags = el.tags || {};
    const name = tags.name || tags['name:es'] || tags['name:en'];
    const geometry = el.geometry;
    if (!name || !geometry || geometry.length < 4) continue;

    const metrics = computeMetrics(geometry);
    if (!metrics) continue;

    const { shape, confidence } = classify(metrics);
    if (confidence < 0.4) continue;

    const lat = geometry.reduce((s, p) => s + p.lat, 0) / geometry.length;
    const lon = geometry.reduce((s, p) => s + p.lon, 0) / geometry.length;
    const osmId = `way/${el.id}`;
    const id = `osm_${el.id}`;
    const type = typeFromTags(tags);
    const city = (tags['addr:city'] || '').slice(0, 100) || null;
    const cap = parseInt(tags.capacity || tags.seats || '', 10) || null;

    if (shape === 'custom') totalCustom++;
    totalClassified++;
    ccCount++;

    lines.push(`INSERT OR IGNORE INTO venues (id, name, type, country, city, shape, seated_capacity, latitude, longitude, source, osm_id, shape_confidence, shape_metrics_json) VALUES (${esc(id)}, ${esc(name.slice(0, 200))}, ${esc(type)}, ${esc(cc)}, ${esc(city)}, ${esc(shape)}, ${esc(cap)}, ${lat}, ${lon}, 'osm', ${esc(osmId)}, ${confidence}, ${esc(JSON.stringify(metrics))});`);
  }
  console.log(`  ${cc}: ${ccCount} inserts`);
}

lines.push('');
// (sin comentario trailing — Turso rechaza statements comment-only)

const outPath = resolve(process.cwd(), 'src/db/migrations/077_ingest_latam_venues.sql');
writeFileSync(outPath, lines.join('\n'));
console.log('');
console.log(`✅ ${outPath}`);
console.log(`   ${lines.length} líneas · ${totalClassified} inserts clasificados`);
