-- 076_reset_false_horseshoe.sql
-- El clasificador anterior marcaba casi todo como 'horseshoe' (bug de scoring).
-- Se resetean esos rows a 'custom' con confidence=0 para revisión manual.
-- Solo aplica a los cargados por el script de ingesta (source='osm').

UPDATE venues
SET shape = 'custom',
    shape_confidence = 0,
    shape_metrics_json = NULL
WHERE source = 'osm'
  AND shape = 'horseshoe';
