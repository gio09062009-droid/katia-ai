# Plan de pruebas — propuesta katia-visitor

Fecha de revisión: 2026-12-02  
Versión: propuesta HMAC + UPSERT `RETURNING` en esta rama.  
Entorno: pendiente de ejecución con el código revisado y una D1 aislada de staging.

## Matriz de pruebas requerida

| Caso | Resultado esperado |
|---|---|
| Registro `entry` válido, Secret configurado y migración aplicada | 200 |
| `heartbeat` válido | 200 |
| `exit` válido | 200 |
| Consentimiento rechazado | 400 |
| UUID inválido | 400 |
| Ruta desconocida | 404 |
| D1 no configurada | 503 |
| Secret ausente o menor a 32 caracteres | 503; no insertar visita |
| Cuerpo superior a 8 KiB | 413 |
| JSON malformado, vacío o array | 400 |
| Origen externo | 403 |
| Preflight OPTIONS | 204 |
| Método GET | 405 |
| Solicitud 121 en la misma ventana (si las primeras 120 se aceptaron) | 429 |
| Ventana expirada | contador vuelve a 1 |
| Misma IP y mismo Secret | mismo HMAC |
| Misma IP y Secret diferente | HMAC diferente |
| D1 sin tabla `visitor_rate_limits` | 500 controlado; no guardar evento |
| Muchas personas desde IP compartida | observar falsos positivos y ajustar umbral |
| POST sin Origin | endpoint sigue siendo invocable; CORS no equivale a autenticación |

## Comprobaciones de privacidad
- Confirmar que no se guarda la IP en claro.
- Confirmar que no se guarda un SHA-256 simple de la IP.
- Confirmar que el Secret nunca aparece en respuestas ni logs.
- Confirmar que el HMAC no se registra fuera de la tabla de limitación.
- Confirmar que la limpieza de filas antiguas ocurre y que no se presenta como una política de retención de visitantes.

## Estado de validación
- Revisión estática del código: realizada.
- Ejecución local de la versión actualizada: pendiente.
- Prueba de migración y UPSERT contra SQLite/D1 de staging: pendiente.
- Prueba desde frontend real en staging: pendiente.
- Producción: sin cambios.

## Pruebas locales aisladas realizadas después del refuerzo
- HMAC-SHA-256 con Node: **aprobada** para estabilidad, separación por secreto y rechazo de secreto corto.
- UPSERT `RETURNING` con SQLite: **aprobada** para incremento 1→2, reinicio de ventana expirada e índice de limpieza.

Estas pruebas cubren la primitiva HMAC y la sentencia SQL, no la ejecución completa del Worker. No se afirma que el código completo haya pasado pruebas de integración.
