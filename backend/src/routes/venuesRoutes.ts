import { FastifyInstance } from 'fastify';
import { queryWithFailover as query } from '../db/adapters/index.js';

export async function venuesRoutes(app: FastifyInstance) {
  // Endpoint 1: Obtener todos los continentes y cuántos estadios tiene cada uno
  app.get('/venues/continents', async (req, reply) => {
    try {
      const res = await query('SELECT continent, COUNT(*) as count FROM venues GROUP BY continent ORDER BY count DESC');
      return reply.send({ continents: res.rows });
    } catch (error: any) {
      return reply.code(500).send({ error: error.message });
    }
  });

  // Endpoint 2: Obtener los estadios de un continente específico
  app.get('/venues', async (req: any, reply) => {
    try {
      const { continent } = req.query;
      let sql = 'SELECT * FROM venues';
      let args: any[] = [];
      
      if (continent) {
        sql += ' WHERE continent = ?';
        args.push(continent);
      }
      sql += ' ORDER BY country ASC, name ASC LIMIT 500'; // Límite para no saturar el móvil

      const res = await query(sql, args);
      return reply.send({ venues: res.rows });
    } catch (error: any) {
      return reply.code(500).send({ error: error.message });
    }
  });
}
