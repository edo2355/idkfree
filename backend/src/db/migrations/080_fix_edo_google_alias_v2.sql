-- 080_fix_edo_google_alias_v2.sql (v2 — conflict-safe)
-- 'edoam' ya estaba tomado → UNIQUE constraint error.
-- Se usa 'edoam_rafael' (muy improbable que esté tomado) + userId exacto (del log de Render).

UPDATE users
SET alias = 'edoam_rafael',
    name = 'Edo Amate'
WHERE id = '65761dad-2b82-47f9-a691-917c70e1a4f8'
  AND (alias != 'edoam_rafael' OR name IS NULL);
