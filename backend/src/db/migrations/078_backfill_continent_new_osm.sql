-- 078_backfill_continent_new_osm.sql
-- Los venues OSM insertados desde Render no tienen continent.
-- El código venueIngestRoutes.ts inserta sin ese campo → null.
-- Este UPDATE hace backfill por código de país para todos los pendientes.

-- Caribe
UPDATE venues SET continent = 'Caribe'
WHERE source = 'osm' AND continent IS NULL AND country IN
  ('JM','TT','BS','HT','PR','BB','CU','DO','BB');

-- Sudamérica
UPDATE venues SET continent = 'Sudamérica'
WHERE source = 'osm' AND continent IS NULL AND country IN
  ('AR','BR','BO','CL','CO','EC','GY','PY','PE','SR','UY','VE');

-- Centroamérica
UPDATE venues SET continent = 'Centroamérica'
WHERE source = 'osm' AND continent IS NULL AND country IN
  ('BZ','CR','SV','GT','HN','NI','PA');

-- Europa
UPDATE venues SET continent = 'Europa'
WHERE source = 'osm' AND continent IS NULL AND country IN
  ('CY','MT','IS','EE','LV','LT','SI','HR','BA','MK','AL','ME','MD','SK',
   'PT','IE','BE','NL','CH','AT','CZ','HU','RO','BG','RS','GR','DK','FI',
   'NO','SE','PL','ES','IT','DE','FR','GB','TR','LU');

-- Asia/Oceanía (los que corrieron en batch)
UPDATE venues SET continent = 'Asia/Oceanía'
WHERE source = 'osm' AND continent IS NULL AND country IN
  ('LB','JO','IL','KW','BH','QA','AE','SG','HK','MO','BN','LK','NP','FJ','PG',
   'BD','PK','MY','PH','VN','TH','KR','TW','IR','SA','ID','JP','IN','NZ','AU');

-- África
UPDATE venues SET continent = 'África'
WHERE source = 'osm' AND continent IS NULL AND country IN
  ('TN','MA','DZ','EG','ZA','NG','KE','GH','ET','SN','CI','CM','AO','MZ','TZ','UG');
