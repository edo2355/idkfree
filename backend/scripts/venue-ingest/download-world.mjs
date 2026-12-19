#!/usr/bin/env node
// download-world.mjs — v2: 1 query multi-bbox por país + backoff + pausa larga
import { COUNTRIES, splitBbox } from './countries.mjs';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { resolve } from 'path';

const args = process.argv.slice(2);
const flags = new Set(args.filter(a => a.startsWith('--')));
const values = args.filter(a => !a.startsWith('--'));
const regions = args.filter(a => a.startsWith('--region=')).map(a => a.split('=')[1]);
const force = flags.has('--force');
const listOnly = flags.has('--list');
const skipPbf = flags.has('--skip-pbf');
const useCenter = flags.has('--center');

const dataDir = resolve(process.cwd(), 'data/osm');
mkdirSync(dataDir, { recursive: true });

let targets = COUNTRIES;
if (regions.length > 0) targets = targets.filter(c => regions.includes(c.region));
if (values.length > 0) {
  const wanted = new Set(values.map(v => v.toUpperCase()));
  targets = targets.filter(c => wanted.has(c.code));
}
if (!force) targets = targets.filter(c => !existsSync(resolve(dataDir, `${c.code}.json`)));
if (skipPbf) targets = targets.filter(c => !c.pbf);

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
  console.log('ℹ️  Nada que descargar');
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

function buildQueryMulti(bboxes, outMode = 'geom') {
  const parts = [];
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
out ${outMode} tags;`;
}

async function queryOverpass(queryStr) {
  for (let attempt = 0; attempt < 5; attempt++) {
    for (const url of MIRRORS) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'idkfree-venue-ingest/1.0 (contact idkfree@app)',
          },
          body: 'data=' + encodeURIComponent(queryStr),
          signal: AbortSignal.timeout(180000),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.elements) return { data, url, attempt };
        }
      } catch {}
    }
    const wait = 60 * Math.pow(2, attempt); // 60, 120, 240, 480, 960s
    console.log(`   ⏳ backoff ${wait}s (intento ${attempt + 1}/5)...`);
    await new Promise(r => setTimeout(r, wait * 1000));
  }
  return null;
}

let okCount = 0, failCount = 0;
const failedCountries = [];

for (const c of targets) {
  if (!c.bbox) {
    console.log(`⏭️  ${c.code} ${c.name} — sin bbox`);
    failedCountries.push(c);
    failCount++;
    continue;
  }

  const boxes = splitBbox(c.bbox, c.grid);
  console.log(`🔍 ${c.code} ${c.name} — 1 query con ${boxes.length} bboxes`);
  const t0 = Date.now();

  const q = buildQueryMulti(boxes, useCenter ? 'center' : 'geom');
  const result = await queryOverpass(q);

  if (!result || !result.data?.elements?.length) {
    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`   ❌ 0 elementos — ${elapsed}s`);
    failedCountries.push(c);
    failCount++;
    await new Promise(r => setTimeout(r, 60000)); // 60s entre fallos
    continue;
  }

  const elements = result.data.elements;
  const outFile = resolve(dataDir, `${c.code}.json`);
  writeFileSync(outFile, JSON.stringify({ elements }, null, 2));
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`   ✅ ${elements.length} elementos — ${elapsed}s (${result.url.split('/')[2]})`);
  okCount++;

  await new Promise(r => setTimeout(r, 30000)); // 30s entre países ok
}

console.log('');
console.log(`═══════════════════════════════════════════════`);
console.log(`✅ OK: ${okCount}  ❌ Fallidos: ${failCount}`);
console.log(`═══════════════════════════════════════════════`);
