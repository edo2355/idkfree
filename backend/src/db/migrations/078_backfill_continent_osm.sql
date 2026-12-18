-- 078_backfill_continent_osm.sql
-- Los venues de source='osm' se insertaron sin continent (solo country).
-- Se backfillea por código de país para que aparezcan en /api/venues?continent=...

UPDATE venues SET continent = 'Caribe'
WHERE source = 'osm' AND continent IS NULL
  AND country IN ('CU','DO','PR','HT','JM','TT','BB','BS','KY','TC','VG','VI','AI','AW','CW','BQ','SX','MF','BL','GP','MQ','DM','GD','KN','LC','MS','VC','AG');

UPDATE venues SET continent = 'Centroamérica'
WHERE source = 'osm' AND continent IS NULL
  AND country IN ('CR','PA','GT','HN','SV','NI','BZ');

UPDATE venues SET continent = 'Sudamérica'
WHERE source = 'osm' AND continent IS NULL
  AND country IN ('UY','PY','BO','EC','AR','BR','CL','CO','PE','VE','GY','SR','GF','FK');

UPDATE venues SET continent = 'Norteamérica'
WHERE source = 'osm' AND continent IS NULL
  AND country IN ('US','CA','MX');

UPDATE venues SET continent = 'Europa'
WHERE source = 'osm' AND continent IS NULL
  AND country IN ('ES','FR','IT','DE','GB','PT','NL','BE','CH','AT','SE','NO','FI','DK','IE','PL','CZ','SK','HU','RO','BG','GR','HR','SI','RS','BA','ME','MK','AL','LT','LV','EE','UA','BY','MD','RU','IS','LU','MT','CY','AD','MC','SM','VA','LI','XK');

UPDATE venues SET continent = 'Asia/Oceanía'
WHERE source = 'osm' AND continent IS NULL
  AND country IN ('CN','JP','KR','KP','IN','PK','BD','LK','NP','BT','MV','TH','VN','LA','KH','MM','MY','SG','ID','PH','BN','TL','AU','NZ','FJ','PG','SB','VU','NC','PF','WS','TO','KI','TV','NR','MH','FM','PW');

UPDATE venues SET continent = 'África'
WHERE source = 'osm' AND continent IS NULL
  AND country IN ('EG','LY','TN','DZ','MA','SD','SS','ET','ER','DJ','SO','KE','UG','TZ','RW','BI','CD','CG','GA','GQ','CM','CF','TD','NE','NG','BJ','TG','GH','CI','LR','SL','GN','GW','SN','GM','MR','ML','BF','CV','ST','AO','ZM','ZW','MW','MZ','BW','NA','ZA','LS','SZ','MG','MU','SC','KM','YT','RE');

-- Fallback: lo que quede sin match = Desconocido
UPDATE venues SET continent = 'Desconocido'
WHERE source = 'osm' AND continent IS NULL;
