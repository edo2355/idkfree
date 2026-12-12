import { FastifyInstance } from 'fastify';
import crypto from 'crypto';
import { queryWithFailover as query } from '../db/adapters/index.js';

export async function sponsorsRoutes(app: FastifyInstance) {
  app.post('/sponsors/profile', async (req: any, reply) => {
    const { company_name, logo_url, website, industry, description } = req.body;
    const userId = (req as any).userId;
    try {
      const existing = await query('SELECT id FROM sponsors WHERE user_id = ?', [userId]);
      if (existing.rows.length > 0) {
        await query(
          'UPDATE sponsors SET company_name=?, logo_url=?, website=?, industry=?, description=? WHERE user_id=?',
          [company_name, logo_url || null, website || null, industry || null, description || null, userId]
        );
        return reply.send({ success: true, updated: true });
      }
      const id = crypto.randomUUID();
      await query(
        'INSERT INTO sponsors (id, user_id, company_name, logo_url, website, industry, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, userId, company_name, logo_url || null, website || null, industry || null, description || null]
      );
      return reply.code(201).send({ success: true, id });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.post('/sponsors/packages', async (req: any, reply) => {
    const { event_id, name, description, price, slots_total, benefits, deadline } = req.body;
    const organizerId = (req as any).userId;
    try {
      const id = crypto.randomUUID();
      await query(
        'INSERT INTO sponsorship_packages (id, event_id, organizer_id, name, description, price, slots_total, benefits_json, deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, event_id, organizerId, name, description || null, parseFloat(price), slots_total || 1, JSON.stringify(benefits || []), deadline || null]
      );
      return reply.code(201).send({ success: true, id });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.get('/sponsors/packages/:eventId', async (req: any, reply) => {
    try {
      const res = await query(
        'SELECT * FROM sponsorship_packages WHERE event_id = ? AND active = 1 ORDER BY price ASC',
        [req.params.eventId]
      );
      return reply.send({ packages: res.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.post('/sponsors/apply', async (req: any, reply) => {
    const { package_id, message } = req.body;
    const userId = (req as any).userId;
    try {
      const sponsorRes = await query('SELECT id FROM sponsors WHERE user_id = ?', [userId]);
      if (sponsorRes.rows.length === 0) return reply.code(400).send({ error: 'Primero crea tu perfil de sponsor' });
      const sponsorId = sponsorRes.rows[0].id;
      const pkgRes = await query('SELECT * FROM sponsorship_packages WHERE id = ? AND active = 1', [package_id]);
      if (pkgRes.rows.length === 0) return reply.code(404).send({ error: 'Paquete no encontrado' });
      const pkg = pkgRes.rows[0];
      if (pkg.slots_taken >= pkg.slots_total) return reply.code(400).send({ error: 'Sin cupos' });
      const id = crypto.randomUUID();
      await query(
        'INSERT INTO sponsorship_applications (id, package_id, sponsor_id, message) VALUES (?, ?, ?, ?)',
        [id, package_id, sponsorId, message || null]
      );
      return reply.code(201).send({ success: true, application_id: id, price: pkg.price });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.post('/sponsors/approve/:applicationId', async (req: any, reply) => {
    try {
      const appRes = await query('SELECT * FROM sponsorship_applications WHERE id = ?', [req.params.applicationId]);
      if (appRes.rows.length === 0) return reply.code(404).send({ error: 'No encontrada' });
      const application = appRes.rows[0];
      const pkgRes = await query('SELECT * FROM sponsorship_packages WHERE id = ?', [application.package_id]);
      const pkg = pkgRes.rows[0];
      await query('UPDATE sponsorship_applications SET status=?, reviewed_at=CURRENT_TIMESTAMP WHERE id=?', ['approved', application.id]);
      await query('UPDATE sponsorship_packages SET slots_taken = slots_taken + 1 WHERE id = ?', [pkg.id]);
      const sponsorRes = await query('SELECT logo_url FROM sponsors WHERE id = ?', [application.sponsor_id]);
      await query(
        'INSERT INTO event_sponsors (id, event_id, sponsor_id, package_id, logo_display_url) VALUES (?, ?, ?, ?, ?)',
        [crypto.randomUUID(), pkg.event_id, application.sponsor_id, pkg.id, sponsorRes.rows[0]?.logo_url || null]
      );
      return reply.send({ success: true });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });
}
