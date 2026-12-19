-- 075_venue_ingest_system.sql (v2 — idempotente)
--
-- NOTA HISTÓRICA: este archivo fue aplicado DIRECTAMENTE a Turso antes de
-- commitearse (vía node script). Por eso las columnas `source`, `osm_id`,
-- `shape_confidence`, `shape_metrics_json` YA existen en `venues` y la tabla
-- `venue_ingest_log` YA está creada.
--
-- Los ALTER TABLE fueron removidos para evitar "duplicate column name" error.
-- Los CREATE ... IF NOT EXISTS son seguros (no-op si ya existen).
--
-- Para una DB fresca futura: correr manualmente:
--   ALTER TABLE venues ADD COLUMN source TEXT DEFAULT 'manual';
--   ALTER TABLE venues ADD COLUMN osm_id TEXT;
--   ALTER TABLE venues ADD COLUMN shape_confidence REAL;
--   ALTER TABLE venues ADD COLUMN shape_metrics_json TEXT;

CREATE TABLE IF NOT EXISTS venue_ingest_log (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  country_code TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  fetched INTEGER DEFAULT 0,
  classified INTEGER DEFAULT 0,
  inserted INTEGER DEFAULT 0,
  updated INTEGER DEFAULT 0,
  skipped INTEGER DEFAULT 0,
  errors INTEGER DEFAULT 0,
  started_at TEXT,
  finished_at TEXT,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ingest_country ON venue_ingest_log(country_code, source);
CREATE INDEX IF NOT EXISTS idx_ingest_status ON venue_ingest_log(status);
