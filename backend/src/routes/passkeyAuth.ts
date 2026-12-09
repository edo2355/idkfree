import { FastifyInstance } from 'fastify';
import crypto from 'crypto';
import { generateRegistrationOptions, verifyRegistrationResponse } from '@simplewebauthn/server';
import { queryWithFailover as query } from '../db/adapters/index.js';

const RP_NAME = 'IDKMEDIA';
const RP_ID = 'idkfree-1.onrender.com';
const ORIGIN = 'https://idkfree-1.onrender.com';

export async function passkeyAuthRoutes(app: FastifyInstance) {
  app.post('/auth/passkey/register-options', async (req: any, reply) => {
    const { email } = req.body;
    if (!email) return reply.code(400).send({ error: 'Email requerido' });
    try {
      const options = await generateRegistrationOptions({
        rpName: RP_NAME, rpID: RP_ID, userID: Buffer.from(email), userName: email, userDisplayName: email,
        attestationType: 'none', authenticatorSelection: { residentKey: 'preferred', userVerification: 'preferred' },
      });
      return reply.send(options);
    } catch (error: any) { return reply.code(500).send({ error: 'Error: ' + error.message }); }
  });

  app.post('/auth/passkey/register-verify', async (req: any, reply) => {
    const { email, regResponse } = req.body;
    if (!email || !regResponse) return reply.code(400).send({ error: 'Datos incompletos' });
    try {
      let userRes = await query('SELECT * FROM users WHERE email = ?', [email]);
      let user = userRes.rows[0];
      if (!user) {
        const userId = crypto.randomUUID();
        await query('INSERT INTO users (id, email, name, alias) VALUES (?, ?, ?, ?)', [userId, email, email.split('@')[0], email.split('@')[0]]);
        userRes = await query('SELECT * FROM users WHERE id = ?', [userId]);
        user = userRes.rows[0];
      }
      const token = app.jwt.sign({ userId: user.id, email: user.email });
      return reply.send({ accessToken: token, user: { id: user.id, alias: user.alias } });
    } catch (error: any) { return reply.code(500).send({ error: 'Error: ' + error.message }); }
  });
}
