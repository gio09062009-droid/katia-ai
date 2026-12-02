# Katia Memory — propuesta aislada de rate limiting

**Estado:** propuesta; no integrada en el Worker activo y no desplegada.

## Archivos
- `rate-limit.js`: helper HMAC-SHA-256 y UPSERT + RETURNING atómico.
- `cleanup.sql`: SQL de purga de filas antiguas del limitador.
- `RATE_LIMIT_SESIONES_HMAC.md`: hallazgo, diseño, integración y plan de pruebas.

## Hallazgo confirmado
`POST /v1/session` usa SHA-256 simple de `CF-Connecting-IP`, hace un UPSERT y luego un SELECT separado. La tabla existente contiene `ip_hash TEXT PRIMARY KEY`, `window_start INTEGER NOT NULL`, `attempts INTEGER NOT NULL DEFAULT 0` y `CHECK(length(ip_hash)=64)`. No requiere migración.

## Diseño propuesto
1. HMAC-SHA-256 con secreto exclusivo `KATIA_MEMORY_RATE_LIMIT_SECRET` de al menos 32 bytes.
2. Contexto HMAC `katia-memory-session-rate:v1:`.
3. Fallar cerrado si falta el secreto o `CF-Connecting-IP`.
4. Un UPSERT + RETURNING devuelve contador y ventana en la misma operación.
5. 10 intentos permitidos por IP en ventana de una hora; desde el 11 se bloquea. Contador saturado en 11.
6. Purga diaria de filas del limitador con más de 24 horas.
7. La IP no se almacena en claro. HMAC es seudonimización, no anonimización.

## Entorno de pruebas
La cuenta tiene `katia-db` y `katia-skills-registry`; no se identificó una D1 aislada para memoria. `katia-security-lab-memory` devuelve 404 antes de las rutas y no tiene bindings configurados. No sirve para probar la integración real.

La validación local de SQLite/Node no sustituye una prueba real con D1. Hace falta crear o autorizar un Worker y una D1 de staging separados antes de integrar.

## Pruebas obligatorias
- Intentos 1–10 permitidos; 11 y siguientes bloqueados.
- Concurrencia en el límite sin permisos adicionales.
- Ventana vencida reinicia contador.
- IPs distintas y redes compartidas.
- Secreto ausente/corto, IP ausente y fallo D1 no crean sesión.
- Rotación del secreto y purga de filas antiguas.
- Respuestas 429/503 sin filtrar IP, hash ni secreto.
- Verificar logs, latencia y coste.

**No ejecutar `cleanup.sql` ni integrar el módulo en producción sin pruebas, revisión y autorización expresa.**
