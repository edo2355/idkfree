#!/usr/bin/env node
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { resolve } from 'path';

const country = process.argv[2];
if (!country || country.length !== 2) {
  console.error('Uso: node fetch-osm.mjs <ISO2> (ej: CU, ES, US)');
  process.exit(1);
}
const cc = country.toUpperCase();
const dataDir = resolve(process.cwd(), 'data/osm');
mkdirSync(dataDir, { recursive: true });
const outFile = resolve(dataDir, `${cc}.json`);

if (existsSync(outFile) && !process.argv.includes('--force')) {
  console.log(`ℹ️  ${outFile} ya existe. Usa --force para re-descargar.`);
  process.exit(0);
}

const query = `[out:json][timeout:180];
area["ISO3166-1"="${cc}"][admin_level=2]->.a;
(
  way["building"="stadium"](area.a);
  way["leisure"="stadium"](area.a);
  way["building"="sports_hall"](area.a);
  way["leisure"="sports_centre"](area.a);
  way["amenity"="theatre"](area.a);
  way["amenity"="cinema"](area.a);
  way["amenity"="concert_hall"](area.a);
  way["amenity"="nightclub"](area.a);
  way["amenity"="events_venue"](area.a);
  way["building"="arena"](area.a);
);
out geom tags;`;

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

let ok = false;
for (const url of MIRRORS) {
  try {
    console.log(`📡 Probando ${url}...`);
    const t0 = Date.now();
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'idkfree-venue-ingest/1.0 (contact: idkfree@app)' },
      body: 'data=' + encodeURIComponent(query),
      signal: AbortSignal.timeout(120000),
    });
    if (!res.ok) {
      console.warn(`⚠️  HTTP ${res.status} en ${url}`);
      continue;
    }
    const data = await res.json();
    if (!data.elements) {
      console.warn(`⚠️  Respuesta sin elements en ${url}`);
      continue;
    }
    console.log(`✅ ${data.elements.length} elementos en ${((Date.now() - t0) / 1000).toFixed(1)}s (${url})`);
    writeFileSync(outFile, JSON.stringify(data, null, 2));
    console.log(`💾 Guardado en ${outFile}`);
    ok = true;
    break;
  } catch (e) {
    console.warn(`❌ ${url} falló: ${e.message}`);
  }
}

if (!ok) {
  console.error('❌ Todos los mirrors fallaron. Revisa tu DNS/conexión.');
  process.exit(1);
}
