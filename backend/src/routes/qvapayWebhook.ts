import { FastifyInstance } from 'fastify';
import { handleWebhook } from '../services/qvapayService.js';

export async function qvapayWebhookRoutes(app: FastifyInstance) {
  app.post('/payments/qvapay/webhook', async (req, reply) => {
    const payload = req.body as any;
    app.log.info(`🔔 QvaPay webhook: ${JSON.stringify(payload)}`);
    try {
      await handleWebhook(payload);
      return reply.code(200).send({ received: true });
    } catch (err: any) {
      app.log.error(err);
      return reply.code(500).send({ error: err?.message || 'webhook_error' });
    }
  });
}
