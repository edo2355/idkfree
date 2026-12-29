import type { FastifyInstance } from 'fastify';
import { createInvoice, handleWebhook } from '../services/qvapayService.js';
import { requireAuth } from '../middleware/auth.js';

export async function qvapayRoutes(app: FastifyInstance) {
  app.post('/qvapay/create-invoice', { preHandler: [requireAuth] }, async (req, reply) => {
    const { amount, description } = req.body as { amount: number, description: string };
    const userId = (req as any).userId;
    try {
      const result = await createInvoice(userId, amount, description);
      return reply.send(result);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Error generando factura' });
    }
  });

  app.post('/qvapay/webhook', async (req, reply) => {
    try {
      console.log('🔔 Webhook recibido:', req.body);
      await handleWebhook(req.body);
      return reply.send({ status: 'ok' });
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Error en webhook' });
    }
  });

  // POST /qvapay/debug-invoice — diagnóstico (requiere ADMIN_SECRET)
  app.post('/qvapay/debug-invoice', async (req, reply) => {
    const secret = req.headers['x-admin-secret'];
    if (!process.env.ADMIN_SECRET || secret !== process.env.ADMIN_SECRET) {
      return reply.code(401).send({ error: 'unauthorized' });
    }
    const { amount, description, remote_id } = (req.body as any) || {};
    const appId = process.env.QVAPAY_APP_ID || '';
    const appSecret = process.env.QVAPAY_APP_SECRET || '';
    if (!appId || !appSecret) {
      return reply.send({ ok: false, error: 'QVAPAY_APP_ID/SECRET no configurados' });
    }
    try {
      const resp = await fetch('https://api.qvapay.com/v2/create_invoice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'app-id': appId,
          'app-secret': appSecret,
        },
        body: JSON.stringify({
          amount: amount ?? 1.00,
          description: description ?? 'Debug invoice',
          remote_id: remote_id ?? `DBG-${Date.now()}`,
        }),
      });
      const body = await resp.text();
      let parsed: any;
      try { parsed = JSON.parse(body); } catch { parsed = body; }
      return reply.send({
        ok: resp.ok,
        http_status: resp.status,
        app_id_len: appId.length,
        app_secret_len: appSecret.length,
        response: parsed,
      });
    } catch (e: any) {
      return reply.code(500).send({ ok: false, error: e?.message || 'fetch_failed' });
    }
  });

}
