# Katia Brain — propuesta de límites de cuerpo y rate limiting

**Estado:** propuesta estática; no integrada ni desplegada.  
**Worker:** `katia-braine`.  
**Producción:** sin cambios.

## Hallazgos confirmados en el código desplegado

### 1. El límite lógico de JSON llega después de leer el cuerpo completo

`readJson(request, maxBytes)`:
1. Convierte `Content-Length` a número y rechaza si supera el límite.
2. Ejecuta `await request.text()`.
3. Mide el tamaño en bytes después de haber consumido todo el cuerpo.
4. Parsea JSON.

Cuando falta `Content-Length`, es incorrecto o no representa el tamaño real, el Worker puede consumir el cuerpo completo antes de rechazarlo. El límite actual de 300 KB en chat (y límites menores en rutas específicas) no es un límite real de memoria durante la lectura.

### 2. Chat y Tutor consumen el cuerpo antes del rate limit

- `POST /`: parsea el JSON y después llama a `checkRateLimit(..., "katia-chat")`.
- `POST /tutor`: parsea y valida el cuerpo/operación y después llama a `checkRateLimit(..., "katia-tutor")`.
- `POST /malvada/auth`: aplica rate limit antes de leer el cuerpo; conservar este orden.
- Video: las rutas comprueban primero los bindings y actualmente responden 503 cuando faltan controles requeridos. Si se habilitan, el límite por IP debe ejecutarse antes de leer el cuerpo y antes de la llamada externa.

### 3. IP ausente y error del limitador no se distinguen del límite alcanzado

`checkRateLimit` usa `CF-Connecting-IP || "unknown"`. Si falta la IP, todas esas solicitudes comparten la misma clave. Además, cuando falta el binding o falla la llamada al limitador devuelve `configured:false, allowed:false`, pero los handlers de chat/Tutor responden 429 como si el usuario hubiera excedido el límite.

## Cambio propuesto: lectura incremental

Sustituir `readJson` por una lectura acotada del stream. El helper conserva los errores `BODY_TOO_LARGE` y `INVALID_JSON`, añade validación de Content-Length y no almacena el cuerpo completo antes de comprobar el límite.

```js
async function readJson(request, maxBytes = CONFIG.maxBodyBytes) {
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
```

El helper debe integrarse con los límites específicos ya existentes: 300 KB para el endpoint de chat, 60 KB para Tutor, 12 KB para autenticación privada y 20 KB para generación de video. No aumentar esos límites sin necesidad.

## Cambio propuesto: rate limit antes del parseo

### Helper

```js
async function checkRateLimit(env, bindingName, request, bucket) {
  const limiter = env[bindingName];
  if (!limiter || typeof limiter.limit !== "function") {
    return { configured: false, allowed: false };
  }

  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip || !ip.trim()) {
    return { configured: false, allowed: false };
  }

  try {
    const result = await limiter.limit({ key: bucket + ":" + ip.trim() });
    return { configured: true, allowed: result?.success === true };
  } catch {
    return { configured: false, allowed: false };
  }
}
```

### Orden sugerido para chat y Tutor

1. Verificar método HTTP.
2. Consultar rate limit por IP/ruta.
3. Si el binding falta, la IP falta o el servicio falla, responder 503 genérico (`RATE_LIMIT_UNAVAILABLE`).
4. Si el límite se alcanzó, responder 429 (`RATE_LIMITED`).
5. Solo entonces leer y parsear el cuerpo.
6. Validar operación/campos y llamar al proveedor.

El límite debe ejecutarse antes de `readJson`, pero después de validar que el método y la ruta son los esperados. `/malvada/auth` ya sigue el orden correcto y debe conservarse.

Para video, si en el futuro se configuran todos los controles requeridos, aplicar el límite IP antes de leer el JSON y antes de verificar Turnstile. Mantener las rutas desactivadas mientras falte cualquier binding de seguridad.

## Pruebas obligatorias en staging

- Cuerpo dentro del límite, exactamente en el límite y un byte por encima.
- Cuerpo fragmentado/chunked sin Content-Length y cuerpo con Content-Length incorrecto.
- Content-Length no numérico, negativo o exagerado.
- UTF-8 inválido, JSON malformado y cuerpo vacío.
- Confirmar cancelación del stream cuando excede el máximo.
- Binding de rate limit ausente, error del servicio e IP ausente: 503, sin procesar JSON ni llamar proveedores.
- Límite alcanzado: 429.
- Verificar que chat/Tutor limitan antes de parsear; autenticación mantiene su orden actual.
- Verificar que las claves/buckets de chat, Tutor y autenticación siguen separados.
- Pruebas funcionales con respuestas de Groq/Gemini y errores controlados, sin exponer cuerpos de proveedor.
- Confirmar que el límite no bloquea indebidamente redes compartidas.

## Otras observaciones

- Las rutas de video están actualmente cerradas con 503 cuando faltan bindings/secretos requeridos; no habilitarlas como parte de esta mejora.
- Los resultados de búsqueda limitan título y contenido, pero la URL se copia como cadena sin validar explícitamente esquema HTTPS ni longitud. Endurecer enlaces externos en una tarea separada.
- La existencia de un rate limiter no autentica a los clientes; CORS tampoco es autenticación.

## Decisión

No se modifica el Worker desplegado ni se publica esta propuesta en producción. El Worker no tiene un entorno funcional aislado disponible para pruebas dinámicas. La integración requiere una fuente de código mantenible, un Worker de staging con bindings propios y pruebas de regresión antes de cualquier autorización de despliegue.


## Validación local de la propuesta

- `proposals/katia-braine/read-json-stream.js` contiene el helper separado para revisión.
- Pasó `node --check` y pruebas smoke locales para JSON válido, cuerpo mayor al límite, JSON malformado y Content-Length no numérico.
- No se probó todavía la cancelación de stream en el runtime real de Workers ni la integración con los handlers existentes.
