import fs from 'fs';
import path from 'path';
import { queryWithFailover as query } from '../db/adapters/index.js';

export async function checkAndSeedDatabase(app: any) {
  try {
    app.log.info("🌱 Verificando base de datos de venues...");
    
    // 1. Forzar la creación de la tabla si no existe
    await query(`
      CREATE TABLE IF NOT EXISTS venues (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT DEFAULT 'stadium',
        country TEXT, city TEXT, shape TEXT DEFAULT 'oval',
        seated_capacity INTEGER DEFAULT 0, standing_capacity INTEGER DEFAULT 0,
        sections_json TEXT, latitude REAL, longitude REAL, continent TEXT, region TEXT
      );
    `);

    // 2. Ver si está vacía
    const check = await query('SELECT COUNT(*) as count FROM venues');
    if (Number(check.rows[0].count) > 0) {
      app.log.info(`✅ Base de datos ya tiene ${check.rows[0].count} recintos. Saltando inyección.`);
      return;
    }

    // 3. Si está vacía, inyectar el archivo SQL
    const sqlPath = path.join(process.cwd(), 'seed_turso.sql');
    if (!fs.existsSync(sqlPath)) {
      app.log.warn("⚠️ No se encontró seed_turso.sql.");
      return;
    }

    app.log.info("📊 Inyectando recintos desde seed_turso.sql...");
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    const statements = sqlContent.split(';').map(s => s.trim()).filter(s => s.length > 0 && !s.startsWith('--'));

    let inserted = 0;
    for (const stmt of statemet[200~cd ~/idkfree/backend
cat << 'EOF' > src/utils/seed-db.ts
import fs from 'fs';
import path from 'path';
import { queryWithFailover as query } from '../db/adapters/index.js';

export async function checkAndSeedDatabase(app: any) {
  try {
    app.log.info("🌱 Verificando base de datos de venues...");
    
    // 1. Forzar la creación de la tabla si no existe
    await query(`
      CREATE TABLE IF NOT EXISTS venues (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT DEFAULT 'stadium',
        country TEXT, city TEXT, shape TEXT DEFAULT 'oval',
        seated_capacity INTEGER DEFAULT 0, standing_capacity INTEGER DEFAULT 0,
        sections_json TEXT, latitude REAL, longitude REAL, continent TEXT, region TEXT
      );
    `);

    // 2. Ver si está vacía
    const check = await query('SELECT COUNT(*) as count FROM venues');
    if (Number(check.rows[0].count) > 0) {
      app.log.info(`✅ Base de datos ya tiene ${check.rows[0].count} recintos. Saltando inyección.`);
      return;
    }

    // 3. Si está vacía, inyectar el archivo SQL
    const sqlPath = path.join(process.cwd(), 'seed_turso.sql');
    if (!fs.existsSync(sqlPath)) {
      app.log.warn("⚠️ No se encontró seed_turso.sql.");
      return;
    }

    app.log.info("📊 Inyectando recintos desde seed_turso.sql...");
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    const statements = sqlContent.split(';').map(s => s.trim()).filter(s => s.length > 0 && !s.startsWith('--'));

    let inserted = 0;
    for (const stmt of statements) {
      try { await query(stmt); inserted++; } catch (err) { /* ignore duplicates */ }
    }

    app.log.info(`🎉 ¡Inyección completada! ${inserted} recintos.`);

  } catch (error) {
    app.log.error("❌ Error crítico en DB:", error);
  }
}
