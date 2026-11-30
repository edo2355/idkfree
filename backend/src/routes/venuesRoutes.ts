import { FastifyInstance } from 'fastify';
import { queryWithFailover as query } from '../db/adapters/index.js';

export async function venuesRoutes(app: FastifyInstance) {
  // 1. Obtener continentes
  app.get('/venues/continents', async (req, reply) => {
    try {
      const res = await query('SELECT continent, COUNT(*) as count FROM venues GROUP BY continent ORDER BY count DESC');
      return reply.send({ continents: res.rows });
    } catch (error: any) { return reply.code(500).send({ error: error.message }); }
  });

  // 2. Obtener países de un continente (NUEVO)
  app.get('/venues/countries', async (req: any, reply) => {
    try {
      const { continent } = req.query;
      let sql = 'SELECT DISTINCT country FROM venues';
      let args: any[] = [];
      
      if (continent) {
        sql += ' WHERE continent = ?';
        args.push(continent);
      }
      sql += ' ORDER BY country ASC';

      const res = await query(sql, args);
      // Mapeamos para devolver un array simple de strings: ["Argentina", "Brazil", ...]
      return reply.send({ countries: res.rows.map((r: any) => r.country) });
    } catch (error: any) { return reply.code(500).send({ error: error.message }); }
  });

  // 3. Obtener venues por continente/país
  app.get('/venues', async (req: any, reply) => {
    try {
      const { continent } = req.query;
      let sql = 'SELECT * FROM venues';
      let args: any[] = [];
      
      if (continent) {
        sql += ' WHERE continent = ?';
        args.push(continent);
      }
      sql += ' ORDER BY name ASC LIMIT 1000';

      const res = await query(sql, args);
      return reply.send({ venues: res.rows });
    } catch (error: any) { return reply.code(500).send({ error: error.message }); }
  });
}
