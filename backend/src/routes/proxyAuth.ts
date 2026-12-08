import { FastifyInstance } from 'fastify';

export async function proxyAuthRoutes(app: FastifyInstance) {
  // Proxy para Firebase Auth
  app.all('/proxy/firebase/*', async (req: any, reply) => {
    // Capturamos la URL completa, incluyendo la query string (?key=...)
    const originalUrl = req.raw.url; // Ejemplo: /api/proxy/firebase/v1/projects?key=AIzaSy...
    const pathWithQuery = originalUrl.replace('/api/proxy/firebase', '');
    const targetUrl = `https://identitytoolkit.googleapis.com${pathWithQuery}`;
    
    try {
      const response = await fetch(targetUrl, {
        method: req.method,
        headers: {
          'Content-Type': 'application/json',
          // No enviamos Origin para evitar bloqueos de Google
        },
        body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body) : undefined,
      });

      const data = await response.json();
      return reply.code(response.status).send(data);
    } catch (error: any) {
      app.log.error(`Error en Proxy Firebase: ${error.message}`);
      return reply.code(500).send({ error: 'Error de conexión con Google desde el servidor' });
    }
  });

  // Proxy para Tokens de Firebase
  app.all('/proxy/firebase-token/*', async (req: any, reply) => {
    const originalUrl = req.raw.url;
    const pathWithQuery = originalUrl.replace('/api/proxy/firebase-token', '');
    const targetUrl = `https://securetoken.googleapis.com${pathWithQuery}`;
    
    try {
      const response = await fetch(targetUrl, {
        method: req.method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body) : undefined,
      });

      const data = await response.json();
      return reply.code(response.status).send(data);
    } catch (error: any) {
      app.log.error(`Error en Proxy Firebase Token: ${error.message}`);
      return reply.code(500).send({ error: 'Error de conexión con Google desde el servidor' });
    }
  });
}
