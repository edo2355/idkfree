-- 076_reset_false_horseshoe.sql
-- El clasificador anterior marcaba casi todo como 'horseshoe' (bug de scoring).
-- Reset a 'custom' con confidence=0 para revisión manual.
UPDATE venues
SET shape = 'custom',
    shape_confidence = 0,
    shape_metrics_json = NULL
WHERE source = 'osm'
  AND shape = 'horseshoe';
