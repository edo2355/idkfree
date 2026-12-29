import { query } from '../db/pool.js';
import { randomUUID } from 'crypto';
import { releaseHold } from './holds.js';

const QVAPAY_APP_ID = process.env.QVAPAY_APP_ID || '';
const QVAPAY_APP_SECRET = process.env.QVAPAY_APP_SECRET || '';
const QVAPAY_API_URL = 'https://api.qvapay.com/v2';

export async function createInvoice(userId: string | undefined, amount: number, description: string, customRemoteId?: string) {
  // 🛡️ Blindaje: Si userId llega undefined, usamos uno por defecto para no romper
  const safeUserId = userId || 'anonymous-user';
  const remoteId = customRemoteId || `IDK-${Date.now()}-${safeUserId.slice(0, 5)}`;

  try {
    const response = await fetch(`${QVAPAY_API_URL}/create_invoice`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'app-id': QVAPAY_APP_ID,
        'app-secret': QVAPAY_APP_SECRET
      },
      body: JSON.stringify({ amount, description, remote_id: remoteId })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('QvaPay API error:', response.status, JSON.stringify(data));
      throw new Error(data.error || data.message || `QvaPay HTTP ${response.status}: ${JSON.stringify(data)}`);
    }

    await query(
      `INSERT INTO transactions (id, user_id, amount, status, provider, remote_id, payment_url)
       VALUES ($1, $2, $3, 'pending', 'qvapay', $4, $5)`,
      [randomUUID(), safeUserId, amount, remoteId, data.url]
    );

    return { success: true, url: data.url, remoteId };
  } catch (error) {
    console.error('❌ Error en QvaPay createInvoice:', error);
    throw error;
  }
}

export async function handleWebhook(payload: any) {
  const { status, remote_id } = payload;
  const s = String(status || '').toLowerCase();

  if (s === 'paid' || s === 'completed' || s === 'success') {
    // 1) transacción
    try {
      await query(`UPDATE transactions SET status = 'completed' WHERE remote_id = $1`, [remote_id]);
    } catch (e) { console.error('tx update', e); }

    // 2) orden + tickets (remote_id == orderId cuando creamos invoice con customRemoteId)
    try {
      const orderRes = await query(
        `SELECT id, item_id, quantity FROM orders WHERE id = $1`,
        [remote_id]
      );
      const order: any = orderRes.rows[0];
      if (order) {
        await query(
          `UPDATE orders SET status = 'paid', paid_at = datetime('now') WHERE id = $1`,
          [remote_id]
        );
        await query(
          `UPDATE event_tickets SET paid_at = datetime('now') WHERE order_id = $1`,
          [remote_id]
        );

        const qty = Number(order.quantity) || 0;
        if (qty > 0 && order.item_id) {
          await query(
            `UPDATE event_ticket_types SET sold = sold + ? WHERE id = ?`,
            [qty, order.item_id]
          );
        }

        try {
          await releaseHold(order.item_id, remote_id, qty || undefined);
        } catch (e) { console.error('releaseHold on paid failed:', e); }

        console.log(`✅ Orden ${remote_id} PAGADA (${qty} tickets) — sold += ${qty}`);
      } else {
        console.log(`⚠️  Webhook paid para ${remote_id} pero no existe orden`);
      }
    } catch (e) {
      console.error('order update', e);
    }
    return true;
  }

  if (s === 'cancelled' || s === 'failed' || s === 'expired') {
    try {
      await query(`UPDATE transactions SET status = 'failed' WHERE remote_id = $1`, [remote_id]);
    } catch (e) { console.error('tx fail', e); }

    try {
      const orderRes = await query(
        `SELECT id, item_id, quantity FROM orders WHERE id = $1`,
        [remote_id]
      );
      const order: any = orderRes.rows[0];
      if (order) {
        await query(`UPDATE orders SET status = 'failed' WHERE id = $1`, [remote_id]);
        const qty = Number(order.quantity) || 0;
        await query(`DELETE FROM event_tickets WHERE order_id = $1`, [remote_id]);

        try {
          await releaseHold(order.item_id, remote_id, qty || undefined);
        } catch (e) { console.error('releaseHold on failed:', e); }

        console.log(`❌ Orden ${remote_id} FALLIDA — hold liberado, tickets pendientes borrados`);
      }
    } catch (e) {
      console.error('order fail', e);
    }
    return false;
  }

  return false;
}
