import { FastifyInstance } from 'fastify';

export async function proxyAuthRoutes(app: FastifyInstance) {
  app.all('/proxy/firebase/*', async (req: any, reply) => {
    const originalUrl = req.raw.url;
    let pathWithQuery = originalUrl.replace('/api/proxy/firebase', '');

    // 🔥 INTERCEPTAR: getProjectConfig (el SDK lo llama al inicio y falla)
    if (pathWithQuery.includes('/v1/projects')) {
      app.log.info('🔥 Interceptado: /v1/projects → devolviendo JSON dummy');
      return reply.send({ 
        projectId: 'idkmedia-4553d',
        authorizedDomains: ['idkfree-1.onrender.com', 'localhost']
      });
    }

    // securetoken
    let targetUrl = '';
    if (pathWithQuery.includes('/v1/token')) {
      targetUrl = 'https://securetoken.googleapis.com' + pathWithQuery;
    } else {
      targetUrl = 'https://identitytoolkit.googleapis.com' + pathWithQuery;
    }

    try {
      const response = await fetch(targetUrl, {
        method: req.method,
        headers: { 'Content-Type': 'application/json' },
        body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body) : undefined,
      });
      const data = await response.json();
      return reply.code(response.status).send(data);
    } catch (error: any) {
      app.log.error('Error en Proxy Firebase: ' + error.message);
      return reply.code(500).send({ error: 'Error de conexión con Google' });
    }
  });
}
