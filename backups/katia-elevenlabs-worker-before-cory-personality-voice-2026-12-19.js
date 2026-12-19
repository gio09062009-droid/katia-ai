const VOICE_ID = "EKjjzhXSkv0HeCCRc4RG";
const CORY_VOICE_ID = "zPznOcTQ0QoeXXV0vLnb";
const ALLOWED_ORIGIN = "https://gio09062009-droid.github.io";
const MAX_TEXT = 900;

function cors(origin) {
  if (origin !== ALLOWED_ORIGIN) return null;
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  };
}
function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...(headers || {}), "Content-Type": "application/json; charset=utf-8" }
  });
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);
    if (!headers) return json({ ok: false, error: "Origen no autorizado." }, 403);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, configured: Boolean(env.ELEVENLABS_API_KEY) }, 200, headers);
    }
    if (url.pathname !== "/tts" && url.pathname !== "/cory-tts") return json({ ok: false, error: "Ruta no disponible." }, 404, headers);
    if (request.method !== "POST") return json({ ok: false, error: "Utiliza POST." }, 405, headers);
    if (!env.ELEVENLABS_API_KEY) return json({ ok: false, error: "Falta configurar la clave de voz en el servidor." }, 503, headers);
    const limiter = env.CHAT_RATE_LIMITER;
    if (!limiter || typeof limiter.limit !== "function") return json({ ok: false, error: "Protección temporal no disponible." }, 503, headers);
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    try {
      const limit = await limiter.limit({ key: "katia-elevenlabs-tts:" + ip });
      if (!limit?.success) return json({ ok: false, error: "Límite temporal de voz alcanzado. Esperá un momento." }, 429, headers);
    } catch {
      return json({ ok: false, error: "No se pudo comprobar el límite de solicitudes." }, 503, headers);
    }
    let body;
    try {
      const raw = await request.text();
      if (new TextEncoder().encode(raw).byteLength > 6000) return json({ ok: false, error: "Solicitud demasiado grande." }, 413, headers);
      body = JSON.parse(raw);
    } catch {
      return json({ ok: false, error: "JSON inválido." }, 400, headers);
    }
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text || text.length > MAX_TEXT) return json({ ok: false, error: "El texto debe tener entre 1 y 900 caracteres." }, 400, headers);
    let upstream;
    try {
      const selectedVoiceId = url.pathname === "/cory-tts" ? CORY_VOICE_ID : VOICE_ID;
      upstream = await fetch("https://api.elevenlabs.io/v1/text-to-speech/" + selectedVoiceId + "?output_format=mp3_44100_128", {
        method: "POST",
        headers: {
          "xi-api-key": env.ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
          "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: { stability: 0.48, similarity_boost: 0.78, style: 0.22, use_speaker_boost: true }
        }),
        signal: AbortSignal.timeout(30000)
      });
    } catch {
      return json({ ok: false, error: "No se pudo contactar con ElevenLabs." }, 502, headers);
    }
    if (!upstream.ok) {
      let message = "ElevenLabs no pudo generar el audio.";
      try {
        const detail = await upstream.json();
        const candidate = detail?.detail?.message || detail?.detail?.status || detail?.message;
        if (typeof candidate === "string") message = candidate.slice(0, 180);
      } catch {}
      return json({ ok: false, error: message, providerStatus: upstream.status }, upstream.status === 429 ? 429 : 502, headers);
    }
    return new Response(upstream.body, {
      status: 200,
      headers: {
        ...headers,
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
        "Content-Disposition": "inline; filename=" + (url.pathname === "/cory-tts" ? "cory-voice.mp3" : "katya-voice.mp3")
      }
    });
  }
};