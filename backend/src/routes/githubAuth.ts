import { FastifyInstance } from 'fastify';
import { queryWithFailover as query } from '../db/adapters/index.js';
import crypto from 'crypto';

export async function githubAuthRoutes(app: FastifyInstance) {
  app.post('/auth/github', async (req, reply) => {
    const { code } = req.body as { code: string };
    if (!code) return reply.code(400).send({ error: 'Código de GitHub faltante' });

    const CLIENT_ID = process.env.GITHUB_CLIENT_ID;
    const CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;

    try {
      // 1. Intercambiar el código por un token
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, code })
      });
      const tokenData = await tokenRes.json();
      if (!tokenData.access_token) throw new Error('No se pudo obtener el token de GitHub');

      // 2. Obtener datos del usuario
      const userRes = await fetch('https://api.github.com/user', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });
      const userData = await userRes.json();

      // 3. Intentar obtener email (puede ser null si es privado)
      const emailRes = await fetch('https://api.github.com/user/emails', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });
      const emails = await emailRes.json();
      
      // ⚠️ FALLBACK CRÍTICO: si no hay email, usamos el login + dominio
      let primaryEmail = emails.find((e: any) => e.primary)?.email 
                      || userData.email 
                      || (userData.login ? `${userData.login}@github.idkmedia.app` : null);
      
      if (!primaryEmail) {
        app.log.error('GitHub no devolvió email ni login. Datos:', userData);
        return reply.code(400).send({ error: 'No se pudo obtener email de GitHub' });
      }

      app.log.info(`GitHub user: ${userData.login}, email: ${primaryEmail}`);

      // 4. Buscar o crear usuario
      let res = await query('SELECT * FROM users WHERE email = ?', [primaryEmail]);
      let user = res.rows[0];

      if (!user) {
        const userId = crypto.randomUUID();
        const alias = userData.login || `user_${userId.slice(0, 8)}`;
        await query(
          'INSERT INTO users (id, email, name, alias) VALUES (?, ?, ?, ?)', 
          [userId, primaryEmail, userData.name || alias, alias]
        );
        res = await query('SELECT * FROM users WHERE id = ?', [userId]);
        user = res.rows[0];
        app.log.info(`Nuevo usuario creado desde GitHub: ${alias}`);
      }

      // 5. Generar JWT
      const jwtToken = app.jwt.sign({ userId: user.id, email: user.email });
      
      return reply.send({ 
        accessToken: jwtToken, 
        user: { id: user.id, alias: user.alias, name: user.name } 
      });

    } catch (error: any) {
      app.log.error(`Error autenticando con GitHub: ${error.message}`);
      return reply.code(500).send({ error: 'Error autenticando con GitHub', detail: error.message });
    }
  });
}
