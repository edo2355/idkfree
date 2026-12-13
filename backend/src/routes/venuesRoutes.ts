import { FastifyInstance } from 'fastify';
import { queryWithFailover as query } from '../db/adapters/index.js';

export async function venuesRoutes(app: FastifyInstance) {
  app.get('/venues/continents', async (req, reply) => {
    try {
      const res = await query('SELECT continent, COUNT(*) as count FROM venues GROUP BY continent');
      return reply.send({ continents: res.rows });
    } catch (e: any) { return reply.code(500).send({ error: e.message }); }
  });

  app.get('/venues/countries', async (req: any, reply) => {
    try {
      const { continent } = req.query;
      if (!continent) return reply.code(400).send({ error: 'continent es requerido' });
      // Asumimos que la columna se llama 'country'. Si falla, ajustamos.
      const res = await query('SELECT DISTINCT country FROM venues WHERE continent = ? AND country IS NOT NULL ORDER BY country ASC', [continent]);
      return reply.send({ countries: res.rows.map((r: any) => r.country) });
    } catch (e: any) { return reply.code(500).send({ error: e.message }); }
  });

  app.get('/venues', async (req: any, reply) => {
    try {
      const { continent } = req.query;
      let sql = 'SELECT * FROM venues'; // SELECT * evita el error de columna faltante
      let args: any[] = [];
      if (continent) { sql += ' WHERE continent = ?'; args.push(continent); }
      sql += ' LIMIT 1000';
      const res = await query(sql, args);
      return reply.send({ venues: res.rows });
    } catch (e: any) { return reply.code(500).send({ error: e.message }); }
  });
}
