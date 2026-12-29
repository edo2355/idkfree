-- 087_recount_sold.sql
-- Modelo nuevo: `sold` = solo PAGADOS. Holds viven en Redis (TTL 10min).

UPDATE event_ticket_types
SET sold = COALESCE((
  SELECT COUNT(*)
  FROM event_tickets t
  JOIN orders o ON o.id = t.order_id
  WHERE o.item_id = event_ticket_types.id
    AND t.paid_at IS NOT NULL
), 0);

UPDATE orders
SET status = 'expired'
WHERE status = 'pending'
  AND created_at < datetime('now', '-30 minutes');

DELETE FROM event_tickets
WHERE order_id IN (SELECT id FROM orders WHERE status = 'expired');
