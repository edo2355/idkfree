-- 083_cuba_capacities.sql
-- Cierra el gap de capacidad en venues cubanos con datos de Wikipedia.
UPDATE venues SET seated_capacity = 34000, source = 'wikipedia'
  WHERE country = 'Cuba' AND name LIKE '%Panamericano%'
  AND (seated_capacity IS NULL OR seated_capacity < 34000);

UPDATE venues SET seated_capacity = 30000, source = 'wikipedia'
  WHERE country = 'Cuba' AND name LIKE '%Pedro Marrero%'
  AND (seated_capacity IS NULL OR seated_capacity < 30000);

UPDATE venues SET seated_capacity = 25000, source = 'wikipedia'
  WHERE country = 'Cuba' AND name LIKE '%Guillerm%n Moncada%'
  AND (seated_capacity IS NULL OR seated_capacity < 25000);

UPDATE venues SET seated_capacity = 22000, source = 'wikipedia'
  WHERE country = 'Cuba' AND name LIKE '%Victoria de Gir%n%'
  AND (seated_capacity IS NULL OR seated_capacity < 22000);

UPDATE venues SET seated_capacity = 10000, source = 'wikipedia'
  WHERE country = 'Cuba' AND name LIKE '%Juan Abrantes%'
  AND (seated_capacity IS NULL OR seated_capacity < 10000);

UPDATE venues SET seated_capacity = 30000, source = 'wikipedia'
  WHERE country = 'Cuba' AND name LIKE '%Calixto Garc%a%'
  AND (seated_capacity IS NULL OR seated_capacity < 30000);

UPDATE venues SET seated_capacity = 55000, source = 'wikipedia'
  WHERE country = 'Cuba' AND name LIKE '%Latinoamericano%'
  AND (seated_capacity IS NULL OR seated_capacity < 55000);

UPDATE venues SET seated_capacity = 15000, source = 'wikipedia'
  WHERE country = 'Cuba' AND name LIKE '%5 de Septiembre%'
  AND (seated_capacity IS NULL OR seated_capacity < 15000);
