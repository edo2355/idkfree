import fs from 'fs';
import path from 'path';
import { queryWithFailover as query } from '../db/adapters/index.js';

export async function checkAndSeedDatabase(app: any) {
  try {
    // 1. Buscamos el archivo SQL
    const sqlPath = path.join(process.cwd(), 'seed_turso.sql');
    if (!fs.existsSync(sqlPath)) {
      app.log.warn("⚠️ No se encontró seed_turso.sql. Saltando inyección.");
      return;
    }

    app.log.info("🌱 Iniciando inyección masiva desde seed_turso.sql...");
    
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // 2. Dividimos el archivo en sentencias
    const statements = sqlContent
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    app.log.info(`📊 Ejecutando ${statements.length} sentencias...`);

    // 3. Ejecutamos en lotes
    let inserted = 0;
    for (const stmt of statements) {
      if (stmt.trim().length === 0) continue;
      try {
        await query(stmt);
        inserted++;
      } catch (err) {
        // Ignoramos errores de duplicados (gracias al INSERT OR IGNORE)
      }
    }

    app.log.info(`🎉 ¡Inyección completada! ${inserted} sentencias ejecutadas exitosamente.`);

  } catch (error) {
    app.log.error("❌ Error crítico en el seed:", error);
  }
}
