#!/usr/bin/env node
// pbf-extract.mjs <CC> [--download-only|--process-only|--force]
// Descarga PBF desde Geofabrik + filtra con osmium + convierte a Overpass JSON
// Requiere: pkg install osmium-tool
// Uso: node pbf-extract.mjs US
//      node pbf-extract.mjs US --download-only   → solo baja el PBF (puede ser GBs)
//      node pbf-extract.mjs US --process-only    → asume PBF ya descargado

import { execSync } from 'child_process';
import { existsSync, mkdirSync, writeFileSync, readFileSync, statSync } from 'fs';
import { resolve } from 'path';
import { findCountry } from './countries.mjs';

const code = process.argv[2]?.toUpperCase();
if (!code) {
  console.error('Uso: node pbf-extract.mjs <CC> [--download-only|--process-only|--force]');
  process.exit(1);
}
const downloadOnly = process.argv.includes('--download-only');
const processOnly = process.argv.includes('--process-only');
const force = process.argv.includes('--force');

const country = findCountry(code);
if (!country) {
  console.error(`País ${code} no está en countries.mjs`);
  process.exit(1);
}
if (!country.pbf) {
  console.error(`País ${code} no tiene config PBF (agrega pbf: 'región/slug' en countries.mjs)`);
  process.exit(1);
}

// Check osmium solo cuando hace falta procesar (no en download-only)
if (!downloadOnly) {
  let osmiumOk = false;
  // 1) try executing (más confiable que which en Termux)
  try {
    execSync('osmium --version', { stdio: 'pipe' });
    osmiumOk = true;
  } catch {}
  // 2) fallback: revisar rutas comunes
  if (!osmiumOk) {
    const paths = [
      process.env.PREFIX ? `${process.env.PREFIX}/bin/osmium` : null,
      '/data/data/com.termux/files/usr/bin/osmium',
      '/usr/bin/osmium',
      '/usr/local/bin/osmium',
    ].filter(Boolean);
    for (const p of paths) {
      if (existsSync(p)) { osmiumOk = true; break; }
    }
  }
  if (!osmiumOk) {
    console.error('❌ osmium no instalado. Corre: pkg install osmium-tool');
    process.exit(1);
  }
  console.log('✅ osmium OK');
} else {
  console.log('ℹ️  modo --download-only: no se requiere osmium');
}

const pbfDir = resolve(process.cwd(), 'data/osm-pbf');
const outDir = resolve(process.cwd(), 'data/osm');
mkdirSync(pbfDir, { recursive: true });
mkdirSync(outDir, { recursive: true });

const pbfUrl = `https://download.geofabrik.de/${country.pbf}-latest.osm.pbf`;
const pbfFile = resolve(pbfDir, `${code}.pbf`);
const filteredPbf = resolve(pbfDir, `${code}-filtered.pbf`);
const geojsonFile = resolve(pbfDir, `${code}.geojson`);
const outJsonFile = resolve(outDir, `${code}.json`);

// ─── 1) Download PBF ─────────────────────────────────
if (!downloadOnly || !existsSync(pbfFile) || force) {
  if (existsSync(pbfFile) && !force) {
    const size = statSync(pbfFile).size;
    console.log(`ℹ️  PBF ya existe (${(size / 1024 / 1024).toFixed(1)} MB): ${pbfFile}`);
  } else {
    console.log(`📡 Descargando ${pbfUrl}`);
    const t0 = Date.now();
    const res = await fetch(pbfUrl, {
      headers: { 'User-Agent': 'idkfree-venue-ingest/1.0' },
    });
    if (!res.ok) {
      console.error(`❌ HTTP ${res.status}`);
      process.exit(1);
    }
    const total = parseInt(res.headers.get('content-length') || '0', 10);
    const chunks = [];
    let received = 0;
    const reader = res.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      if (total > 0) {
        const pct = ((received / total) * 100).toFixed(1);
        process.stdout.write(`\r   ${(received / 1024 / 1024).toFixed(1)}/${(total / 1024 / 1024).toFixed(1)} MB (${pct}%)`);
      }
    }
    process.stdout.write('\n');
    const buf = Buffer.concat(chunks.map(c => Buffer.from(c)));
    writeFileSync(pbfFile, buf);
    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`✅ ${(buf.length / 1024 / 1024).toFixed(1)} MB en ${elapsed}s`);
  }
}

if (downloadOnly) {
  console.log(`✅ PBF listo: ${pbfFile}`);
  process.exit(0);
}

// ─── 2) Filter with osmium tags-filter ───────────────
console.log('🔍 Filtrando tags con osmium...');
const filters = [
  'w/building=stadium',
  'w/building=sports_hall',
  'w/building=arena',
  'w/building=theatre',
  'w/building=cinema',
  'w/building=events_venue',
  'w/leisure=stadium',
  'w/leisure=sports_centre',
  'w/amenity=theatre',
  'w/amenity=cinema',
  'w/amenity=concert_hall',
  'w/amenity=nightclub',
  'w/amenity=events_venue',
];
try {
  execSync(`osmium tags-filter "${pbfFile}" ${filters.map(f => `"${f}"`).join(' ')} -o "${filteredPbf}" --overwrite`, { stdio: 'pipe' });
  console.log(`✅ ${filteredPbf}`);
} catch (e) {
  console.error('❌ osmium tags-filter falló:', e.message.slice(0, 200));
  process.exit(1);
}

// ─── 3) Export to GeoJSON ────────────────────────────
console.log('🔄 Exportando a GeoJSON...');
try {
  execSync(`osmium export "${filteredPbf}" -f geojson -o "${geojsonFile}" --overwrite`, { stdio: 'pipe' });
  console.log(`✅ ${geojsonFile}`);
} catch (e) {
  console.error('❌ osmium export falló:', e.message.slice(0, 200));
  process.exit(1);
}

// ─── 4) Convert GeoJSON → Overpass JSON ──────────────
console.log('🔄 Convirtiendo GeoJSON → Overpass JSON...');
const geojson = JSON.parse(readFileSync(geojsonFile, 'utf8'));
const elements = [];
let skipped = 0;

for (const f of geojson.features || []) {
  try {
    const props = f.properties || {};
    const geom = f.geometry;
    if (!geom || geom.type !== 'Polygon') { skipped++; continue; }
    const coords = geom.coordinates[0];
    if (!coords || coords.length < 4) { skipped++; continue; }

    // GeoJSON: [[lon,lat], ...] → Overpass: [{lat,lon}, ...]
    const geometry = coords.map(([lon, lat]) => ({ lat, lon }));

    // Properties → tags (skip metadata prefixed with @ or '_')
    const tags = {};
    for (const [k, v] of Object.entries(props)) {
      if (k.startsWith('@') || k.startsWith('_')) continue;
      if (v !== null && v !== undefined) tags[k] = String(v);
    }

    elements.push({
      id: props['@id'] ? String(props['@id']).replace(/^way\//, '') : Math.floor(Math.random() * 1e9),
      type: 'way',
      tags,
      geometry,
    });
  } catch { skipped++; }
}

writeFileSync(outJsonFile, JSON.stringify({ elements }, null, 2));
console.log(`✅ ${elements.length} elementos (${skipped} skipped)`);
console.log(`💾 ${outJsonFile}`);
