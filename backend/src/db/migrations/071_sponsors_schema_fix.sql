-- 071_sponsors_schema_fix.sql
-- La tabla sponsors tiene schema v1 (logo_url, sin country/updated_at).
-- 0 filas en Turso → DROP+CREATE sin pérdida de datos.

DROP TABLE IF EXISTS sponsors;

CREATE TABLE sponsors (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE,
    company_name TEXT NOT NULL,
    company_logo TEXT,
    website TEXT,
    industry TEXT,
    description TEXT,
    country TEXT,
    verified INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
