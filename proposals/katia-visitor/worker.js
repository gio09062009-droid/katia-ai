const ORIGIN = "https://gio09062009-droid.github.io";
const MAX_BODY_BYTES = 8_192;
const RATE_LIMIT = 120;
const RATE_WINDOW_SECONDS = 60;

const H = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff"
};

const uuid = value =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const clean = (value, maxLength) =>
  typeof value === "string"
    ? value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength)
    : "";

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...H, ...headers }
  });

function getCors(request) {
  const origin = request.headers.get("Origin") || "";
  const headers = {
    "Access-Control-Allow-Origin": ORIGIN,
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400"
  };
  if (origin && origin !== ORIGIN) return null;
  return headers;
}

async function hmacIp(value, secret) {
  if (typeof secret !== "string" || secret.length < 32) {
    throw new Error("RATE_LIMIT_SECRET_MISSING");
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value)
  );

  return [...new Uint8Array(signature)]
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function readJsonBounded(request, maxBytes = MAX_BODY_BYTES) {
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > maxBytes) {
    const error = new Error("BODY_TOO_LARGE");
    error.status = 413;
    throw error;
  }

  if (!request.body) {
    const error = new Error("INVALID_JSON");
    error.status = 400;
    throw error;
  }

  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        const error = new Error("BODY_TOO_LARGE");
        error.status = 413;
        throw error;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const data = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("INVALID_JSON");
    }
    return data;
  } catch {
    const error = new Error("INVALID_JSON");
    error.status = 400;
    throw error;
  }
}

async function isRateLimited(request, env) {
  // HMAC evita que un hash simple de IP pueda comprobarse con diccionarios externos.
  // RATE_LIMIT_SECRET debe configurarse como Secret del Worker (mínimo 32 caracteres).
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = await hmacIp(ip, env.RATE_LIMIT_SECRET);

  // Un único UPSERT con RETURNING evita la lectura separada y reduce carreras.
  const row = await env.DB.prepare(`
    INSERT INTO visitor_rate_limits (ip_hash, window_start, attempts)
    VALUES (?, unixepoch(), 1)
    ON CONFLICT(ip_hash) DO UPDATE SET
      attempts = CASE
        WHEN window_start <= unixepoch() - ? THEN 1
        ELSE attempts + 1
      END,
      window_start = CASE
        WHEN window_start <= unixepoch() - ? THEN unixepoch()
        ELSE window_start
      END
    RETURNING attempts
  `).bind(ipHash, RATE_WINDOW_SECONDS, RATE_WINDOW_SECONDS).first();

  return Number(row?.attempts || 0) > RATE_LIMIT;
}

export default {
  async fetch(request, env) {
    const cors = getCors(request);

    if (!cors) {
      return json({ error: "Origen no autorizado" }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== "POST") {
      return json({ error: "Método no permitido" }, 405, cors);
    }

    if (new URL(request.url).pathname !== "/api/visit") {
      return json({ error: "No encontrado" }, 404, cors);
    }

    if (!env.DB) {
      return json({ error: "Servicio temporalmente no disponible" }, 503, cors);
    }

    if (typeof env.RATE_LIMIT_SECRET !== "string" || env.RATE_LIMIT_SECRET.length < 32) {
      // Fallar de forma cerrada: no procesar eventos sin el limitador configurado.
      return json({ error: "Servicio temporalmente no disponible" }, 503, cors);
    }

    try {
      if (await isRateLimited(request, env)) {
        return json(
          { error: "Demasiadas solicitudes. Intentá de nuevo en un minuto." },
          429,
          { ...cors, "Retry-After": String(RATE_WINDOW_SECONDS) }
        );
      }

      const data = await readJsonBounded(request);
      const { event, visitorId, visitId } = data;

      if (!["entry", "heartbeat", "exit"].includes(event) ||
          !uuid(visitorId) ||
          !uuid(visitId)) {
        return json({ error: "Datos inválidos" }, 400, cors);
      }

      if (event === "entry") {
        // Limpieza oportunista; no sustituye una tarea programada de mantenimiento.
        await env.DB.prepare(
          "DELETE FROM visitor_rate_limits WHERE window_start < unixepoch() - 86400"
        ).run();

        const name = clean(data.displayName, 60);
        if (name.length < 2) {
          return json({ error: "Ingresá un nombre de al menos 2 caracteres" }, 400, cors);
        }

        if (data.consent !== true || data.consentVersion !== "visitor-privacy-1") {
          return json({ error: "Se requiere aceptar el aviso de privacidad" }, 400, cors);
        }

        const exists = await env.DB.prepare(
          "SELECT visit_id FROM site_visits WHERE visit_id = ?"
        ).bind(visitId).first();

        if (!exists) {
          const model = clean(data.deviceModel, 80) || "No disponible";
          const os = clean(data.operatingSystem, 50) || "No disponible";
          const browser = clean(data.browser, 60) || "No disponible";

          await env.DB.batch([
            env.DB.prepare(`
              INSERT INTO site_visitors
                (visitor_id, display_name, visits_count, consent_version, consent_at)
              VALUES (?, ?, 1, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
              ON CONFLICT(visitor_id) DO UPDATE SET
                display_name = excluded.display_name,
                last_seen_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
                visits_count = site_visitors.visits_count + 1,
                consent_version = excluded.consent_version,
                consent_at = excluded.consent_at
            `).bind(visitorId, name, "visitor-privacy-1"),
            env.DB.prepare(`
              INSERT INTO site_visits
                (visit_id, visitor_id, device_model, operating_system, browser)
              VALUES (?, ?, ?, ?, ?)
            `).bind(visitId, visitorId, model, os, browser)
          ]);
        }

        return json({ ok: true }, 200, cors);
      }

      if (event === "heartbeat") {
        await env.DB.prepare(`
          UPDATE site_visits
          SET last_seen_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
          WHERE visit_id = ? AND visitor_id = ? AND exited_at IS NULL
        `).bind(visitId, visitorId).run();

        await env.DB.prepare(`
          UPDATE site_visitors
          SET last_seen_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
          WHERE visitor_id = ?
        `).bind(visitorId).run();
      } else {
        await env.DB.prepare(`
          UPDATE site_visits
          SET exited_at = COALESCE(exited_at, strftime('%Y-%m-%dT%H:%M:%fZ','now')),
              last_seen_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
          WHERE visit_id = ? AND visitor_id = ?
        `).bind(visitId, visitorId).run();

        await env.DB.prepare(`
          UPDATE site_visitors
          SET last_seen_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
          WHERE visitor_id = ?
        `).bind(visitorId).run();
      }

      return json({ ok: true }, 200, cors);
    } catch (error) {
      const message = String(error?.message || "INTERNAL_ERROR");
      if (message === "BODY_TOO_LARGE" || message === "INVALID_JSON") {
        return json(
          { error: message === "BODY_TOO_LARGE" ? "Solicitud demasiado grande" : "JSON inválido" },
          error.status || 400,
          cors
        );
      }

      // No registrar la IP ni el valor de RATE_LIMIT_SECRET en logs.
      console.error("katia-visitor request failed:", message);
      return json({ error: "No se pudo guardar el registro" }, 500, cors);
    }
  }
};
