// Propuesta aislada para katia-memory. No está integrada ni desplegada.
// Requiere KATIA_MEMORY_RATE_LIMIT_SECRET, exclusivo de este Worker (>= 32 bytes).
const WINDOW_SECONDS = 60 * 60;
const MAX_ATTEMPTS = 10;
const RATE_KEY_CONTEXT = "katia-memory-session-rate:v1:";
async function hmacSha256Hex(secret, value) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return [...new Uint8Array(signature)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}
/** La IP solo se usa en memoria para calcular HMAC; nunca se persiste en claro. */
export async function checkSessionCreationLimit(request, env, db) {
  const secret = env.KATIA_MEMORY_RATE_LIMIT_SECRET;
  if (typeof secret !== "string" || new TextEncoder().encode(secret).byteLength < 32) throw new Error("RATE_LIMIT_SECRET_NOT_CONFIGURED");
  const ip = request.headers.get("CF-Connecting-IP");
  if (typeof ip !== "string" || !ip.trim()) throw new Error("CLIENT_IP_UNAVAILABLE");
  const ipHash = await hmacSha256Hex(secret, RATE_KEY_CONTEXT + ip.trim());
  const sql = [
    "INSERT INTO session_creation_limits (ip_hash, window_start, attempts)",
    "VALUES (?, unixepoch(), 1)",
    "ON CONFLICT(ip_hash) DO UPDATE SET",
    "attempts = CASE WHEN session_creation_limits.window_start <= unixepoch() - ? THEN 1 ELSE MIN(session_creation_limits.attempts + 1, ?) END,",
    "window_start = CASE WHEN session_creation_limits.window_start <= unixepoch() - ? THEN unixepoch() ELSE session_creation_limits.window_start END",
    "RETURNING attempts, window_start"
  ].join(" ");
  const result = await db.prepare(sql).bind(ipHash, WINDOW_SECONDS, MAX_ATTEMPTS + 1, WINDOW_SECONDS).first();
  const attempts = Number(result?.attempts), windowStart = Number(result?.window_start);
  if (!Number.isInteger(attempts) || attempts < 1 || !Number.isInteger(windowStart) || windowStart < 1) throw new Error("RATE_LIMIT_RESULT_INVALID");
  const retryAfter = Math.max(1, windowStart + WINDOW_SECONDS - Math.floor(Date.now() / 1000));
  return { allowed: attempts <= MAX_ATTEMPTS, attempts, retryAfter };
}
// Llamar desde un handler scheduled diario; no borra sesiones ni perfiles.
export async function purgeOldRateLimitRows(db) {
  return db.prepare("DELETE FROM session_creation_limits WHERE window_start < unixepoch() - 86400").run();
}
