-- 081_fix_edo_by_user_id.sql
-- Fallback: actualiza por userId exacto (evita dependencia del email).

UPDATE users
SET alias = 'edoam',
    name = 'Edo Amate'
WHERE id = '65761dad-2b82-47f9-a691-917c70e1a4f8'
  AND (alias LIKE 'resend_test%' OR name IS NULL OR alias != 'edoam');
