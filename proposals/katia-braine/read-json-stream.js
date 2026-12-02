// Helper de propuesta para katia-braine. No integrado ni desplegado.
export async function readJsonBounded(request, maxBytes = 300000) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new Error("INVALID_BODY_LIMIT");
  }

  const declared = request.headers.get("Content-Length");
  if (declared !== null) {
    if (!/^\\d+$/.test(declared)) throw new Error("INVALID_CONTENT_LENGTH");
    if (Number(declared) > maxBytes) throw new Error("BODY_TOO_LARGE");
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
        await reader.cancel().catch(() => {});
        throw new Error("BODY_TOO_LARGE");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error?.message === "BODY_TOO_LARGE") throw error;
    throw new Error("BODY_READ_FAILED");
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return JSON.parse(source);
  } catch {
    throw new Error("INVALID_JSON");
  }
}
