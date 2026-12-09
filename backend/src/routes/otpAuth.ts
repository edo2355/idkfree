import { FastifyInstance } from 'fastify';
import crypto from 'crypto';
import { queryWithFailover as query } from '../db/adapters/index.js';

export async function otpAuthRoutes(app: FastifyInstance) {
  app.post('/auth/send-otp', async (req: any, reply) => {
    const { email } = req.body;
    if (!email) return reply.code(400).send({ error: 'Email requerido' });
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60000).toISOString();
    try {
      await query('CREATE TABLE IF NOT EXISTS otp_codes (email TEXT PRIMARY KEY, code TEXT, expires_at TEXT)');
      await query('INSERT OR REPLACE INTO otp_codes (email, code, expires_at) VALUES (?, ?, ?)', [email, code, expiresAt]);
      app.log.info('OTP para ' + email + ': ' + code);
      return reply.send({ success: true, message: 'Codigo enviado', code: code });
    } catch (error: any) {
      return reply.code(500).send({ error: 'Error al generar codigo: ' + error.message });
    }
  });

  app.post('/auth/verify-otp', async (req: any, reply) => {
    const { email, code } = req.body;
    if (!email || !code) return reply.code(400).send({ error: 'Datos incompletos' });
    try {
      const res = await query('SELECT * FROM otp_codes WHERE email = ? AND code = ?', [email, code]);
      if (res.rows.length === 0) return reply.code(401).send({ error: 'Codigo invalido' });
      const row = res.rows[0];
      if (new Date(row.expires_at) < new Date()) return reply.code(401).send({ error: 'Codigo expirado' });
      let userRes = await query('SELECT * FROM users WHERE email = ?', [email]);
      let user = userRes.rows[0];
      if (!user) {
        const userId = crypto.randomUUID();
        await query('INSERT INTO users (id, email, name, alias) VALUES (?, ?, ?, ?)', [userId, email, email.split('@')[0], email.split('@')[0]]);
        userRes = await query('SELECT * FROM users WHERE id = ?', [userId]);
        user = userRes.rows[0];
      }
      await query('DELETE FROM otp_codes WHERE email = ?', [email]);
      const token = app.jwt.sign({ userId: user.id, email: user.email });
      return reply.send({ accessToken: token, user: { id: user.id, alias: user.alias } });
    } catch (error: any) {
      return reply.code(500).send({ error: 'Error verificando OTP' });
    }
  });
}
