import type { FastifyInstance } from 'fastify';
import { query } from '../db/pool.js';
import { verifyTotp } from '../services/qr.js';
import { requireAuth } from '../middleware/auth.js';

export async function ticketScanRoutes(app: FastifyInstance) {
  // Validar un ticket escaneado
  app.post('/tickets/scan', { preHandler: [requireAuth] }, async (req, reply) => {
    const { qrPayload: _qrRaw } = req.body as { qrPayload: string };
    const _splitIdx = String(_qrRaw || '').indexOf(':');
    const _base = _splitIdx >= 0 ? _qrRaw.slice(0, _splitIdx) : _qrRaw;
    const _totp = _splitIdx >= 0 ? _qrRaw.slice(_splitIdx + 1) : null;
    if (_totp && !verifyTotp(_base, _totp)) {
      return reply.code(400).send({ valid: false, error: 'totp_expired', message: 'QR expirado. Refrescá tu wallet.' });
    }
    const qrPayload = _base;
    
    if (!qrPayload) return reply.code(400).send({ error: 'QR vacío' });
    
    try {
      const res = await query('SELECT * FROM event_tickets WHERE qr_payload = $1', [qrPayload]);
      
      if (res.rows.length === 0) {
        return reply.code(404).send({ valid: false, status: 'invalid', error: 'Ticket no encontrado' });
      }
      
      const ticket = res.rows[0];
      
      if (ticket.scanned_at) {
        return reply.code(400).send({ valid: false, status: 'used', error: 'Ticket ya escaneado', ticket });
      }
      
      // Marcar como escaneado
      await query('UPDATE event_tickets SET scanned_at = CURRENT_TIMESTAMP WHERE id = $1', [ticket.id]);
      
      return reply.send({ 
        valid: true,
        status: 'valid', 
        message: 'Acceso Permitido', 
        ticket: {
          id: ticket.id,
          event_id: ticket.event_id,
          buyer_id: ticket.buyer_id,
          section: ticket.section_name,
          row: ticket.row_name,
          seat: ticket.seat_label,
          type: ticket.seat_type
        }
      });
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Error validando ticket' });
    }
  });


  // GET /tickets/scan-manifest?event_id=X — descarga tickets para modo offline
  app.get('/tickets/scan-manifest', { preHandler: [requireAuth] }, async (req: any, reply: any) => {
    const { event_id } = req.query as { event_id?: string };
    if (!event_id) return reply.code(400).send({ error: 'event_id requerido' });
    try {
      const evRes = await query('SELECT organizer_id FROM events WHERE id = ?', [event_id]);
      const ev: any = evRes.rows[0];
      if (!ev) return reply.code(404).send({ error: 'event_not_found' });
      if (ev.organizer_id !== req.userId) return reply.code(403).send({ error: 'forbidden' });
      const res = await query(
        `SELECT id, qr_payload, qr_sig, section_name, row_name, seat_label, seat_type, scanned_at, paid_at
         FROM event_tickets WHERE event_id = ? AND paid_at IS NOT NULL LIMIT 5000`,
        [event_id]
      );
      return reply.send({
        event_id,
        generated_at: new Date().toISOString(),
        count: res.rows.length,
        tickets: res.rows,
      });
    } catch (e: any) { return reply.code(500).send({ error: e?.message || 'manifest_failed' }); }
  });

  // POST /tickets/scan-sync — sync batch de scans offline
  app.post('/tickets/scan-sync', { preHandler: [requireAuth] }, async (req: any, reply: any) => {
    const { items } = req.body as { items?: Array<{ qrPayload: string; scanned_at_local: number }> };
    if (!Array.isArray(items) || items.length === 0) return reply.code(400).send({ error: 'items[] requerido' });
    const results: Array<any> = [];
    for (const it of items.slice(0, 500)) {
      try {
        const raw = String(it.qrPayload || '');
        const scannedAt = Number(it.scanned_at_local) || Date.now();
        const idx = raw.indexOf(':');
        const base = idx >= 0 ? raw.slice(0, idx) : raw;
        const totp = idx >= 0 ? raw.slice(idx + 1) : '';
        if (!totp) { results.push({ qrPayload: raw, ok: false, status: 'missing_totp' }); continue; }
        if (!verifyTotp(base, totp, 1, scannedAt)) { results.push({ qrPayload: raw, ok: false, status: 'totp_expired', scanned_at_local: scannedAt }); continue; }
        const res = await query('SELECT id, scanned_at FROM event_tickets WHERE qr_payload = $1', [base]);
        if (!res.rows.length) { results.push({ qrPayload: raw, ok: false, status: 'invalid' }); continue; }
        const t: any = res.rows[0];
        if (t.scanned_at) { results.push({ qrPayload: raw, ok: false, status: 'used', ticket_id: t.id }); continue; }
        const tsIso = new Date(scannedAt).toISOString().replace('T', ' ').slice(0, 19);
        await query(
          `UPDATE event_tickets SET scanned_at = ?, scanned_offline_at = ? WHERE id = ? AND scanned_at IS NULL`,
          [tsIso, tsIso, t.id]
        );
        results.push({ qrPayload: raw, ok: true, status: 'valid', ticket_id: t.id, scanned_at_local: scannedAt });
      } catch (e: any) {
        results.push({ qrPayload: it.qrPayload, ok: false, status: 'error', error: e?.message });
      }
    }
    return reply.send({ ok: true, synced: results.filter(r => r.ok).length, total: results.length, results });
  });
}
