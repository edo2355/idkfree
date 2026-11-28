import fs from 'fs';
import path from 'path';
import { queryWithFailover as query } from '../db/adapters/index.js'; // Ajusta esta ruta si tu adaptador se llama distinto

export async function checkAndSeedDatabase(app: any) {
  try {
    // 1. Verificamos si la tabla venues ya tiene datos
    const checkSql = "SELECT COUNT(*) as count FROM venues";
    let count = 0;
    
    try {
      const res = await query(checkSql);
      count = Number(res.rows[0]?.count || 0);
    } catch (e) {
      // Si la tabla no existe, count se queda en 0
      count = 0; 
    }

    if (count > 0) {
      app.log.info(`✅ La base de datos ya tiene ${count} recintos. Saltando seed.`);
      return;
    }

    // 2. Si está vacía, buscamos el archivo SQL
    const sqlPath = path.join(process.cwd(), 'seed_turso.sql');
    if (!fs.existsSync(sqlPath)) {
      app.log.warn("⚠️ No se encontró seed_turso.sql. Saltando inyección.");
      return;
    }

    app.log.info("🌱 Base de datos vacía. Iniciando inyección masiva desde seed_turso.sql...");
    
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // 3. Dividimos el archivo en sentencias individuales
    const statements = sqlContent
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    app.log.info(`📊 Ejecutando ${statements.length} sentencias...`);

    // 4. Ejecutamos en lotes (batch) para no saturar la conexión
    let inserted = 0;
    for (const stmt of statements) {
      if (stmt.trim().length === 0) continue;
      try {
        await query(stmt);
        inserted++;
      } catch (err) {
        // Ignoramos errores de duplicados (INSERT OR IGNORE ya hace esto, pero por si acaso)
      }
    }

    app.log.info(`🎉 ¡Inyección completada! ${inserted} sentencias ejecutadas exitosamente.`);

  } catch (error) {
    app.log.error("❌ Error crítico en el seed de la base de datos:", error);
  }
}
