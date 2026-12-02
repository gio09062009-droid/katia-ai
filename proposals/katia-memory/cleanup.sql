-- PROPUESTA SOLAMENTE. NO EJECUTAR EN PRODUCCIÓN.
-- Purga únicamente claves del limitador con más de 24 horas.
-- No afecta a sesiones, perfiles, memorias, conversaciones ni visitas.
DELETE FROM session_creation_limits
WHERE window_start < unixepoch() - 86400;
