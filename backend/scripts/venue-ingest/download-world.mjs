#!/usr/bin/env node
// download-world.mjs — orquestador de descarga mundial por bbox grid.
// Uso:
//   node download-world.mjs                      → todos (skip ya descargados)
//   node download-world.mjs --region=americas    → solo Américas
//   node download-world.mjs --region=europe
//   node download-world.mjs --region=asia --region=africa
//   node download-world.mjs US BR MX             → países específicos
//   node download-world.mjs --force US           → re-descargar
//   node download-world.mjs --list               → lista disponible sin descargar

import { COUNTRIES, splitBbox } from './countries.mjs';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { resolve } from 'path';

const args = process.argv.slice(2);
const flags = new Set(args.filter(a => a.startsWith('--')));
const values = args.filter(a => !a.startsWith('--'));

const regions = args.filter(a => a.startsWith('--region=')).map(a => a.split('=')[1]);
const force = flags.has('--force');
const listOnly = flags.has('--list');
const skipPbfCountry = flags.has('--skip-pbf'); // skip US, BR, DE, etc. (los muy grandes)

const dataDir = resolve(process.cwd(), 'data/osm');
mkdirSync(dataDir, { recursive: true });

let targets = COUNTRIES;

if (regions.length > 0) targets = targets.filter(c => regions.includes(c.region));
if (values.length > 0) {
  const wanted = new Set(values.map(v => v.toUpperCase()));
  targets = targets.filter(c => wanted.has(c.code));
}
if (!force) targets = targets.filter(c => !existsSync(resolve(dataDir, `${c.code}.json`)));
if (skipPbfCountry) targets = targets.filter(c => !c.pbf);

if (listOnly) {
  console.log(`📋 Países disponibles (${targets.length}):`);
  for (const c of targets) {
    const grid = c.bbox ? `${c.grid[0]}×${c.grid[1]}` : '—';
    const tag = c.pbf ? ' [PBF]' : '';
    console.log(`  ${c.code}  ${c.name.padEnd(22)}  ${c.region.padEnd(10)}  grid ${grid}${tag}`);
  }
  process.exit(0);
}

if (targets.length === 0) {
  console.log('ℹ️  Nada que descargar (usa --force para re-bajar o --list para listar)');
  process.exit(0);
}

console.log(`📋 ${targets.length} países a descargar`);
console.log('');

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

function buildQuery(bbox) {
  // bbox viene como [minLon, minLat, maxLon, maxLat]
  // Overpass espera (south,west,north,east) = (minLat, minLon, maxLat, maxLon)
  const [minLon, minLat, maxLon, maxLat] = bbox;
  const bb = `${minLat},${minLon},${maxLat},${maxLon}`;
  return `[out:json][timeout:120];
(
  way["building"~"stadium|sports_hall|arena|theatre|cinema|events_venue"](${bb});
  way["leisure"~"stadium|sports_centre"](${bb});
  way["amenity"~"theatre|cinema|concert_hall|nightclub|events_venue"](${bb});
);
out geom tags;`;
}

async function queryOverpass(bbox) {
  for (const url of MIRRORS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'idkfree-venue-ingest/1.0 (contact idkfree@app)',
        },
        body: 'data=' + encodeURIComponent(buildQuery(bbox)),
        signal: AbortSignal.timeout(120000),
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (data.elements) return data;
    } catch { /* next mirror */ }
  }
  return null;
}

let okCount = 0, failCount = 0;
const failedCountries = [];

for (const c of targets) {
  if (!c.bbox) {
    console.log(`⏭️  ${c.code} ${c.name} — sin bbox definido (usa PBF manual)`);
    failedCountries.push(c);
    failCount++;
    continue;
  }

  const boxes = splitBbox(c.bbox, c.grid);
  console.log(`🔍 ${c.code} ${c.name} — ${boxes.length} bboxes (${c.grid[0]}×${c.grid[1]})`);
  const t0 = Date.now();

  const seen = new Set();
  const merged = [];
  let boxesOk = 0, boxesFail = 0;

  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    const bbStr = box.join(',');
    process.stdout.write(`   [${i + 1}/${boxes.length}] ${bbStr}... `);
    const data = await queryOverpass(bbStr);
    if (!data) {
      console.log('❌');
      boxesFail++;
    } else {
      console.log(`✅ ${data.elements.length}`);
      for (const el of data.elements) {
        const key = `way/${el.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(el);
        }
      }
      boxesOk++;
    }
    // pequeña pausa entre bboxes (respeto a Overpass)
    if (i < boxes.length - 1) await new Promise(r => setTimeout(r, 6000));
  }

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  if (merged.length === 0) {
    console.log(`   ❌ 0 elementos (${boxesOk} bboxes ok, ${boxesFail} fail) — ${elapsed}s`);
    failedCountries.push(c);
    failCount++;
    continue;
  }

  const outFile = resolve(dataDir, `${c.code}.json`);
  writeFileSync(outFile, JSON.stringify({ elements: merged }, null, 2));
  console.log(`   ✅ ${merged.length} únicos (${boxesOk}/${boxes.length} bboxes) — ${elapsed}s → ${c.code}.json`);
  okCount++;

  // pausa entre países
  await new Promise(r => setTimeout(r, 15000));
}

console.log('');
console.log(`═══════════════════════════════════════════════════`);
console.log(`✅ OK: ${okCount}  ❌ Fallidos: ${failCount}`);
console.log(`═══════════════════════════════════════════════════`);

if (failedCountries.length > 0) {
  console.log('');
  console.log('Fallidos (usa PBF para estos):');
  for (const c of failedCountries) {
    console.log(`  ${c.code}  ${c.name}${c.pbf ? '  → node pbf-extract.mjs ' + c.code : '  (sin config PBF)'}`);
  }
}
