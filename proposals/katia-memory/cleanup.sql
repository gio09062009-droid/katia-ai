-- Limpieza manual/programada de claves antiguas del rate limiter.
-- Ejecutar únicamente tras aprobación, como tarea programada de mantenimiento.
-- No afecta a perfiles, sesiones, memorias ni auditoría.
DELETE FROM session_creation_limits
WHERE window_start < unixepoch() - 86400;
