-- PROPUESTA SOLAMENTE. NO EJECUTAR EN PRODUCCIÓN.
-- Purga filas del limitador de sesiones con más de dos horas.
-- No elimina perfiles, sesiones, memorias, conversaciones ni visitas.
DELETE FROM session_creation_limits
WHERE window_start < unixepoch() - 7200;
