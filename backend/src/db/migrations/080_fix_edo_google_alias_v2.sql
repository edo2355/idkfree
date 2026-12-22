-- 080_fix_edo_google_alias_v2.sql
-- La migración 079 tenía el email mal escrito (eduardoraelamtevaldes vs eduardorafaelamatevaldes).
-- Corrige alias + name del usuario Google real de Eduardo.

UPDATE users
SET alias = 'edoam',
    name = 'Edo Amate'
WHERE id IN (
  SELECT user_id
  FROM user_credentials
  WHERE email = 'eduardorafaelamatevaldes@gmail.com'
);

-- Backup alternativo por email directo en users (por si no tiene credencial aún)
UPDATE users
SET alias = 'edoam',
    name = 'Edo Amate'
WHERE email = 'eduardorafaelamatevaldes@gmail.com'
  AND (alias LIKE 'resend_test%' OR name IS NULL);
