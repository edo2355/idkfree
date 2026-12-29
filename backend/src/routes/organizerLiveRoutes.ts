import type { FastifyInstance } from 'fastify';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { getActiveHolds } from '../services/holds.js';

async function buildSnapshot(eventId: string) {
  const ttRes = await query(
    'SELECT id, name, capacity, sold, price, currency FROM event_ticket_types WHERE event_id = ? AND is_active = 1',
    [eventId]
  );
  const tts = ttRes.rows as any[];
  let capacity = 0, sold = 0, held = 0, revenue = 0;
  for (const tt of tts) {
    const h = await getActiveHolds(tt.id);
    const c = Number(tt.capacity || 0);
    const s = Number(tt.sold || 0);
    capacity += c; sold += s; held += h;
    revenue += s * Number(tt.price || 0);
  }
  const scannedRes = await query(
    'SELECT COUNT(*) as c FROM event_tickets WHERE event_id = ? AND scanned_at IS NOT NULL',
    [eventId]
  );
  const checkIns = Number((scannedRes.rows[0] as any)?.c || 0);

  const recentRes = await query(
    `SELECT id, section_name, row_name, seat_label, scanned_at, scanned_offline_at
     FROM event_tickets WHERE event_id = ? AND scanned_at IS NOT NULL
     ORDER BY scanned_at DESC LIMIT 10`,
    [eventId]
  );

  // Ventas por minuto últimos 15 min (buckets de 1 min)
  const salesRes = await query(
    `SELECT strftime('%H:%M', paid_at) as bucket, COUNT(*) as c, SUM(price) as rev
     FROM event_tickets WHERE event_id = ? AND paid_at IS NOT NULL
       AND paid_at >= datetime('now', '-15 minutes')
     GROUP BY bucket ORDER BY bucket ASC`,
    [eventId]
  );

  const evRes = await query('SELECT name, event_date, status FROM events WHERE id = ?', [eventId]);
  const ev: any = evRes.rows[0];

  return {
    event_id: eventId,
    event_name: ev?.name || '',
    event_date: ev?.event_date || null,
    status: ev?.status || 'draft',
    capacity,
    sold,
    held,
    available: Math.max(0, capacity - sold - held),
    revenue: Math.round(revenue * 100) / 100,
    check_ins: checkIns,
    occupancy_pct: capacity > 0 ? Math.round((sold / capacity) * 100) : 0,
    check_in_pct: sold > 0 ? Math.round((checkIns / sold) * 100) : 0,
    recent_scans: recentRes.rows,
    sales_timeline: salesRes.rows,
    ts: Date.now(),
  };
}

export async function organizerLiveRoutes(app: FastifyInstance) {
  // SSE stream
  app.get('/organizer/events/:id/live', { preHandler: [requireAuth] }, async (req: any, reply: any) => {
    const { id } = req.params as { id: string };
    try {
      const ev = await query('SELECT organizer_id FROM events WHERE id = ?', [id]);
      if (!ev.rows.length) return reply.code(404).send({ error: 'event_not_found' });
      if ((ev.rows[0] as any).organizer_id !== req.userId) return reply.code(403).send({ error: 'forbidden' });
    } catch (e: any) {
      return reply.code(500).send({ error: e?.message });
    }

    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
      'Access-Control-Allow-Origin': req.headers.origin || '*',
      'Access-Control-Allow-Credentials': 'true',
    });

    let closed = false;
    const send = async () => {
      if (closed) return;
      try {
        const snap = await buildSnapshot(id);
        if (!closed) reply.raw.write(`data: ${JSON.stringify(snap)}\n\n`);
      } catch (e: any) {
        if (!closed) reply.raw.write(`event: error\ndata: ${JSON.stringify({ error: e?.message })}\n\n`);
      }
    };

    await send();
    const iv = setInterval(send, 3000);
    const ping = setInterval(() => { if (!closed) reply.raw.write(': ping\n\n'); }, 25000);

    req.raw.on('close', () => {
      closed = true;
      clearInterval(iv);
      clearInterval(ping);
      try { reply.raw.end(); } catch {}
    });
    return reply;
  });

  // Snapshot simple (para fallback polling)
  app.get('/organizer/events/:id/kpis', { preHandler: [requireAuth] }, async (req: any, reply: any) => {
    const { id } = req.params as { id: string };
    try {
      const ev = await query('SELECT organizer_id FROM events WHERE id = ?', [id]);
      if (!ev.rows.length) return reply.code(404).send({ error: 'event_not_found' });
      if ((ev.rows[0] as any).organizer_id !== req.userId) return reply.code(403).send({ error: 'forbidden' });
      return reply.send(await buildSnapshot(id));
    } catch (e: any) {
      return reply.code(500).send({ error: e?.message });
    }
  });
}
