# Propuesta aislada — rate limit de creación de sesiones

**Estado:** propuesta; no desplegada.  
**Worker afectado:** `katia-memory`.  
**Rama:** `web-quality/phase-1-audit`.  
**Producción:** sin cambios.

## Hallazgo confirmado

El endpoint `POST /v1/session` del Worker activo realiza:
1. SHA-256 simple de `CF-Connecting-IP`.
2. UPSERT del contador en `session_creation_limits`.
3. SELECT separado para consultar `attempts`.
4. Bloqueo cuando el contador supera 10 en una ventana de una hora.

La tabla ya existe y su estructura es compatible con la propuesta:
- `ip_hash TEXT PRIMARY KEY`
- `window_start INTEGER NOT NULL`
- `attempts INTEGER NOT NULL DEFAULT 0`

No se necesita migración de esquema para este cambio.

## Objetivos

- Evitar hashes simples y predecibles de direcciones IP en la tabla.
- Evitar la lectura separada del contador.
- Mantener el comportamiento actual: permitir 10 creaciones por IP en una ventana de una hora y bloquear desde la número 11.
- Limitar el crecimiento de filas antiguas.
- No registrar IPs ni secretos en logs.

## Cambio propuesto

Usar HMAC-SHA-256 con un secreto independiente llamado `KATIA_MEMORY_RATE_LIMIT_SECRET`. No reutilizar secretos de visitante, Brain, administración ni proveedores.

El HMAC es seudonimización, no anonimización. El dato resultante sigue siendo un identificador técnico sensible y requiere retención limitada.

### Helper HMAC

```js
async function hmacHex(secret, value) {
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
```

### Reemplazo propuesto para el bloque de límite

```js
const secret = env.KATIA_MEMORY_RATE_LIMIT_SECRET;
if (typeof secret !== "string" || secret.length < 32) {
  return json({ error: "RATE_LIMIT_NOT_CONFIGURED" }, 503, headers);
}

const ip = request.headers.get("CF-Connecting-IP");
if (!ip || !ip.trim()) {
  return json({ error: "CLIENT_IP_UNAVAILABLE" }, 503, headers);
}

const ipHash = await hmacHex(
  secret,
  "katia-memory-session-rate:v1:" + ip.trim()
);

const limit = await env[DB].prepare(`
  INSERT INTO session_creation_limits(ip_hash, window_start, attempts)
  VALUES(?, unixepoch(), 1)
  ON CONFLICT(ip_hash) DO UPDATE SET
    attempts = CASE
      WHEN session_creation_limits.window_start <= unixepoch() - 3600
        THEN 1
      ELSE session_creation_limits.attempts + 1
    END,
    window_start = CASE
      WHEN session_creation_limits.window_start <= unixepoch() - 3600
        THEN unixepoch()
      ELSE session_creation_limits.window_start
    END
  RETURNING attempts, window_start
`).bind(ipHash).first();

if (!limit) {
  return json({ error: "RATE_LIMIT_UNAVAILABLE" }, 503, headers);
}

if (Number(limit.attempts) > 10) {
  const retryAfter = Math.max(
    1,
    Number(limit.window_start) + 3600 - Math.floor(Date.now() / 1000)
  );
  return json(
    { error: "RATE_LIMITED" },
    429,
    { ...headers, "Retry-After": String(retryAfter) }
  );
}
```

El contador y el valor usado para decidir se devuelven desde una única sentencia. Antes de adoptarlo se debe confirmar el comportamiento de `RETURNING` en una base D1 de staging, nunca en la base de producción.

## Limpieza de filas antiguas

La tabla conserva como máximo una fila por identificador HMAC, por lo que direcciones que dejan de usarse pueden dejar filas antiguas.

Propuesta de limpieza diaria, con Cron Trigger en el Worker solo después de probarlo:

```sql
DELETE FROM session_creation_limits
WHERE window_start < unixepoch() - 7200;
```

No ejecutar esta consulta contra producción como parte de la auditoría. La limpieza afecta únicamente a filas del limitador; no elimina perfiles, sesiones, memorias ni visitas.

## Rotación del secreto

- Al rotar el secreto, los HMAC nuevos serán distintos y las filas antiguas dejarán de coincidir.
- Las filas antiguas se eliminan con la tarea de limpieza.
- Documentar el procedimiento y no reutilizar un secreto anterior.
- No incluir el valor del secreto en repositorios, logs ni documentación.

## Pruebas obligatorias en staging

1. Primer intento: contador 1.
2. Intentos 2 a 10: permitidos.
3. Intento 11: 429 con `Retry-After`.
4. Al cumplir una hora: contador reiniciado a 1.
5. Solicitudes concurrentes alrededor del límite: no más de 10 deben obtener permiso.
6. IP ausente: respuesta cerrada, sin agrupar a todos bajo un valor `unknown`.
7. Secreto ausente o menor a 32 caracteres: 503 sin crear sesiones.
8. Fallo de D1: 503, sin continuar con creación de sesión.
9. IPs diferentes: contadores independientes.
10. Dos solicitudes con la misma IP y mismo secreto: mismo HMAC; distinto secreto: HMAC diferente.
11. Limpieza: solo elimina filas antiguas del limitador.
12. Verificar que los logs no incluyan IP, HMAC ni secreto.

También probar una red compartida: el límite es por IP y puede afectar a varias personas detrás de NAT. Si ocurre, revisar el umbral sin convertirlo en una vía de abuso.

## Decisión de seguridad

No aprobar despliegue todavía. La propuesta requiere staging aislado, pruebas de concurrencia y confirmación de configuración del secreto y Cron Trigger. No se creó ningún secreto, no se ejecutó SQL de escritura y no se modificó el Worker activo.
