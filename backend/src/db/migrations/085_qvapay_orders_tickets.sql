-- 085_qvapay_orders_tickets.sql
ALTER TABLE orders ADD COLUMN quantity INTEGER DEFAULT 1;

ALTER TABLE event_tickets ADD COLUMN order_id TEXT;
ALTER TABLE event_tickets ADD COLUMN paid_at TEXT;

CREATE INDEX IF NOT EXISTS idx_event_tickets_order ON event_tickets(order_id);
CREATE INDEX IF NOT EXISTS idx_event_tickets_paid ON event_tickets(paid_at);
