import { query } from '../db/pool.js';
import { randomUUID } from 'crypto';

export interface AuditOpts {
  userId?: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, any>;
  req?: any;
}

export async function audit(action: string, opts: AuditOpts = {}): Promise<void> {
  try {
    const ip = opts.req?.ip || opts.req?.headers?.['x-forwarded-for'] || null;
    const ua = opts.req?.headers?.['user-agent'] || null;
    await query(
      `INSERT INTO audit_log (id, user_id, action, entity_type, entity_id, metadata, ip, ua)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        randomUUID(),
        opts.userId || null,
        action,
        opts.entityType || null,
        opts.entityId || null,
        JSON.stringify(opts.metadata || {}),
        ip,
        ua,
      ]
    );
  } catch (e) {
    console.error('[audit] failed:', e);
  }
}
