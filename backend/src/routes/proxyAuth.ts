import { FastifyInstance } from 'fastify';

export async function proxyAuthRoutes(app: FastifyInstance) {
  // Proxy para autenticación de Firebase (identitytoolkit)
  app.all('/proxy/firebase/*', async (req: any, reply) => {
    const path = req.params['*'];
    const targetUrl = `https://identitytoolkit.googleapis.com/${path}`;
    
    try {
      const response = await fetch(targetUrl, {
        method: req.method,
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'https://idkfree-1.onrender.com',
        },
        body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body) : undefined,
      });

      const data = await response.json();
      return reply.code(response.status).send(data);
    } catch (error: any) {
      app.log.error(`Error en Proxy Firebase (identitytoolkit): ${error.message}`);
      return reply.code(500).send({ error: 'Error de conexión con Google desde el servidor' });
    }
  });

  // Proxy para tokens de Firebase (securetoken)
  app.all('/proxy/firebase-token/*', async (req: any, reply) => {
    const path = req.params['*'];
    const targetUrl = `https://securetoken.googleapis.com/${path}`;
    
    try {
      const response = await fetch(targetUrl, {
        method: req.method,
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'https://idkfree-1.onrender.com',
        },
        body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body) : undefined,
      });

      const data = await response.json();
      return reply.code(response.status).send(data);
    } catch (error: any) {
      app.log.error(`Error en Proxy Firebase (securetoken): ${error.message}`);
      return reply.code(500).send({ error: 'Error de conexión con Google desde el servidor' });
    }
  });
}
