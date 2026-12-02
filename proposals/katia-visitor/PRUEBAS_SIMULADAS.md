# Resultados de pruebas simuladas — katia-visitor

Fecha: 2026-12-02
Versión probada: propuesta de `worker.js` en esta rama.
Entorno: ejecución aislada del handler con mocks de Response, URL, TextEncoder/TextDecoder, Web Crypto y D1. No se llamó al Worker desplegado ni a la base D1 real.

## Resultados

| Caso | Resultado esperado | Resultado observado |
|---|---:|---:|
| Registro `entry` válido | 200 | 200 |
| `heartbeat` válido | 200 | 200 |
| `exit` válido | 200 | 200 |
| Consentimiento rechazado | 400 | 400 |
| UUID inválido | 400 | 400 |
| Ruta desconocida | 404 | 404 |
| D1 no configurada | 503 | 503 |
| Cuerpo superior a 8 KiB | 413 | 413 |
| Origen externo | 403 | 403 |
| Preflight OPTIONS | 204 | 204 |
| Método GET | 405 | 405 |
| Solicitud número 121 en la misma ventana | 429 | 429 |

También se comprobó que el código puede compilarse como módulo después de adaptar `export default` al cargador de pruebas. No se registraron errores internos en los casos simulados.

## Qué no demuestran estas pruebas

- La migración y el UPSERT del limitador se ejecutaron además en una base SQLite local temporal: ambos pasaron. Esto no sustituye la prueba contra D1 real.
- No prueban latencia, concurrencia, límites de cuenta ni comportamiento real de Cloudflare.
- No sustituyen pruebas de integración desde el frontend real.
- El límite de 120/minuto se aplica por IP hasheada y puede afectar a grupos grandes detrás de una misma red; se debe observar en staging.
- La limpieza de hashes expirados es oportunista al registrar nuevas entradas; no garantiza purga a una hora exacta.

## Estado

**Pruebas unitarias simuladas: aprobadas.**
**Staging con D1 aislada: pendiente.**
**Producción: sin cambios.**
