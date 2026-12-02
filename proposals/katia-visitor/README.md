# Propuesta de corrección — katia-visitor
Estado: propuesta aislada, NO desplegada.

## Qué cambia
- Limita el cuerpo de cada solicitud a 8 KiB mediante lectura de stream (no solo el encabezado Content-Length).
- Añade rate limiting de 120 solicitudes por IP en una ventana fija de 60 segundos.
- Deriva el identificador de IP con HMAC-SHA-256 y una clave secreta del Worker; no guarda la IP ni un SHA-256 simple.
- Exige el Secret `RATE_LIMIT_SECRET` (mínimo 32 caracteres) y falla de forma cerrada con 503 si no está configurado.
- Usa un único UPSERT SQL con `RETURNING attempts` para reducir la ventana de carrera entre incremento y lectura.
- Limpia hashes cuyo intervalo expiró hace más de 24 horas cuando llega un nuevo evento de entrada.
- Responde 429 con Retry-After cuando supera el límite.
- Mantiene las rutas, nombres de eventos, campos de consentimiento y tablas actuales.
- Mantiene CORS limitado al dominio de Katia. CORS no es autenticación: clientes fuera del navegador aún pueden llamar al endpoint.
- Devuelve 503 si falta la base D1, sin aceptar solicitudes parcialmente.

## Archivos
- `worker.js`: propuesta completa para revisión.
- `001_visitor_rate_limits.sql`: migración D1 necesaria.

## Configuración requerida (NO ejecutada)
1. Crear un secreto aleatorio de al menos 32 caracteres, sin reutilizar contraseñas.
2. Configurarlo en Cloudflare como Secret del Worker con nombre exacto `RATE_LIMIT_SECRET`.
3. No pegar el secreto en GitHub, HTML, chats, logs ni variables públicas.
4. Aplicar la migración D1 solo después de backup/export y en staging primero.

## Orden seguro de despliegue (NO ejecutado)
1. Hacer backup/export de la D1 de visitantes.
2. Crear el Secret `RATE_LIMIT_SECRET` en el Worker de staging.
3. Aplicar la migración SQL a una D1 aislada de staging, no a la base productiva.
4. Ejecutar pruebas de integración en staging.
5. Confirmar que el frontend sigue enviando los mismos eventos/campos.
6. Observar falsos positivos con redes compartidas (escuela, familia, Wi-Fi público).
7. Solo con autorización expresa, preparar despliegue y ventana de reversión.
8. Definir por separado retención y borrado de datos. Esta propuesta no elimina registros históricos.

## Pruebas obligatorias antes de producción
- OPTIONS desde el dominio permitido y POST desde origen ajeno.
- POST sin Origin (CORS no bloquea clientes no navegador).
- JSON válido de entry/heartbeat/exit.
- JSON malformado, array, body vacío y body > 8 KiB.
- 120 solicitudes en ventana y la siguiente debe devolver 429.
- Cambio de ventana tras 60 segundos.
- Secret ausente/corto debe devolver 503 sin insertar datos.
- Secret correcto produce HMAC estable; cambio de secreto produce un identificador diferente.
- D1 ausente y fallo de D1.
- Visitante que vuelve con nuevo visitId.
- Confirmar que no se registra la IP original ni el Secret.

## Limitaciones conocidas
- La limitación por IP puede afectar redes compartidas si muchas personas usan la misma conexión.
- Una persona puede evadir un límite por IP cambiando de red; es una barrera básica contra abuso, no autenticación ni defensa DDoS completa.
- El hash HMAC es seudónimo y sigue siendo dato técnico sensible mientras pueda vincularse a una IP usando el secreto.
- La limpieza es oportunista; no garantiza purga puntual. Para producción se recomienda una tarea programada de mantenimiento.
- D1 recibe una escritura adicional por evento para el contador; medir impacto en staging.
- La propuesta no incorpora eliminación de perfiles/visitas: eso requiere un flujo de verificación del titular y cambios coordinados con el frontend.
- No se cambió el consentimiento ni se redactaron avisos legales.

## Validación local adicional
- HMAC-SHA-256: prueba aislada con Node aprobada (estabilidad con misma clave, separación con clave distinta y rechazo de clave corta).
- UPSERT con `RETURNING`: prueba aislada con SQLite aprobada (incrementa el contador y reinicia ventana expirada).
- El Worker completo, la migración y la integración con Cloudflare D1 siguen pendientes de staging.
