import { FastifyInstance } from 'fastify';
import { queryWithFailover as query } from '../db/adapters/index.js';

export async function venuesRoutes(app: FastifyInstance) {
  // Ruta pública para obtener todos los recintos
  app.get('/venues', async (req, reply) => {
    try {
      const res = await query('SELECT id, name, country, city, capacity, latitude, longitude FROM venues ORDER BY name ASC');
      return reply.send({ venues: res.rows });
    } catch (error: any) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Error al obtener recintos' });
    }
  });
}
