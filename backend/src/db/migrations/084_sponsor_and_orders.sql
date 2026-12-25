-- 084_sponsor_and_orders.sql
-- Bug #3: role en sponsor_messages
ALTER TABLE sponsor_messages ADD COLUMN role TEXT NOT NULL DEFAULT 'organizer';

-- Bug #2: tabla sponsor_conversations (idempotente)
CREATE TABLE IF NOT EXISTS sponsor_conversations (
  id TEXT PRIMARY KEY,
  sponsor_id TEXT NOT NULL,
  organizer_id TEXT NOT NULL,
  inquiry_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_message_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_sc_pair ON sponsor_conversations(sponsor_id, organizer_id);
CREATE INDEX IF NOT EXISTS idx_sm_conv ON sponsor_messages(conversation_id, created_at);

-- QvaPay references en orders
ALTER TABLE orders ADD COLUMN payment_ref TEXT;
ALTER TABLE orders ADD COLUMN payment_provider TEXT;
ALTER TABLE orders ADD COLUMN paid_at TEXT;
