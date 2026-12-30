import { FastifyInstance } from 'fastify';
import crypto from 'crypto';
import { queryWithFailover as query } from '../db/adapters/index.js';
import { requireAuth } from '../middleware/auth.js';

function safeParse(json: string | null | undefined): any {
  if (!json) return null;
  try { return JSON.parse(json); } catch { return null; }
}

async function checkEventOwner(event_id: string, userId: string): Promise<{ ok: boolean; error?: string }> {
  const evRes = await query('SELECT * FROM events WHERE id = ?', [event_id]);
  if (evRes.rows.length === 0) return { ok: false, error: 'Evento no encontrado' };
  const ev: any = evRes.rows[0];
  const ownerFields = ['organizer_id', 'user_id', 'created_by', 'owner_id', 'creator_id'];
  const owner = ownerFields.map((f) => ev[f]).find((v) => v !== undefined && v !== null);
  if (owner === undefined) return { ok: true }; // no se puede determinar, permitir
  if (owner !== userId) return { ok: false, error: 'No autorizado para este evento' };
  return { ok: true };
}

async function awardPoints(userId: string, action: string, points: number, refId: string, refType: string) {
  try {
    await query(
      'INSERT INTO user_points_log (id, user_id, action, points, reference_id, reference_type) VALUES (?, ?, ?, ?, ?, ?)',
      [crypto.randomUUID(), userId, action, points, refId, refType]
    );
    const upRes = await query('SELECT user_id, breakdown_json FROM user_points WHERE user_id = ?', [userId]);
    if (upRes.rows.length === 0) {
      await query('INSERT INTO user_points (user_id, total_points, breakdown_json) VALUES (?, ?, ?)',
        [userId, points, JSON.stringify({ [action]: points })]);
    } else {
      const cur: any = upRes.rows[0];
      const breakdown = safeParse(cur.breakdown_json) || {};
      breakdown[action] = (breakdown[action] || 0) + points;
      await query(
        'UPDATE user_points SET total_points = total_points + ?, breakdown_json = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        [points, JSON.stringify(breakdown), userId]
      );
    }
  } catch { /* best-effort */ }
}

export async function venueLayoutsRoutes(app: FastifyInstance) {
  // POST /venues/layouts — create new draft
  app.post('/venues/layouts', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { event_id, source_venue_id, location_type, container_shape, event_kind, event_subtype } = req.body || {};
    const userId = req.userId;

    if (event_id) {
      const check = await checkEventOwner(event_id, userId);
      if (!check.ok) return reply.code(check.error === 'Evento no encontrado' ? 404 : 403).send({ error: check.error });
    }

    try {
      const id = crypto.randomUUID();
      await query(
        `INSERT INTO venue_layouts (id, owner_id, event_id, parent_id, root_id, version_num, wizard_step, status, location_type, container_shape, event_kind, event_subtype, source_venue_id)
         VALUES (?, ?, ?, NULL, ?, 1, 0, 'draft', ?, ?, ?, ?, ?)`,
        [id, userId, event_id || null, id, location_type || null, container_shape || null, event_kind || null, event_subtype || null, source_venue_id || null]
      );
      return reply.code(201).send({ success: true, id, root_id: id, version_num: 1 });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // GET /venues/layouts/mine — list my layouts
  app.get('/venues/layouts/mine', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      const res = await query(
        `SELECT id, event_id, root_id, parent_id, version_num, wizard_step, status, visibility,
                location_type, container_shape, event_kind, event_subtype,
                rating_avg, rating_count, fork_count, view_count, change_summary,
                created_at, updated_at
         FROM venue_layouts WHERE owner_id = ? ORDER BY updated_at DESC LIMIT 100`,
        [req.userId]
      );
      return reply.send({ layouts: res.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // GET /venues/layouts/event/:eventId — all layouts for an event (owner)
  app.get('/venues/layouts/event/:eventId', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      const res = await query(
        `SELECT id, root_id, parent_id, version_num, wizard_step, status, visibility,
                location_type, container_shape, event_kind, event_subtype,
                rating_avg, rating_count, fork_count, change_summary,
                created_at, updated_at
         FROM venue_layouts WHERE event_id = ? AND owner_id = ? ORDER BY updated_at DESC`,
        [req.params.eventId, req.userId]
      );
      return reply.send({ layouts: res.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // GET /venues/layouts/public — gallery
  app.get('/venues/layouts/public', async (req: any, reply) => {
    const { location_type, event_kind, event_subtype, container_shape, q, limit: limitStr, offset: offsetStr } = req.query || {};
    const limit = Math.min(parseInt(limitStr || '20', 10) || 20, 100);
    const offset = parseInt(offsetStr || '0', 10) || 0;

    let sql = `SELECT l.id, l.owner_id, l.root_id, l.version_num, l.location_type, l.container_shape,
                      l.event_kind, l.event_subtype, l.rating_avg, l.rating_count, l.fork_count,
                      l.view_count, l.change_summary, l.created_at, l.updated_at,
                      (SELECT alias FROM users WHERE id = l.owner_id) as owner_alias
               FROM venue_layouts l
               WHERE l.visibility IN ('public','verified') AND l.status = 'complete'`;
    const args: any[] = [];
    if (location_type) { sql += ' AND l.location_type = ?'; args.push(location_type); }
    if (container_shape) { sql += ' AND l.container_shape = ?'; args.push(container_shape); }
    if (event_kind) { sql += ' AND l.event_kind = ?'; args.push(event_kind); }
    if (event_subtype) { sql += ' AND l.event_subtype = ?'; args.push(event_subtype); }
    if (q) { sql += ' AND (l.change_summary LIKE ? OR l.location_type LIKE ?)'; const like = `%${q}%`; args.push(like, like); }
    sql += ' ORDER BY l.rating_avg DESC, l.fork_count DESC, l.updated_at DESC LIMIT ? OFFSET ?';
    args.push(limit, offset);

    try {
      const res = await query(sql, args);
      return reply.send({ layouts: res.rows, limit, offset });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // GET /venues/layouts/favorites — my favorites
  app.get('/venues/layouts/favorites', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      const res = await query(
        `SELECT l.id, l.owner_id, l.location_type, l.container_shape, l.event_kind, l.event_subtype,
                l.rating_avg, l.rating_count, l.fork_count, f.created_at as favorited_at
         FROM venue_layout_favorites f
         JOIN venue_layouts l ON f.layout_id = l.id
         WHERE f.user_id = ? ORDER BY f.created_at DESC`,
        [req.userId]
      );
      return reply.send({ favorites: res.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // GET /venues/layouts/:id — full layout (public if visibility public, else owner only)
  app.get('/venues/layouts/:id', async (req: any, reply) => {
    try {
      const res = await query('SELECT * FROM venue_layouts WHERE id = ?', [req.params.id]);
      if (res.rows.length === 0) return reply.code(404).send({ error: 'Layout no encontrado' });
      const row: any = res.rows[0];

      const isPublic = row.visibility === 'public' || row.visibility === 'verified';
      if (!isPublic) {
        try {
          await req.jwtVerify();
          const jwt = req.user as any;
          if (jwt?.sub !== row.owner_id) return reply.code(403).send({ error: 'No autorizado' });
        } catch {
          return reply.code(401).send({ error: 'No autenticado' });
        }
      }

      row.data = safeParse(row.data_json);
      row.layout = safeParse(row.layout_json);

      if (isPublic) {
        query('UPDATE venue_layouts SET view_count = view_count + 1 WHERE id = ?', [row.id]).catch(() => {});
      }

      return reply.send({ layout: row });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // PUT /venues/layouts/:id — update wizard progress
  app.put('/venues/layouts/:id', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const userId = req.userId;
    const { wizard_step, data_json, location_type, container_shape, event_kind, event_subtype, change_summary } = req.body || {};

    try {
      const res = await query('SELECT owner_id FROM venue_layouts WHERE id = ?', [req.params.id]);
      if (res.rows.length === 0) return reply.code(404).send({ error: 'Layout no encontrado' });
      if ((res.rows[0] as any).owner_id !== userId) return reply.code(403).send({ error: 'No autorizado' });

      const updates: string[] = [];
      const args: any[] = [];
      if (wizard_step !== undefined) { updates.push('wizard_step = ?'); args.push(wizard_step); }
      if (data_json !== undefined) { updates.push('data_json = ?'); args.push(typeof data_json === 'string' ? data_json : JSON.stringify(data_json)); }
      if (location_type !== undefined) { updates.push('location_type = ?'); args.push(location_type); }
      if (container_shape !== undefined) { updates.push('container_shape = ?'); args.push(container_shape); }
      if (event_kind !== undefined) { updates.push('event_kind = ?'); args.push(event_kind); }
      if (event_subtype !== undefined) { updates.push('event_subtype = ?'); args.push(event_subtype); }
      if (change_summary !== undefined) { updates.push('change_summary = ?'); args.push(change_summary); }

      if (updates.length === 0) return reply.send({ success: true, updated: false });

      updates.push('updated_at = CURRENT_TIMESTAMP');
      args.push(req.params.id);

      await query(`UPDATE venue_layouts SET ${updates.join(', ')} WHERE id = ?`, args);
      return reply.send({ success: true, updated: true });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // POST /venues/layouts/:id/complete — finalize with venuekit Layout JSON
  app.post('/venues/layouts/:id/complete', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const userId = req.userId;
    const { layout_json } = req.body || {};
    if (!layout_json) return reply.code(400).send({ error: 'layout_json requerido' });

    // Lightweight validation (venuekit layoutSchema requires meta, levels, elements)
    try {
      const parsed = typeof layout_json === 'string' ? JSON.parse(layout_json) : layout_json;
      if (!parsed.meta || !parsed.levels || !parsed.elements) {
        return reply.code(400).send({ error: 'layout_json inválido: faltan meta/levels/elements' });
      }
      if (!Array.isArray(parsed.levels) || !Array.isArray(parsed.elements)) {
        return reply.code(400).send({ error: 'layout_json inválido: levels/elements deben ser arrays' });
      }
    } catch {
      return reply.code(400).send({ error: 'layout_json no es JSON válido' });
    }

    try {
      const res = await query('SELECT owner_id FROM venue_layouts WHERE id = ?', [req.params.id]);
      if (res.rows.length === 0) return reply.code(404).send({ error: 'Layout no encontrado' });
      if ((res.rows[0] as any).owner_id !== userId) return reply.code(403).send({ error: 'No autorizado' });

      await query(
        `UPDATE venue_layouts SET layout_json = ?, status = 'complete', wizard_step = 99, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [typeof layout_json === 'string' ? layout_json : JSON.stringify(layout_json), req.params.id]
      );
      return reply.send({ success: true });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // DELETE /venues/layouts/:id — only if no forks
  app.delete('/venues/layouts/:id', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const userId = req.userId;
    try {
      const res = await query('SELECT owner_id, fork_count FROM venue_layouts WHERE id = ?', [req.params.id]);
      if (res.rows.length === 0) return reply.code(404).send({ error: 'Layout no encontrado' });
      const row: any = res.rows[0];
      if (row.owner_id !== userId) return reply.code(403).send({ error: 'No autorizado' });
      if ((row.fork_count || 0) > 0) return reply.code(400).send({ error: 'Layout tiene forks. Usa visibility=private para ocultarlo.' });

      await query('DELETE FROM venue_layouts WHERE id = ?', [req.params.id]);
      return reply.send({ success: true });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // POST /venues/layouts/:id/publish — make public + award 50 pts
  app.post('/venues/layouts/:id/publish', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const userId = req.userId;
    const { change_summary } = req.body || {};
    try {
      const res = await query('SELECT owner_id, status, visibility FROM venue_layouts WHERE id = ?', [req.params.id]);
      if (res.rows.length === 0) return reply.code(404).send({ error: 'Layout no encontrado' });
      const row: any = res.rows[0];
      if (row.owner_id !== userId) return reply.code(403).send({ error: 'No autorizado' });
      if (row.status !== 'complete') return reply.code(400).send({ error: 'Primero completar el layout' });

      const wasPrivate = !row.visibility || row.visibility === 'private';

      await query(
        `UPDATE venue_layouts SET visibility = 'public', change_summary = COALESCE(?, change_summary), updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [change_summary || null, req.params.id]
      );

      if (wasPrivate) {
        const existing = await query(
          "SELECT id FROM user_points_log WHERE user_id = ? AND action = 'layout_published' AND reference_id = ?",
          [userId, req.params.id]
        );
        if (existing.rows.length === 0) await awardPoints(userId, 'layout_published', 50, req.params.id, 'venue_layout');
      }

      return reply.send({ success: true });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // POST /venues/layouts/:id/visibility — toggle private/public without points
  app.post('/venues/layouts/:id/visibility', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const { visibility } = req.body || {};
    if (!['private', 'public'].includes(visibility)) return reply.code(400).send({ error: 'visibility debe ser private o public' });
    try {
      const res = await query('SELECT owner_id FROM venue_layouts WHERE id = ?', [req.params.id]);
      if (res.rows.length === 0) return reply.code(404).send({ error: 'Layout no encontrado' });
      if ((res.rows[0] as any).owner_id !== req.userId) return reply.code(403).send({ error: 'No autorizado' });
      await query('UPDATE venue_layouts SET visibility = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [visibility, req.params.id]);
      return reply.send({ success: true, visibility });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // POST /venues/layouts/:id/fork — create new version in lineage
  app.post('/venues/layouts/:id/fork', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const userId = req.userId;
    const { event_id, change_summary } = req.body || {};

    if (event_id) {
      const check = await checkEventOwner(event_id, userId);
      if (!check.ok) return reply.code(check.error === 'Evento no encontrado' ? 404 : 403).send({ error: check.error });
    }

    try {
      const res = await query('SELECT * FROM venue_layouts WHERE id = ?', [req.params.id]);
      if (res.rows.length === 0) return reply.code(404).send({ error: 'Layout origen no encontrado' });
      const src: any = res.rows[0];

      if (src.owner_id !== userId && src.visibility === 'private') {
        return reply.code(403).send({ error: 'Layout privado, no se puede forkear' });
      }

      const maxRes = await query('SELECT MAX(version_num) as max_v FROM venue_layouts WHERE root_id = ?', [src.root_id]);
      const maxV = (maxRes.rows[0] as any).max_v || src.version_num;

      const newId = crypto.randomUUID();
      await query(
        `INSERT INTO venue_layouts (id, owner_id, event_id, parent_id, root_id, version_num, change_summary,
                                     wizard_step, status, data_json, layout_json, visibility,
                                     location_type, container_shape, event_kind, event_subtype, source_venue_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, 99, 'complete', ?, ?, 'private', ?, ?, ?, ?, ?)`,
        [newId, userId, event_id || null, src.id, src.root_id, maxV + 1, change_summary || null,
         src.data_json, src.layout_json,
         src.location_type, src.container_shape, src.event_kind, src.event_subtype, src.source_venue_id]
      );

      await query('UPDATE venue_layouts SET fork_count = fork_count + 1 WHERE id = ?', [src.id]);

      if (src.owner_id !== userId) {
        await awardPoints(src.owner_id, 'fork_received', 5, newId, 'venue_layout');
      }

      return reply.code(201).send({ success: true, id: newId, root_id: src.root_id, version_num: maxV + 1, parent_id: src.id });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // POST /venues/layouts/:id/rate — upsert rating
  app.post('/venues/layouts/:id/rate', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const userId = req.userId;
    const { rating, feedback } = req.body || {};
    if (!rating || rating < 1 || rating > 5) return reply.code(400).send({ error: 'rating debe ser 1-5' });

    try {
      const exists = await query('SELECT id, owner_id FROM venue_layouts WHERE id = ?', [req.params.id]);
      if (exists.rows.length === 0) return reply.code(404).send({ error: 'Layout no encontrado' });
      const layoutOwner = (exists.rows[0] as any).owner_id;

      const cur = await query('SELECT id FROM venue_layout_ratings WHERE layout_id = ? AND user_id = ?', [req.params.id, userId]);
      const isFirst = cur.rows.length === 0;
      if (isFirst) {
        await query(
          'INSERT INTO venue_layout_ratings (id, layout_id, user_id, rating, feedback) VALUES (?, ?, ?, ?, ?)',
          [crypto.randomUUID(), req.params.id, userId, rating, feedback || null]
        );
      } else {
        await query(
          'UPDATE venue_layout_ratings SET rating = ?, feedback = ?, updated_at = CURRENT_TIMESTAMP WHERE layout_id = ? AND user_id = ?',
          [rating, feedback || null, req.params.id, userId]
        );
      }

      const agg = await query('SELECT AVG(rating) as avg_r, COUNT(*) as cnt FROM venue_layout_ratings WHERE layout_id = ?', [req.params.id]);
      const row: any = agg.rows[0];
      const avgR = row.avg_r || 0;
      const cnt = row.cnt || 0;
      await query('UPDATE venue_layouts SET rating_avg = ?, rating_count = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [avgR, cnt, req.params.id]);

      if (isFirst && layoutOwner !== userId) {
        await awardPoints(layoutOwner, 'rating_received', 10, req.params.id, 'venue_layout');
      }

      return reply.send({ success: true, rating_avg: avgR, rating_count: cnt });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // POST /venues/layouts/:id/favorite
  app.post('/venues/layouts/:id/favorite', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      const exists = await query('SELECT id FROM venue_layouts WHERE id = ?', [req.params.id]);
      if (exists.rows.length === 0) return reply.code(404).send({ error: 'Layout no encontrado' });
      await query('INSERT OR IGNORE INTO venue_layout_favorites (user_id, layout_id) VALUES (?, ?)', [req.userId, req.params.id]);
      return reply.send({ success: true });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // DELETE /venues/layouts/:id/favorite
  app.delete('/venues/layouts/:id/favorite', { preHandler: [requireAuth] }, async (req: any, reply) => {
    try {
      await query('DELETE FROM venue_layout_favorites WHERE user_id = ? AND layout_id = ?', [req.userId, req.params.id]);
      return reply.send({ success: true });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // GET /venues/layouts/:id/lineage — full lineage tree (root + all forks)
  app.get('/venues/layouts/:id/lineage', async (req: any, reply) => {
    try {
      const res = await query('SELECT root_id FROM venue_layouts WHERE id = ?', [req.params.id]);
      if (res.rows.length === 0) return reply.code(404).send({ error: 'Layout no encontrado' });
      const rootId = (res.rows[0] as any).root_id;

      const lineage = await query(
        `SELECT id, owner_id, parent_id, version_num, change_summary, visibility,
                rating_avg, rating_count, fork_count, created_at,
                (SELECT alias FROM users WHERE id = owner_id) as owner_alias
         FROM venue_layouts WHERE root_id = ? ORDER BY version_num ASC`,
        [rootId]
      );
      return reply.send({ root_id: rootId, lineage: lineage.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });


  app.get('/venues/layouts/by-event/:eventId', { preHandler: [requireAuth] }, async (req: any, reply: any) => {
    const { eventId } = req.params as { eventId: string };
    try {
      const res = await query(
        `SELECT id, wizard_step, data_json, layout_json FROM venue_layouts WHERE event_id = ? AND owner_id = ? ORDER BY updated_at DESC LIMIT 1`,
        [eventId, req.userId]
      );
      if (!res.rows.length) return reply.code(404).send({ error: 'no_layout' });
      const r: any = res.rows[0];
      return reply.send({
        id: r.id,
        wizard_step: r.wizard_step || 0,
        data: r.data_json ? (typeof r.data_json === 'string' ? JSON.parse(r.data_json) : r.data_json) : null,
        layout: r.layout_json ? (typeof r.layout_json === 'string' ? JSON.parse(r.layout_json) : r.layout_json) : null,
      });
    } catch (e: any) { return reply.code(500).send({ error: e?.message }); }
  });
}
