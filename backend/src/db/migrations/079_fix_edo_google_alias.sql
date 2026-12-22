-- 079_fix_edo_google_alias.sql
-- Actualiza alias y nombre del usuario vinculado a la cuenta Google de Eduardo.
-- Seguro e idempotente: si el correo no existe, no afecta filas.

UPDATE users
SET alias = 'edoam',
    name = 'Edo Amate'
WHERE id IN (
  SELECT user_id
  FROM user_credentials
  WHERE email = 'eduardoraelamtevaldes@gmail.com'
);
