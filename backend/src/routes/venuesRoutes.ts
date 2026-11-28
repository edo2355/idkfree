import { FastifyInstance } from 'fastify';
import { queryWithFailover as query } from '../db/adapters/index.js';

export async function venuesRoutes(app: FastifyInstance) {
  app.get('/venues', async (req, reply) => {
    try {
      // Usamos * para evitar el error si las columnas se llaman diferente
      const res = await query('SELECT * FROM venues ORDER BY name ASC LIMIT 10000');
      return reply.send({ venues: res.rows });
    } catch (error: any) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Error al obtener recintos: ' + error.message });
    }
  });
}
