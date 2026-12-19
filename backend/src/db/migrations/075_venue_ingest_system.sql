-- 075_venue_ingest_system.sql
-- Sistema de ingesta incremental de venues desde fuentes remotas (OSM/Overpass).
-- Columnas nuevas en venues + tabla de tracking por país.

ALTER TABLE venues ADD COLUMN source TEXT DEFAULT 'manual';
ALTER TABLE venues ADD COLUMN osm_id TEXT;
ALTER TABLE venues ADD COLUMN shape_confidence REAL;
ALTER TABLE venues ADD COLUMN shape_metrics_json TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_venues_osm_id ON venues(osm_id);

CREATE TABLE IF NOT EXISTS venue_ingest_log (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,              -- 'osm'
  country_code TEXT NOT NULL,        -- 'CU', 'ES', 'US'...
  status TEXT DEFAULT 'pending',     -- pending | running | done | error
  fetched INTEGER DEFAULT 0,         -- elementos devueltos por Overpass
  classified INTEGER DEFAULT 0,      -- shapes inferidas con confidence > 0.4
  inserted INTEGER DEFAULT 0,        -- nuevos en venues
  updated INTEGER DEFAULT 0,         -- existentes enriquecidos
  skipped INTEGER DEFAULT 0,         -- duplicados o sin polígono
  errors INTEGER DEFAULT 0,
  started_at TEXT,
  finished_at TEXT,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ingest_country ON venue_ingest_log(country_code, source);
CREATE INDEX IF NOT EXISTS idx_ingest_status ON venue_ingest_log(status);
