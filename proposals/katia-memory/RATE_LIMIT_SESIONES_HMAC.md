# Propuesta aislada — rate limit de creación de sesiones

**Estado:** propuesta; no desplegada.  
**Worker:** `katia-memory`. **Rama:** `web-quality/phase-1-audit`.  
**Producción:** sin cambios.

## Hallazgo
`POST /v1/session` calcula SHA-256 simple de `CF-Connecting-IP`, ejecuta un UPSERT y luego un SELECT separado. La tabla `session_creation_limits` ya existe y admite claves hexadecimales de 64 caracteres; no requiere migración.

## Solución propuesta
El módulo `rate-limit.js` implementa HMAC-SHA-256 con secreto exclusivo `KATIA_MEMORY_RATE_LIMIT_SECRET` (mínimo 32 bytes), contexto `katia-memory-session-rate:v1:`, fallo cerrado si falta secreto/IP, y UPSERT + RETURNING de contador y ventana en una operación. Mantiene el límite actual de 10 intentos permitidos por IP y hora; desde el 11 bloquea y satura el contador en 11. Devuelve el tiempo restante para `Retry-After`.

El HMAC es seudonimización, no anonimización. La IP no se persiste en claro ni debe aparecer en logs.

## Limpieza
`cleanup.sql` elimina únicamente claves del limitador con más de 24 horas. Se propone un Cron Trigger diario que invoque `purgeOldRateLimitRows`; no se configura hasta aprobar y probar el cambio. No elimina sesiones, perfiles, memorias, conversaciones ni visitas.

## Integración sugerida
En `POST /v1/session`, reemplazar SHA-256 + UPSERT + SELECT por `checkSessionCreationLimit(request, env, env[DB])`. Si `allowed` es falso, responder 429 con `Retry-After`. Traducir errores de secreto, IP o D1 a 503 genérico sin filtrar detalles. Añadir el handler programado solo en staging y después de aprobar la integración.

## Pruebas requeridas
1. Intentos 1–10 permitidos; 11 y siguientes bloqueados.
2. Peticiones concurrentes alrededor del límite.
3. Reinicio de ventana al cumplirse una hora.
4. IP distinta y redes compartidas/NAT.
5. Secreto ausente/corto, IP ausente y fallo D1: no crear perfil ni sesión.
6. Rotación del secreto y purga de claves antiguas.
7. Respuestas 429/503 y ausencia de IP, HMAC y secreto en logs.
8. Confirmar compatibilidad `RETURNING` con D1 real, latencia y coste.

## Limitación de entorno
La cuenta muestra `katia-db` y `katia-skills-registry`; no se identificó una D1 aislada para memoria. `katia-security-lab-memory` devuelve 404 antes de las rutas y no tiene bindings configurados. Por tanto, no puede usarse para probar el flujo real.

La validación local de SQLite/Node no sustituye staging real con D1. No se ejecutaron escrituras, migraciones ni cambios de configuración en Cloudflare.

**Decisión:** no aprobar despliegue hasta disponer de Worker/D1 aislados, completar las pruebas y recibir autorización expresa.
