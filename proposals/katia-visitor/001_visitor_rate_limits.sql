-- Katia Visitor Worker: rate limiting por IP hasheada.
-- Aplicar manualmente a la base D1 vinculada al Worker ANTES de desplegar worker.js.
-- No guarda IP en texto plano. La fila se actualiza en ventanas fijas de 60 segundos.
CREATE TABLE IF NOT EXISTS visitor_rate_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL CHECK (attempts >= 1)
);
