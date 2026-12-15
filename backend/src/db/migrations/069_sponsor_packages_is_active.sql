-- Agregar columna is_active a sponsorship_packages
-- El código de sponsorsRoutes.ts la usa para soft-delete (UPDATE ... SET is_active = 0)
ALTER TABLE sponsorship_packages ADD COLUMN is_active INTEGER DEFAULT 1;
