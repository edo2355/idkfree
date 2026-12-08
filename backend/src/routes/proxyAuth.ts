import { FastifyInstance } from 'fastify';

export async function proxyAuthRoutes(app: FastifyInstance) {
  // Proxy para Firebase Auth
  app.all('/proxy/firebase/*', async (req: any, reply) => {
    const originalUrl = req.raw.url;
    let pathWithQuery = originalUrl.replace('/api/proxy/firebase', '');
    
    // 🔥 ENRUTAMIENTO INTELIGENTE
    let targetUrl = '';
    
    // getProjectConfig → www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig
    if (pathWithQuery.includes('/v1/projects')) {
      const queryString = pathWithQuery.split('?')[1] || '';
      targetUrl = `https://www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig?${queryString}`;
    } 
    // securetoken
    else if (pathWithQuery.includes('/v1/token')) {
      targetUrl = `https://securetoken.googleapis.com${pathWithQuery}`;
    }
    // Todo lo demás va a identitytoolkit
    else {
      targetUrl = `https://identitytoolkit.googleapis.com${pathWithQuery}`;
    }
    
    app.log.info(`Proxy → ${targetUrl}`);
    
    try {
      const response = await fetch(targetUrl, {
        method: req.method,
        headers: { 'Content-Type': 'application/json' },
        body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body) : undefined,
      });
      const data = await response.json();
      return reply.code(response.status).send(data);
    } catch (error: any) {
      app.log.error(`Error en Proxy Firebase: ${error.message}`);
      return reply.code(500).send({ error: 'Error de conexión con Google' });
    }
  });
}
