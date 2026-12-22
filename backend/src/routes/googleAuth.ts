import { FastifyInstance } from 'fastify';
import { OAuth2Client } from 'google-auth-library';
import { queryWithFailover as query } from '../db/adapters/index.js';
import crypto from 'crypto';
import { hashPassword } from '../crypto/password.js';

export async function googleAuthRoutes(app: FastifyInstance) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    app.log.warn('⚠️  GOOGLE_CLIENT_ID no configurado - /auth/google deshabilitado');
  }
  const client = new OAuth2Client(clientId);

  app.post('/auth/google', async (req, reply) => {
    const { credential } = req.body as { credential?: string };
    if (!credential) return reply.code(400).send({ error: 'Credential faltante' });
    if (!clientId) return reply.code(500).send({ error: 'GOOGLE_CLIENT_ID no configurado' });

    try {
      const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
      const payload = ticket.getPayload();
      if (!payload || !payload.email) throw new Error('Token sin email');

      const email = payload.email;
      const name = payload.name || email.split('@')[0];
      const baseAlias = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20) || 'user';

      let res = await query(
        'SELECT uc.user_id as id, u.alias, u.name FROM user_credentials uc JOIN users u ON u.id = uc.user_id WHERE uc.email = ? AND u.deleted_at IS NULL ORDER BY uc.created_at DESC LIMIT 1',
        [email]
      );
      let user = res.rows[0];

      if (!user) {
        res = await query(
          'SELECT id, alias, name FROM users WHERE email = ? AND deleted_at IS NULL LIMIT 1',
          [email]
        );
        user = res.rows[0];
      }

      if (!user) {
        const userId = crypto.randomUUID();
        let finalAlias = baseAlias;
        let suffix = 1;
        while (suffix < 1000) {
          const taken = await query('SELECT 1 FROM users WHERE alias = ?', [finalAlias]);
          if (!taken.rows.length) break;
          finalAlias = baseAlias + suffix++;
        }
        await query(
          'INSERT INTO users (id, email, name, alias) VALUES (?, ?, ?, ?)',
          [userId, finalAlias + '@idkfree.local', name, finalAlias]
        );
        const randomHash = await hashPassword(crypto.randomBytes(32).toString('hex'));
        await query(
          'INSERT INTO user_credentials (id, user_id, email, password_hash) VALUES (?, ?, ?, ?)',
          [crypto.randomUUID(), userId, email, randomHash]
        );
        user = { id: userId, alias: finalAlias, name };
      }

      const jwtToken = app.jwt.sign({ sub: user.id, alias: user.alias });
      app.log.info({
        event: 'auth_google_login',
        method: 'google',
        userId: user.id,
        alias: user.alias,
        name: user.name,
        email,
        ip: (req as any).ip,
        ua: (req as any).headers?.['user-agent'],
      }, `✅ Google Login OK → ${user.alias} (${email})`);
      return reply.send({
        accessToken: jwtToken,
        user: { id: user.id, alias: user.alias, name: user.name },
      });
    } catch (error: any) {
      app.log.error('Error validando token Google:', error);
      return reply.code(401).send({ error: 'Token de Google inválido o expirado' });
    }
  });
}
