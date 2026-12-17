import { FastifyInstance } from 'fastify';
import { queryWithFailover as query } from '../db/adapters/index.js';
import { requireAuth } from '../middleware/auth.js';

const VALID_KINDS = ['location_type', 'event_kind', 'event_subtype', 'container_shape', 'style', 'feature', 'tag'];

export async function venueTaxonomyRoutes(app: FastifyInstance) {
  // GET /venues/taxonomy?kind=location_type&parent_id=xxx
  app.get('/venues/taxonomy', async (req: any, reply) => {
    const { kind, parent_id, approved } = req.query || {};
    let sql = 'SELECT id, kind, slug, label, parent_id, description, icon, is_system, is_approved, use_count FROM venue_taxonomy WHERE 1=1';
    const args: any[] = [];
    if (kind) { sql += ' AND kind = ?'; args.push(kind); }
    if (parent_id) { sql += ' AND parent_id = ?'; args.push(parent_id); }
    if (approved !== undefined) {
      sql += ' AND is_approved = ?';
      args.push(approved === '1' || approved === 'true' ? 1 : 0);
    } else {
      sql += ' AND is_approved = 1';
    }
    sql += ' ORDER BY is_system DESC, label ASC';

    try {
      const res = await query(sql, args);
      return reply.send({ taxonomy: res.rows });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // POST /venues/taxonomy — community proposes a new value (pending approval)
  app.post('/venues/taxonomy', { preHandler: [requireAuth] }, async (req: any, reply) => {
    const userId = req.userId;
    const { kind, slug, label, parent_id, description } = req.body || {};
    if (!kind || !slug || !label) return reply.code(400).send({ error: 'kind, slug y label requeridos' });
    if (!VALID_KINDS.includes(kind)) return reply.code(400).send({ error: 'kind inválido. Permitidos: ' + VALID_KINDS.join(', ') });

    const cleanSlug = String(slug).toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 40);
    if (!cleanSlug) return reply.code(400).send({ error: 'slug inválido' });

    try {
      const dup = await query('SELECT id FROM venue_taxonomy WHERE kind = ? AND slug = ?', [kind, cleanSlug]);
      if (dup.rows.length > 0) return reply.code(409).send({ error: 'Ya existe esa combinación kind+slug' });

      const prefix = kind === 'location_type' ? 'lt'
        : kind === 'event_kind' ? 'ek'
        : kind === 'event_subtype' ? 'es'
        : kind === 'container_shape' ? 'cs'
        : kind === 'style' ? 'st'
        : kind === 'feature' ? 'ft'
        : 'tg';
      const id = 'tax_' + prefix + '_' + cleanSlug + '_' + Math.random().toString(36).slice(2, 6);

      await query(
        `INSERT INTO venue_taxonomy (id, kind, slug, label, parent_id, description, is_system, is_approved, created_by)
         VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?)`,
        [id, kind, cleanSlug, label.slice(0, 120), parent_id || null, (description || '').slice(0, 500) || null, userId]
      );
      return reply.code(201).send({ success: true, id, note: 'Pendiente de aprobación por admin' });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });

  // POST /venues/taxonomy/:id/use — increment use_count (called by wizard when user selects)
  app.post('/venues/taxonomy/:id/use', async (req: any, reply) => {
    try {
      await query('UPDATE venue_taxonomy SET use_count = use_count + 1 WHERE id = ?', [req.params.id]);
      return reply.send({ success: true });
    } catch (e: any) {
      return reply.code(500).send({ error: e.message });
    }
  });
}
