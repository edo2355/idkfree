import { FastifyInstance } from 'fastify';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { randomUUID } from 'crypto';

export async function publicEventsRoutes(app: FastifyInstance) {
  // GET /events/public — listado sin auth
  app.get('/events/public', async (_req, reply) => {
    try {
      const res = await query(
        `SELECT e.id, e.name, e.event_date, e.promo_image_url, e.category, e.status,
                e.venue_id, v.name as venue_name, v.city as venue_city, v.country as venue_country,
                (SELECT MIN(price) FROM event_ticket_types tt WHERE tt.event_id = e.id AND tt.is_active = 1) as min_price,
                (SELECT MAX(price) FROM event_ticket_types tt WHERE tt.event_id = e.id AND tt.is_active = 1) as max_price,
                (SELECT SUM(capacity - sold) FROM event_ticket_types tt WHERE tt.event_id = e.id AND tt.is_active = 1) as total_available
         FROM events e
         LEFT JOIN venues v ON e.venue_id = v.id
         WHERE e.status IS NULL OR e.status != 'draft'
         ORDER BY e.event_date DESC LIMIT 50`
      );
      return reply.send({ events: res.rows });
    } catch (e: any) { return reply.code(500).send({ error: e.message }); }
  });

  // GET /events/:id — detalle + tipos
  app.get('/events/:id', async (req: any, reply) => {
    try {
      const ev = await query(
        `SELECT e.*, v.name as venue_name, v.city as venue_city, v.country as venue_country,
                v.shape as venue_shape, v.seated_capacity, v.standing_capacity
         FROM events e LEFT JOIN venues v ON e.venue_id = v.id WHERE e.id = ?`,
        [req.params.id]
      );
      if (ev.rows.length === 0) return reply.code(404).send({ error: 'Evento no encontrado' });

      const tt = await query(
        `SELECT id, name, description, price, currency, capacity, sold, max_per_order,
                (capacity - sold) as available
         FROM event_ticket_types WHERE event_id = ? AND is_active = 1 ORDER BY price ASC`,
        [req.params.id]
      );

      return reply.send({ event: ev.rows[0], ticket_types: tt.rows });
    } catch (e: any) { return reply.code(500).send({ error: e.message }); }
  });

  // POST /events/:id/ticket-types — organizador
  app.post('/events/:id/ticket-types', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { name, description, price, currency, capacity, max_per_order } = req.body as any;
    if (!name || capacity === undefined || price === undefined) {
      return reply.code(400).send({ error: 'name, price, capacity requeridos' });
    }
    try {
      const ev = await query('SELECT organizer_id FROM events WHERE id = ?', [req.params.id]);
      if (ev.rows.length === 0) return reply.code(404).send({ error: 'Evento no encontrado' });
      if ((ev.rows[0] as any).organizer_id !== req.userId) return reply.code(403).send({ error: 'No autorizado' });

      const id = randomUUID();
      await query(
        `INSERT INTO event_ticket_types (id, event_id, name, description, price, currency, capacity, max_per_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, req.params.id, name, description || null, Number(price), currency || 'USD', Number(capacity), max_per_order || 10]
      );
      return reply.code(201).send({ success: true, id });
    } catch (e: any) { return reply.code(500).send({ error: e.message }); }
  });

  // POST /events/:id/purchase — comprar
  app.post('/events/:id/purchase', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { ticket_type_id, quantity } = req.body as any;
    if (!ticket_type_id || !quantity || quantity < 1) {
      return reply.code(400).send({ error: 'ticket_type_id y quantity requeridos' });
    }
    try {
      const ttRes = await query(
        'SELECT * FROM event_ticket_types WHERE id = ? AND event_id = ? AND is_active = 1',
        [ticket_type_id, req.params.id]
      );
      if (ttRes.rows.length === 0) return reply.code(404).send({ error: 'Tipo no disponible' });
      const tt: any = ttRes.rows[0];
      const avail = tt.capacity - tt.sold;
      if (quantity > avail) return reply.code(400).send({ error: `Solo ${avail} disponibles` });
      if (quantity > (tt.max_per_order || 10)) return reply.code(400).send({ error: `Máximo ${tt.max_per_order}` });

      const ev = await query(
        `SELECT e.id, e.organizer_id, e.venue_id, v.name as venue_name
         FROM events e LEFT JOIN venues v ON e.venue_id = v.id WHERE e.id = ?`,
        [req.params.id]
      );
      const e: any = ev.rows[0];
      const total = Number(tt.price) * Number(quantity);
      const orderId = randomUUID();

      await query(
        `INSERT INTO orders (id, buyer_id, seller_id, item_id, amount, status)
         VALUES (?, ?, ?, ?, ?, 'pending')`,
        [orderId, req.userId, e.organizer_id || 'unknown', ticket_type_id, total]
      );

      const ticketIds: string[] = [];
      for (let i = 0; i < quantity; i++) {
        const tid = randomUUID();
        const qr = `TKT-${tid}`;
        await query(
          `INSERT INTO event_tickets
            (id, event_id, buyer_id, venue_id, venue_name, section_name, row_name, seat_label, seat_type, price, currency, qr_payload)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [tid, e.id, req.userId, e.venue_id || '', e.venue_name || '', tt.name, 'GA', `GA-${i+1}`, 'general',
           Number(tt.price), tt.currency || 'USD', qr]
        );
        ticketIds.push(tid);
      }

      await query('UPDATE event_ticket_types SET sold = sold + ? WHERE id = ?', [quantity, ticket_type_id]);

      return reply.code(201).send({
        success: true, order_id: orderId, total, currency: tt.currency || 'USD',
        ticket_ids: ticketIds, payment_status: 'pending',
        note: 'Integración de pago pendiente (QvaPay). Por ahora order = pending.'
      });
    } catch (e: any) { return reply.code(500).send({ error: e.message }); }
  });

  // GET /tickets/mine — mis tickets
  app.get('/tickets/mine', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      const res = await query(
        `SELECT t.id, t.event_id, t.venue_name, t.section_name, t.row_name, t.seat_label, t.seat_type,
                t.price, t.currency, t.qr_payload, t.scanned_at, t.created_at,
                e.name as event_name, e.event_date as event_date, e.promo_image_url as event_image
         FROM event_tickets t
         LEFT JOIN events e ON t.event_id = e.id
         WHERE t.buyer_id = ? ORDER BY t.created_at DESC LIMIT 100`,
        [req.userId]
      );
      return reply.send({ tickets: res.rows });
    } catch (e: any) { return reply.code(500).send({ error: e.message }); }
  });

  // GET /api/orders/:id/status (auto-added)
  app.get('/orders/:id/status', { preHandler: [requireAuth] }, async (req: any, reply: any) => {
    const { id } = req.params as { id: string };
    const userId = req.userId;
    const _r = await query("SELECT id, buyer_id, status, amount, currency FROM orders WHERE id = ?", [id]); const row: any = _r.rows[0];
    if (!row) return reply.code(404).send({ error: 'order_not_found' });
    if (row.buyer_id !== userId) return reply.code(403).send({ error: 'forbidden' });
    return reply.send({
      id: row.id,
      status: row.status || 'pending',
      amount: row.amount,
      currency: row.currency,
    });
  });



  // POST /api/admin/run-migrations — aplica migraciones pendientes
  // Requiere header x-admin-secret === process.env.ADMIN_SECRET
  app.post('/admin/run-migrations', async (req: any, reply: any) => {
    const secret = req.headers['x-admin-secret'];
    if (!process.env.ADMIN_SECRET || secret !== process.env.ADMIN_SECRET) {
      return reply.code(401).send({ error: 'unauthorized' });
    }
    try {
      const { execFile } = await import('node:child_process');
      const { promisify } = await import('node:util');
      const run = promisify(execFile);
      const { stdout, stderr } = await run('npx', ['tsx', 'src/db/migrate.ts'], {
        cwd: process.cwd(),
        timeout: 60000,
      });
      return reply.send({ ok: true, stdout, stderr });
    } catch (e: any) {
      return reply.code(500).send({
        error: e?.message || 'migrate failed',
        stdout: e?.stdout,
        stderr: e?.stderr,
      });
    }
  });

  // GET /admin/env-check — diagnóstico (no expone valores)
  app.get('/admin/env-check', async (req: any, reply: any) => {
    const received = req.headers['x-admin-secret'];
    const configured = typeof process.env.ADMIN_SECRET === 'string' && process.env.ADMIN_SECRET.length > 0;
    return reply.send({
      secretConfigured: configured,
      secretLength: configured ? process.env.ADMIN_SECRET!.length : 0,
      receivedLength: typeof received === 'string' ? received.length : 0,
      matches: configured && received === process.env.ADMIN_SECRET,
    });
  });

}
