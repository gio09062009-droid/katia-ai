-- Katia Visitor Worker: rate limiting por HMAC de IP.
-- Aplicar manualmente a la base D1 vinculada al Worker ANTES de desplegar worker.js.
-- El Worker requiere RATE_LIMIT_SECRET (Secret de Cloudflare, mínimo 32 caracteres).
-- No se guarda IP en claro ni un hash simple verificable por diccionario.
CREATE TABLE IF NOT EXISTS visitor_rate_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL CHECK (attempts >= 1)
);

CREATE INDEX IF NOT EXISTS idx_visitor_rate_limits_window_start
  ON visitor_rate_limits(window_start);
