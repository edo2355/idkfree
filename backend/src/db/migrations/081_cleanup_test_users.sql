-- 081_cleanup_test_users.sql
-- Soft-delete todos los users excepto test@idkfree.app
-- Test user: 5ded9ec2-60fc-4909-b6ba-f41e178846a2 (alias: testuser, name: Edo)

-- 1) Soft-delete todos los users excepto test
UPDATE users
SET deleted_at = CURRENT_TIMESTAMP
WHERE id != '5ded9ec2-60fc-4909-b6ba-f41e178846a2'
  AND deleted_at IS NULL;

-- 2) Eliminar credenciales (email/password) de todos menos test
DELETE FROM user_credentials
WHERE user_id != '5ded9ec2-60fc-4909-b6ba-f41e178846a2';
