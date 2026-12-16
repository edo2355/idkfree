import { FastifyInstance } from 'fastify';
import crypto from 'crypto';
import { queryWithFailover as query } from '../db/adapters/index.js';
import { requireAuth } from '../middleware/auth.js';

const BENEFITS_DEFAULT = [
  'Logo on website', 'Logo on printed materials', 'Social media mention',
  'Booth at venue', 'Speaking slot', 'Attendee list access',
  'VIP dinner invitation', 'Free tickets'
];

export async function sponsorsRoutes(app: FastifyInstance) {
  app.post('/sponsors/profile', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { company_name, company_logo, website, industry, description, country } = req.body;
    const userId = (req as any).userId;
    if (!company_name) return reply.code(400).send({ error: 'company_name requerido' });
    try {
      const existing = await query('SELECT id FROM sponsors WHERE user_id = ?', [userId]);
      if (existing.rows.length > 0) {
        await query(
          'UPDATE sponsors SET company_name=?, company_logo=?, website=?, industry=?, description=?, country=?, updated_at=CURRENT_TIMESTAMP WHERE user_id=?',
          [company_name, company_logo || null, website || null, industry || null, description || null, country || null, userId]
        );
        return reply.send({ success: true, updated: true });
      }
      const id = crypto.randomUUID();
      await query(
        'INSERT INTO sponsors (id, user_id, company_name, company_logo, website, industry, description, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [id, userId, company_name, company_logo || null, website || null, industry || null, description || null, country || null]
      );
      return reply.code(201).send({ success: true, id });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.get('/sponsors/profile', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const userId = (req as any).userId;
    try {
      const res = await query('SELECT * FROM sponsors WHERE user_id = ?', [userId]);
      if (res.rows.length === 0) return reply.code(404).send({ error: 'Sin perfil de sponsor' });
      return reply.send({ sponsor: res.rows[0] });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.post('/sponsors/packages', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { event_id, name, tier, price, description, benefits, max_sponsors, deadline } = req.body;
    const organizerId = (req as any).userId;
    if (!event_id || !name || !price) return reply.code(400).send({ error: 'Faltan datos' });
    try {
      const id = crypto.randomUUID();
      const benefitsJson = JSON.stringify(
        (benefits || []).map((b: any) => typeof b === 'string' ? { name: b, included: true } : b)
      );
      await query(
        'INSERT INTO sponsorship_packages (id, event_id, organizer_id, name, tier, price, description, benefits_json, max_sponsors, deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, event_id, organizerId, name, tier || 1, Number(price), description || null, benefitsJson, max_sponsors ?? 1, deadline || null]
      );
      return reply.code(201).send({ success: true, id });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.get('/sponsors/packages/:eventId', async (req: any, reply) => {
    try {
      const res = await query(
        'SELECT * FROM sponsorship_packages WHERE event_id = ? AND is_active = 1 ORDER BY tier ASC, price DESC',
        [req.params.eventId]
      );
      return reply.send({ packages: res.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.delete('/sponsors/packages/:packageId', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      await query('UPDATE sponsorship_packages SET is_active = 0 WHERE id = ?', [req.params.packageId]);
      return reply.send({ success: true });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.post('/sponsors/inquiries', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { package_id, contact_name, contact_email, contact_phone, message } = req.body;
    const userId = (req as any).userId;
    if (!package_id || !contact_name || !contact_email) {
      return reply.code(400).send({ error: 'Faltan datos de contacto' });
    }
    try {
      const sponsorRes = await query('SELECT id FROM sponsors WHERE user_id = ?', [userId]);
      if (sponsorRes.rows.length === 0) return reply.code(400).send({ error: 'Crea tu perfil de sponsor primero' });
      const sponsorId = sponsorRes.rows[0].id;
      const pkgRes = await query('SELECT * FROM sponsorship_packages WHERE id = ? AND is_active = 1', [package_id]);
      if (pkgRes.rows.length === 0) return reply.code(404).send({ error: 'Paquete no disponible' });
      const pkg = pkgRes.rows[0];
      if (pkg.slots_taken >= pkg.max_sponsors) return reply.code(400).send({ error: 'Sin cupos disponibles' });
      const id = crypto.randomUUID();
      await query(
        'INSERT INTO sponsorship_inquiries (id, package_id, sponsor_id, contact_name, contact_email, contact_phone, message) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, package_id, sponsorId, contact_name, contact_email, contact_phone || null, message || null]
      );
      return reply.code(201).send({ success: true, inquiry_id: id, price: pkg.price, currency: pkg.currency });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.get('/sponsors/inquiries/:eventId', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      const res = await query(
        `SELECT i.*, s.company_name, s.company_logo, p.name as package_name, p.price
         FROM sponsorship_inquiries i
         JOIN sponsors s ON i.sponsor_id = s.id
         JOIN sponsorship_packages p ON i.package_id = p.id
         WHERE p.event_id = ? ORDER BY i.created_at DESC`,
        [req.params.eventId]
      );
      return reply.send({ inquiries: res.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.post('/sponsors/inquiries/:inquiryId/approve', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      const inqRes = await query('SELECT * FROM sponsorship_inquiries WHERE id = ?', [req.params.inquiryId]);
      if (inqRes.rows.length === 0) return reply.code(404).send({ error: 'Inquiry no encontrada' });
      const inq = inqRes.rows[0];
      if (inq.status === 'converted') return reply.code(400).send({ error: 'Ya aprobada' });
      if (inq.status === 'rejected') return reply.code(400).send({ error: 'Estaba rechazada' });
      const pkgRes = await query('SELECT * FROM sponsorship_packages WHERE id = ?', [inq.package_id]);
      const pkg = pkgRes.rows[0];
      await query('UPDATE sponsorship_inquiries SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', ['converted', inq.id]);
      await query('UPDATE sponsorship_packages SET slots_taken = slots_taken + 1 WHERE id = ?', [pkg.id]);
      const editionSponsorId = crypto.randomUUID();
      await query(
        'INSERT INTO edition_sponsors (id, event_id, sponsor_id, package_id, inquiry_id, status, confirmed_at, amount, paid_at) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP)',
        [editionSponsorId, pkg.event_id, inq.sponsor_id, pkg.id, inq.id, 'confirmed', pkg.price]
      );
      return reply.send({ success: true, edition_sponsor_id: editionSponsorId });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.get('/sponsors/edition-sponsors/:eventId', async (req: any, reply) => {
    try {
      const res = await query(
        `SELECT e.*, s.company_name, s.company_logo, p.name as package_name, p.tier
         FROM edition_sponsors e
         JOIN sponsors s ON e.sponsor_id = s.id
         LEFT JOIN sponsorship_packages p ON e.package_id = p.id
         WHERE e.event_id = ? ORDER BY p.tier ASC`,
        [req.params.eventId]
      );
      return reply.send({ sponsors: res.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.post('/sponsors/deliverables', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { edition_sponsor_id, title, description, due_date } = req.body;
    if (!edition_sponsor_id || !title) return reply.code(400).send({ error: 'Faltan datos' });
    try {
      const id = crypto.randomUUID();
      await query(
        'INSERT INTO sponsor_deliverables (id, edition_sponsor_id, title, description, due_date) VALUES (?, ?, ?, ?, ?)',
        [id, edition_sponsor_id, title, description || null, due_date || null]
      );
      return reply.code(201).send({ success: true, id });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.get('/sponsors/deliverables/:editionSponsorId', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      const res = await query(
        'SELECT * FROM sponsor_deliverables WHERE edition_sponsor_id = ? ORDER BY created_at ASC',
        [req.params.editionSponsorId]
      );
      return reply.send({ deliverables: res.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.put('/sponsors/deliverables/:id/submit', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { proof_url } = req.body;
    try {
      await query(
        'UPDATE sponsor_deliverables SET proof_url=?, status=?, submitted_at=CURRENT_TIMESTAMP WHERE id=?',
        [proof_url || null, 'submitted', req.params.id]
      );
      return reply.send({ success: true });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.put('/sponsors/deliverables/:id/review', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { status, feedback } = req.body;
    if (!['approved', 'rejected'].includes(status)) return reply.code(400).send({ error: 'status invalido' });
    try {
      await query(
        "UPDATE sponsor_deliverables SET status=?, feedback=?, approved_at=CASE WHEN ?='approved' THEN CURRENT_TIMESTAMP ELSE approved_at END WHERE id=?",
        [status, feedback || null, status, req.params.id]
      );
      return reply.send({ success: true });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.post('/sponsors/matches', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { event_id, sponsor_id, score, factors } = req.body;
    if (!event_id || !sponsor_id) return reply.code(400).send({ error: 'Faltan datos' });
    try {
      const id = crypto.randomUUID();
      await query(
        'INSERT INTO sponsor_matches (id, event_id, sponsor_id, score, factors_json) VALUES (?, ?, ?, ?, ?)',
        [id, event_id, sponsor_id, score || 0, JSON.stringify(factors || {})]
      );
      return reply.code(201).send({ success: true, id });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.get('/sponsors/matches/:sponsorId', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      const res = await query(
        'SELECT * FROM sponsor_matches WHERE sponsor_id = ? ORDER BY score DESC LIMIT 20',
        [req.params.sponsorId]
      );
      return reply.send({ matches: res.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.post('/sponsors/messages', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { conversation_id, content } = req.body;
    const senderId = (req as any).userId;
    if (!conversation_id || !content) return reply.code(400).send({ error: 'Faltan datos' });
    try {
      const id = crypto.randomUUID();
      await query(
        'INSERT INTO sponsor_messages (id, conversation_id, sender_id, content) VALUES (?, ?, ?, ?)',
        [id, conversation_id, senderId, content]
      );
      await query(
        'UPDATE sponsor_conversations SET last_message=?, updated_at=CURRENT_TIMESTAMP WHERE id=?',
        [content.substring(0, 200), conversation_id]
      );
      return reply.code(201).send({ success: true, id });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.get('/sponsors/messages/:conversationId', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      const res = await query(
        'SELECT * FROM sponsor_messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT 100',
        [req.params.conversationId]
      );
      return reply.send({ messages: res.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  app.get('/sponsors/benefits-default', async (req: any, reply) => {
    return reply.send({ benefits: BENEFITS_DEFAULT });
  });
}
