// Propuesta aislada para Katia Brain. No está integrada ni desplegada.
export async function readJsonLimited(request, maxBytes = 300_000) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new TypeError("INVALID_BODY_LIMIT");
  }

  const declaredLength = request.headers.get("Content-Length");
  if (declaredLength !== null) {
    if (!/^(0|[1-9]\d*)$/.test(declaredLength)) {
      throw new Error("INVALID_CONTENT_LENGTH");
    }
    const declared = Number(declaredLength);
    if (!Number.isSafeInteger(declared) || declared > maxBytes) {
      throw new Error("BODY_TOO_LARGE");
    }
  }

  const reader = request.body?.getReader();
  if (!reader) throw new Error("INVALID_JSON");

  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        try { await reader.cancel(); } catch {}
        throw new Error("BODY_TOO_LARGE");
      }
      chunks.push(value);
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new Error("INVALID_JSON");
  }
}
