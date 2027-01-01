import { FastifyInstance } from 'fastify';
import { query } from '../db/pool.js';
import { redis } from '../services/upstash.js';
import {  signQr , buildQrDisplay , futureTotps } from '../services/qr.js';;
import { audit } from '../services/audit.js';
import { reserveHold, releaseHold, getActiveHolds } from '../services/holds.js';
import { createInvoice } from '../services/qvapayService.js';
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
      // Idempotency check (header: Idempotency-Key)
      const _idemKey = String(req.headers['idempotency-key'] || '').trim();
      if (_idemKey.length >= 8) {
        const _cached = await redis.get(`idem:${_idemKey}`);
        if (_cached) {
          try {
            const _parsed = JSON.parse(_cached);
            return reply.code(201).send({ ..._parsed, _idempotent_replay: true });
          } catch {}
        }
      }
      const ttRes = await query(
        'SELECT * FROM event_ticket_types WHERE id = ? AND event_id = ? AND is_active = 1',
        [ticket_type_id, req.params.id]
      );
      if (ttRes.rows.length === 0) return reply.code(404).send({ error: 'Tipo no disponible' });
      const tt: any = ttRes.rows[0];
      const _held = await getActiveHolds(ticket_type_id);
      const avail = Math.max(0, tt.capacity - tt.sold - _held);
      if (quantity > avail) return reply.code(400).send({ error: `Solo ${avail} disponibles`, active_holds: _held });
      if (quantity > (tt.max_per_order || 10)) return reply.code(400).send({ error: `Máximo ${tt.max_per_order}` });

      const ev = await query(
        `SELECT e.id, e.name, e.organizer_id, e.venue_id, v.name as venue_name
         FROM events e LEFT JOIN venues v ON e.venue_id = v.id WHERE e.id = ?`,
        [req.params.id]
      );
      const e: any = ev.rows[0];
      const total = Number(tt.price) * Number(quantity);
      const orderId = randomUUID();

      const _capacityRemaining = Math.max(0, tt.capacity - tt.sold);
      const _hold = await reserveHold(ticket_type_id, orderId, Number(quantity), _capacityRemaining);
      if (!_hold.ok) {
        return reply.code(409).send({
          error: 'no_availability',
          message: `No hay suficientes cupos (${_hold.activeQty} en proceso de pago). Intenta de nuevo.`,
          active_holds: _hold.activeQty,
          capacity_remaining: _hold.capacityRemaining,
        });
      }

      await query(
        `INSERT INTO orders (id, buyer_id, seller_id, item_id, amount, quantity, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
        [orderId, req.userId, e.organizer_id || 'unknown', ticket_type_id, total, Number(quantity)]
      );

      const ticketIds: string[] = [];
      for (let i = 0; i < quantity; i++) {
        const tid = randomUUID();
        const qr = `TKT-${tid}`;
        const qrSig = signQr(qr);
        await query(
          `INSERT INTO event_tickets
            (id, event_id, buyer_id, venue_id, venue_name, section_name, row_name, seat_label, seat_type, price, currency, qr_payload, qr_sig, order_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [tid, e.id, req.userId, e.venue_id || '', e.venue_name || '', tt.name, 'GA', `GA-${i+1}`, 'general',
           Number(tt.price), tt.currency || 'USD', qr, qrSig, orderId]
        );
        ticketIds.push(tid);
      }

      // Crear invoice QvaPay (remote_id = orderId para webhook directo)
      let payment_url: string | undefined;
      let remote_id: string | undefined;
      try {
        const desc = `Ticket · ${e.name || 'Evento'} · ${quantity}x ${tt.name}`;
        const inv: any = await createInvoice(req.userId, total, desc, orderId);
        payment_url = inv?.url;
        remote_id = inv?.remoteId || orderId;
        await query(
          `UPDATE orders SET payment_ref = ?, payment_provider = 'qvapay' WHERE id = ?`,
          [remote_id, orderId]
        );
      } catch (err: any) {
        console.error('[purchase] QvaPay createInvoice falló:', err?.message || err);
      }

      // Rollback si QvaPay no pudo crear invoice (KYC, red, etc.)
      if (!payment_url) {
        try {
          await query('DELETE FROM event_tickets WHERE order_id = ?', [orderId]);
          await query("UPDATE orders SET status = 'failed' WHERE id = ?", [orderId]);
          await releaseHold(ticket_type_id, orderId, Number(quantity));
          await audit('purchase_failed', {
            userId: req.userId,
            entityType: 'order',
            entityId: orderId,
            metadata: { reason: 'no_payment_url', event_id: req.params.id, ticket_type_id, quantity },
            req,
          });
        } catch (e) {
          console.error('[purchase] rollback failed:', e);
        }
        return reply.code(502).send({
          success: false,
          error: 'payment_provider_unavailable',
          message: 'No se pudo iniciar el pago en QvaPay. Tu orden no fue cobrada. Intenta de nuevo en unos minutos.',
        });
      }

      const _responseBody = {
        success: true,
        order_id: orderId,
        total,
        currency: tt.currency || 'USD',
        ticket_ids: ticketIds,
        payment_status: 'pending',
        payment_url,
        payment_provider: payment_url ? 'qvapay' : undefined,
        note: payment_url
          ? 'Redirigí al comprador a payment_url para pagar en QvaPay'
          : 'No se pudo crear invoice QvaPay; reintentar o contactar soporte'
      };
      if (_idemKey.length >= 8 && payment_url) {
        try { await redis.set(`idem:${_idemKey}`, JSON.stringify(_responseBody), 900); } catch {}
      }
      try {
        await audit('purchase', {
          userId: req.userId,
          entityType: 'order',
          entityId: orderId,
          metadata: { event_id: req.params.id, ticket_type_id, quantity, total, has_payment_url: !!payment_url },
          req,
        });
      } catch {}
      return reply.code(201).send(_responseBody);
    } catch (e: any) { return reply.code(500).send({ error: e.message }); }
  });

  // GET /tickets/mine — mis tickets
  app.get('/tickets/mine', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      const res = await query(
        `SELECT t.id, t.event_id, t.venue_name, t.section_name, t.row_name, t.seat_label, t.seat_type,
                t.price, t.currency, t.qr_payload, t.qr_sig, t.scanned_at, t.created_at,
                e.name as event_name, e.event_date as event_date, e.promo_image_url as event_image
         FROM event_tickets t
         LEFT JOIN events e ON t.event_id = e.id
         WHERE t.buyer_id = ? AND t.paid_at IS NOT NULL ORDER BY t.created_at DESC LIMIT 100`,
        [req.userId]
      );
      const _now = Date.now();
      const _prefetch = Number((req.query as any)?.prefetch || 0);
      const tickets = (res.rows as any[]).map((t) => {
        const base: any = { ...t, qr_display: t.qr_payload ? buildQrDisplay(t.qr_payload, _now) : null };
        if (_prefetch > 0 && t.qr_payload) {
          base.qr_future = futureTotps(t.qr_payload, Math.min(120, _prefetch), _now);
        }
        return base;
      });
      return reply.send({ tickets, generated_at: new Date(_now).toISOString() });
    } catch (e: any) { return reply.code(500).send({ error: e.message }); }
  });

  // GET /api/orders/:id/status (auto-added)
  app.get('/orders/:id/status', { preHandler: [requireAuth] }, async (req: any, reply: any) => {
    const { id } = req.params as { id: string };
    const userId = req.userId;
    const _r = await query("SELECT id, buyer_id, status, amount, currency FROM orders WHERE id = ?", [id]); const row: any = _r.rows[0];
    if (!row) return reply.code(404).send({ error: 'order_not_found' });
    if (row.buyer_id !== userId) return reply.code(403).send({ error: 'forbidden', message: 'No podés transferir este ticket' });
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



  // GET /events/:id/prediction — heurística de asistencia esperada
  app.get('/events/:id/prediction', async (req: any, reply: any) => {
    const { id } = req.params as { id: string };
    try {
      const evRes = await query('SELECT id, venue_id, name, event_date, status, category FROM events WHERE id = ?', [id]);
      const ev = evRes.rows[0] as any;
      if (!ev) return reply.code(404).send({ error: 'event_not_found' });

      const ttRes = await query('SELECT capacity, sold, price FROM event_ticket_types WHERE event_id = ? AND is_active = 1', [id]);
      const ticketTypes = ttRes.rows as any[];
      const totalCapacity = ticketTypes.reduce((s, t) => s + (Number(t.capacity) || 0), 0);
      const totalSold = ticketTypes.reduce((s, t) => s + (Number(t.sold) || 0), 0);

      let venueCap = 0;
      if (ev.venue_id) {
        const vRes = await query('SELECT seated_capacity, standing_capacity, city, country FROM venues WHERE id = ?', [ev.venue_id]);
        const v = vRes.rows[0] as any;
        if (v) venueCap = (Number(v.seated_capacity) || 0) + (Number(v.standing_capacity) || 0);
      }
      const effectiveCapacity = totalCapacity > 0 ? totalCapacity : venueCap;

      const category = (ev.category || 'other').toLowerCase();
      const defaults: Record<string, number> = {
        concert: 0.65, festival: 0.75, sports: 0.70, theater: 0.55, conference: 0.50, other: 0.55,
      };
      let baseRatio = defaults[category] ?? 0.55;

      let histRatio: number | null = null;
      try {
        const histRes = await query(
          `SELECT AVG(CAST(sold AS FLOAT) / NULLIF(capacity, 0)) AS ratio
           FROM (
             SELECT e.id, SUM(COALESCE(tt.sold,0)) AS sold, SUM(COALESCE(tt.capacity,0)) AS capacity
             FROM events e JOIN event_ticket_types tt ON tt.event_id = e.id
             WHERE LOWER(e.category) = ? AND e.status = 'published' AND e.event_date < datetime('now')
             GROUP BY e.id
           )`,
          [category]
        );
        const r = (histRes.rows[0] as any)?.ratio;
        if (r != null && !isNaN(Number(r))) {
          histRatio = Number(r);
          baseRatio = histRatio;
        }
      } catch {}

      let confidence: 'low' | 'medium' | 'high' = 'low';
      if (histRatio != null) confidence = 'high';
      else if (effectiveCapacity > 0) confidence = 'medium';

      let dowFactor = 1;
      if (ev.event_date) {
        const d = new Date(ev.event_date);
        if (!isNaN(d.getTime())) {
          const dow = d.getDay();
          if (dow === 5 || dow === 6) dowFactor = 1.1;
          else if (dow === 0 || dow === 1) dowFactor = 0.95;
        }
      }

      let daysFactor = 1;
      if (ev.event_date) {
        const days = Math.max(0, (new Date(ev.event_date).getTime() - Date.now()) / 86400000);
        if (days < 3) daysFactor = 0.85;
        else if (days < 14) daysFactor = 0.95;
        else if (days > 60) daysFactor = 1.05;
      }

      let priceFactor = 1;
      if (ticketTypes.length) {
        const avgPrice = ticketTypes.reduce((s, t) => s + (Number(t.price) || 0), 0) / ticketTypes.length;
        if (avgPrice > 100) priceFactor = 0.9;
        else if (avgPrice < 10) priceFactor = 1.05;
      }

      const predictedRatio = Math.min(1, Math.max(0, baseRatio * dowFactor * daysFactor * priceFactor));
      const predictedAttendance = Math.round(effectiveCapacity * predictedRatio);
      const soldPercent = effectiveCapacity > 0 ? Math.round((totalSold / effectiveCapacity) * 100) : 0;

      return reply.send({
        event_id: id,
        event_name: ev.name,
        effective_capacity: effectiveCapacity,
        sold_so_far: totalSold,
        sold_percent: soldPercent,
        predicted_attendance: predictedAttendance,
        predicted_ratio: Number(predictedRatio.toFixed(3)),
        confidence,
        factors: {
          base_ratio: Number(baseRatio.toFixed(3)),
          historical_ratio: histRatio,
          day_of_week_factor: dowFactor,
          days_until_factor: daysFactor,
          price_factor: priceFactor,
        },
        note: 'Heurística basada en capacidad, categoría, histórico y fecha. No sustituye campaña de marketing.',
      });
    } catch (e: any) {
      return reply.code(500).send({ error: e?.message || 'prediction_failed' });
    }
  });

  // GET /system/verify — diagnóstico técnico (requiere x-admin-secret)
  app.get('/system/verify', async (req: any, reply: any) => {
    const secret = req.headers['x-admin-secret'];
    if (!process.env.ADMIN_SECRET || secret !== process.env.ADMIN_SECRET) {
      return reply.code(401).send({ error: 'unauthorized' });
    }
    const checks: Array<{ name: string; ok: boolean; detail?: string }> = [];
    const envKeys = [
      'TURSO_DATABASE_URL','TURSO_AUTH_TOKEN','JWT_SECRET','QVAPAY_APP_ID','QVAPAY_APP_SECRET',
      'GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','GITHUB_CLIENT_ID','GITHUB_CLIENT_SECRET',
      'CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET',
      'MAILJET_API_KEY','MAILJET_SECRET_KEY','SENTRY_DSN','UPSTASH_REDIS_REST_URL','UPSTASH_REDIS_REST_TOKEN',
      'TURNSTILE_SECRET_KEY','ADMIN_SECRET'
    ];
    for (const k of envKeys) {
      checks.push({ name: `env:${k}`, ok: Boolean(process.env[k]), detail: process.env[k] ? 'set' : 'missing' });
    }
    try {
      const dbRes = await query('SELECT 1 as ok');
      checks.push({ name: 'db:connect', ok: dbRes.rows.length > 0 });
    } catch (e: any) {
      checks.push({ name: 'db:connect', ok: false, detail: e?.message });
    }
    try {
      const migRes = await query('SELECT COUNT(*) as c FROM migrations');
      const count = Number((migRes.rows[0] as any)?.c || 0);
      checks.push({ name: 'db:migrations_count', ok: count > 0, detail: String(count) });
      const lastRes = await query('SELECT name FROM migrations ORDER BY name DESC LIMIT 1');
      checks.push({ name: 'db:last_migration', ok: true, detail: (lastRes.rows[0] as any)?.name || 'none' });
    } catch (e: any) {
      checks.push({ name: 'db:migrations', ok: false, detail: e?.message });
    }
    for (const t of ['events','event_tickets','event_ticket_types','orders','venues','users']) {
      try {
        const r = await query('SELECT name FROM sqlite_master WHERE type=? AND name=?', ['table', t]);
        checks.push({ name: `table:${t}`, ok: r.rows.length > 0 });
      } catch (e: any) {
        checks.push({ name: `table:${t}`, ok: false, detail: e?.message });
      }
    }
    const allOk = checks.every(c => c.ok);
    return reply.send({ ok: allOk, checks, timestamp: new Date().toISOString() });
  });



  // GET /events/:id/availability — disponibilidad real (incluye holds Redis)
  app.get('/events/:id/availability', async (req: any, reply: any) => {
    try {
      const ttRes = await query(
        'SELECT id, name, price, currency, capacity, sold, max_per_order FROM event_ticket_types WHERE event_id = ? AND is_active = 1 ORDER BY price ASC',
        [req.params.id]
      );
      const items: any[] = [];
      for (const tt of ttRes.rows as any[]) {
        const held = await getActiveHolds(tt.id);
        const available = Math.max(0, Number(tt.capacity || 0) - Number(tt.sold || 0) - held);
        items.push({
          ticket_type_id: tt.id,
          name: tt.name,
          price: tt.price,
          currency: tt.currency,
          capacity: tt.capacity,
          sold: tt.sold,
          held,
          available,
          max_per_order: tt.max_per_order,
        });
      }
      return reply.send({
        event_id: req.params.id,
        availability: items,
        generated_at: new Date().toISOString(),
      });
    } catch (e: any) {
      return reply.code(500).send({ error: e?.message || 'availability_failed' });
    }
  });



  // GET /tickets/qr-bulk
  app.get('/tickets/qr-bulk', { preHandler: [requireAuth] }, async (req: any, reply: any) => {
    try {
      const res = await query(
        `SELECT id, qr_payload, scanned_at FROM event_tickets
         WHERE buyer_id = ? AND paid_at IS NOT NULL AND scanned_at IS NULL LIMIT 200`,
        [req.userId]
      );
      const now = Date.now();
      const tickets = (res.rows as any[]).map((t) => ({
        id: t.id,
        qr_display: t.qr_payload ? buildQrDisplay(t.qr_payload, now) : null,
        scanned_at: t.scanned_at,
      }));
      return reply.send({ tickets, generated_at: new Date(now).toISOString() });
    } catch (e: any) { return reply.code(500).send({ error: e?.message || 'qr_bulk_failed' }); }
  });



  // POST /admin/mark-order-paid — solo para tests (KYC bloqueado)
  app.post('/admin/mark-order-paid', async (req: any, reply: any) => {
    const secret = req.headers['x-admin-secret'];
    if (!process.env.ADMIN_SECRET || secret !== process.env.ADMIN_SECRET) {
      return reply.code(401).send({ error: 'unauthorized' });
    }
    const { order_id } = req.body as any;
    if (!order_id) return reply.code(400).send({ error: 'order_id requerido' });
    try {
      await query("UPDATE orders SET status = 'paid', paid_at = datetime('now') WHERE id = ?", [order_id]);
      await query("UPDATE event_tickets SET paid_at = datetime('now') WHERE order_id = ?", [order_id]);
      const oRes = await query("SELECT item_id, quantity FROM orders WHERE id = ?", [order_id]);
      const o: any = oRes.rows[0];
      if (o && o.item_id && o.quantity) {
        await query("UPDATE event_ticket_types SET sold = sold + ? WHERE id = ?", [o.quantity, o.item_id]);
      }
      return reply.send({ ok: true, order_id });
    } catch (e: any) {
      return reply.code(500).send({ error: e?.message || 'mark_paid_failed' });
    }
  });



  // POST /admin/create-paid-ticket — test helper (bypass QvaPay)
  app.post('/admin/create-paid-ticket', async (req: any, reply: any) => {
    const secret = req.headers['x-admin-secret'];
    if (!process.env.ADMIN_SECRET || secret !== process.env.ADMIN_SECRET) return reply.code(401).send({ error: 'unauthorized' });
    const { event_id, ticket_type_id, buyer_id, quantity = 1 } = req.body as any;
    if (!event_id || !ticket_type_id || !buyer_id) return reply.code(400).send({ error: 'event_id, ticket_type_id, buyer_id' });
    try {
      const ttRes = await query('SELECT * FROM event_ticket_types WHERE id = ? AND event_id = ?', [ticket_type_id, event_id]);
      if (!ttRes.rows.length) return reply.code(404).send({ error: 'tt_not_found' });
      const tt: any = ttRes.rows[0];
      const evRes = await query('SELECT e.id, e.name, e.organizer_id, e.venue_id, v.name as venue_name FROM events e LEFT JOIN venues v ON e.venue_id = v.id WHERE e.id = ?', [event_id]);
      const ev: any = evRes.rows[0];
      const orderId = randomUUID();
      const total = Number(tt.price) * Number(quantity);
      await query(
        `INSERT INTO orders (id, buyer_id, seller_id, item_id, amount, quantity, status, paid_at, payment_provider, payment_ref)
         VALUES (?, ?, ?, ?, ?, ?, 'paid', datetime('now'), 'manual_test', 'admin')`,
        [orderId, buyer_id, ev.organizer_id || 'unknown', ticket_type_id, total, Number(quantity)]
      );
      const ticketIds: string[] = [];
      for (let i = 0; i < quantity; i++) {
        const tid = randomUUID();
        const qr = `TKT-${tid}`;
        const qrSig = signQr(qr);
        await query(
          `INSERT INTO event_tickets (id, event_id, buyer_id, venue_id, venue_name, section_name, row_name, seat_label, seat_type, price, currency, qr_payload, qr_sig, order_id, paid_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
          [tid, ev.id, buyer_id, ev.venue_id || '', ev.venue_name || '', tt.name, 'GA', `GA-${i+1}`, 'general', Number(tt.price), tt.currency || 'USD', qr, qrSig, orderId]
        );
        ticketIds.push(tid);
      }
      await query('UPDATE event_ticket_types SET sold = sold + ? WHERE id = ?', [quantity, ticket_type_id]);
      return reply.send({ ok: true, order_id: orderId, ticket_ids: ticketIds, total });
    } catch (e: any) { return reply.code(500).send({ error: e?.message || 'create_paid_failed' }); }
  });



  app.post('/tickets/:id/transfer', { preHandler: [requireAuth] }, async (req: any, reply: any) => {
    const { id } = req.params as { id: string };
    const { recipient_email } = req.body as { recipient_email?: string };
    if (!recipient_email) return reply.code(400).send({ error: 'recipient_email_required', message: 'Ingresá el email del receptor' });
    try {
      const tRes = await query(
        `SELECT id, event_id, buyer_id, paid_at, scanned_at FROM event_tickets WHERE id = ?`, [id]);
      if (!tRes.rows.length) return reply.code(404).send({ error: 'ticket_not_found', message: 'Ticket no encontrado' });
      const t: any = tRes.rows[0];
      if (t.buyer_id !== req.userId) return reply.code(403).send({ error: 'forbidden' });
      if (!t.paid_at) return reply.code(400).send({ error: 'ticket_not_paid', message: 'El ticket no fue pagado todavía' });
      if (t.scanned_at) return reply.code(400).send({ error: 'ticket_already_scanned', message: 'Este ticket ya fue escaneado, no se puede transferir' });
      const rRes = await query(
        `SELECT u.id, COALESCE(u.email, uc.email) AS email, u.alias
         FROM users u
         LEFT JOIN user_credentials uc ON uc.user_id = u.id
         WHERE (LOWER(u.email) = LOWER(?) OR LOWER(uc.email) = LOWER(?))
           AND u.deleted_at IS NULL
         LIMIT 1`,
        [recipient_email, recipient_email]
      );
      if (!rRes.rows.length) return reply.code(404).send({ error: 'recipient_not_found', message: 'El receptor no tiene cuenta. Pedile que se registre primero.' });
      const r: any = rRes.rows[0];
      if (r.id === req.userId) return reply.code(400).send({ error: 'self_transfer', message: 'No podés transferirte un ticket a vos mismo' });

      const newQr = `TKT-${randomUUID()}`;
      const newSig = signQr(newQr);
      await query(`UPDATE event_tickets SET buyer_id=?, qr_payload=?, qr_sig=?, order_id=NULL WHERE id=?`,
        [r.id, newQr, newSig, id]);

      const evRes = await query('SELECT name FROM events WHERE id=?', [t.event_id]);
      const evName = (evRes.rows[0] as any)?.name || 'Evento';
      await audit('ticket_transfer', { userId: req.userId, entityType: 'event_ticket', entityId: id,
        metadata: { to_user: r.id, to_email: r.email, event_name: evName }, req });

      try {
        const mk = process.env.MAILJET_API_KEY, ms = process.env.MAILJET_SECRET_KEY;
        if (mk && ms && r.email) {
          await fetch('https://api.mailjet.com/v3.1/send', { method: 'POST',
            headers: { 'Authorization': 'Basic ' + Buffer.from(`${mk}:${ms}`).toString('base64'), 'Content-Type': 'application/json' },
            body: JSON.stringify({ Messages: [{ From: { Email: 'noreply@idkfreegetid.dpdns.org', Name: 'IDKMEDIA.OS' },
              To: [{ Email: r.email }], Subject: `Recibiste un ticket: ${evName}`,
              TextPart: `Te transfirieron un ticket para ${evName}.\nVer QR: https://idkfree-1.onrender.com/wallet` }] }) });
        }
      } catch {}

      return reply.send({ ok: true, ticket_id: id, to: { email: r.email, alias: r.alias }, message: `Ticket transferido a ${r.alias || r.email}` });
    } catch (e: any) { return reply.code(500).send({ error: e?.message || 'transfer_failed' }); }
  });


  // POST /upload/image — sube base64 a Cloudinary (para fondo del editor)
  app.post('/upload/image', { preHandler: [requireAuth] }, async (req: any, reply: any) => {
    const { data_url, folder } = req.body as { data_url?: string; folder?: string };
    if (!data_url || !data_url.startsWith('data:')) return reply.code(400).send({ error: 'data_url requerido (data:image/...)' });
    const cn = process.env.CLOUDINARY_CLOUD_NAME, ak = process.env.CLOUDINARY_API_KEY, sk = process.env.CLOUDINARY_API_SECRET;
    if (!cn || !ak || !sk) return reply.code(500).send({ error: 'cloudinary_not_configured' });
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const f = folder || 'idkfree/editor';
      const toSign = `folder=${f}&timestamp=${timestamp}${sk}`;
      const { createHash } = await import('crypto');
      const signature = createHash('sha1').update(toSign).digest('hex');
      const form = new FormData();
      form.append('file', data_url);
      form.append('api_key', ak);
      form.append('timestamp', String(timestamp));
      form.append('folder', f);
      form.append('signature', signature);
      const up = await fetch(`https://api.cloudinary.com/v1_1/${cn}/image/upload`, { method: 'POST', body: form as any });
      const d: any = await up.json();
      if (!up.ok) return reply.code(500).send({ error: d?.error?.message || 'cloudinary_failed' });
      return reply.send({ url: d.secure_url, width: d.width, height: d.height, public_id: d.public_id });
    } catch (e: any) { return reply.code(500).send({ error: e?.message || 'upload_failed' }); }
  });


  // GET /events/:id/locked-seats — seats vendidos (para bloquear edición en el editor)
  app.get('/events/:id/locked-seats', { preHandler: [requireAuth] }, async (req: any, reply: any) => {
    try {
      const evRes = await query('SELECT organizer_id FROM events WHERE id = ?', [req.params.id]);
      const ev: any = evRes.rows[0];
      if (!ev) return reply.code(404).send({ error: 'event_not_found' });
      if (ev.organizer_id !== req.userId) return reply.code(403).send({ error: 'forbidden' });
      const res = await query(
        `SELECT seat_label, section_name, row_name FROM event_tickets
         WHERE event_id = ? AND paid_at IS NOT NULL LIMIT 5000`,
        [req.params.id]
      );
      const labels = (res.rows as any[]).map(r => r.seat_label).filter(Boolean);
      return reply.send({ count: labels.length, seat_labels: labels });
    } catch (e: any) { return reply.code(500).send({ error: e?.message || 'locked_failed' }); }
  });
}
