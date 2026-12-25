-- 082_event_ticket_types.sql
-- Inventario real de tickets por evento (capacity/sold).
-- Antes existía event_tickets (cada ticket individual) pero sin "tipo" con aforo.
CREATE TABLE IF NOT EXISTS event_ticket_types (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price REAL NOT NULL DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  capacity INTEGER NOT NULL DEFAULT 0,
  sold INTEGER NOT NULL DEFAULT 0,
  max_per_order INTEGER DEFAULT 10,
  is_active INTEGER DEFAULT 1,
  sale_start TEXT,
  sale_end TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_ett_event ON event_ticket_types(event_id);
CREATE INDEX IF NOT EXISTS idx_ett_active ON event_ticket_types(event_id, is_active);
