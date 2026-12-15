-- 070_sponsor_packages_schema_fix.sql
-- La tabla sponsorship_packages en Turso tiene schema viejo (creada por 067 sin tier/price/etc).
-- DROP+CREATE con schema completo (igual al de 068 + is_active de 069).
-- Tabla está vacía (todas las queries fallaban) → no hay datos que perder.

DROP TABLE IF EXISTS sponsorship_packages;

CREATE TABLE sponsorship_packages (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    organizer_id TEXT NOT NULL,
    name TEXT NOT NULL,
    tier INTEGER NOT NULL DEFAULT 1,
    price REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    description TEXT,
    benefits_json TEXT,
    max_sponsors INTEGER DEFAULT 1,
    slots_taken INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    deadline TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_packages_event ON sponsorship_packages(event_id);
