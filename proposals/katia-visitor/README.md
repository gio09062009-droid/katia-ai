# Propuesta de corrección — katia-visitor
Estado: propuesta aislada, NO desplegada.

## Qué cambia
- Limita el cuerpo de cada solicitud a 8 KiB mediante lectura de stream (no solo el encabezado Content-Length).
- Añade rate limiting de 60 solicitudes por IP hasheada cada 60 segundos.
- No almacena la IP en claro; guarda únicamente un hash SHA-256.
- Limpia hashes cuyo intervalo expiró hace más de 24 horas cuando llega un nuevo evento de entrada.
- Responde 429 con Retry-After cuando supera el límite.
- Mantiene las rutas, nombres de eventos, campos de consentimiento y tablas actuales.
- Conserva CORS limitado al dominio de Katia.
- Devuelve 503 si falta la base D1, sin aceptar solicitudes parcialmente.

## Archivos
- worker.js: propuesta completa para revisión.
- 001_visitor_rate_limits.sql: migración D1 necesaria.

## Orden seguro de despliegue (NO ejecutado)
1. Hacer backup/export de la D1 de visitantes.
2. Aplicar la migración SQL a la D1 `406c4be0-323e-47ff-b6c3-07ea6a9a7f88`.
3. Ejecutar pruebas de integración en un entorno de staging.
4. Confirmar que el frontend sigue enviando los mismos eventos/campos.
5. Solo con autorización expresa, desplegar Worker y verificar health/eventos.
6. Definir por separado retención y borrado de datos. Esta propuesta no afirma que los registros históricos se eliminen.

## Pruebas obligatorias antes de producción
- OPTIONS desde el dominio permitido y POST desde origen ajeno.
- POST sin Origin (el endpoint es público; CORS no equivale a autenticación).
- JSON válido de entry/heartbeat/exit.
- JSON malformado, array, body vacío y body > 8 KiB.
- 60 solicitudes en ventana y la siguiente debe devolver 429.
- Cambio de ventana tras 60 segundos.
- D1 ausente y fallo de D1.
- Visitante que vuelve con nuevo visitId.
- Verificar que el Worker no guarda la IP original.

## Limitaciones conocidas
- La limitación por IP puede afectar redes compartidas si muchos visitantes usan la misma conexión.
- El hash de IP sigue siendo un identificador seudonimizado. La limpieza oportunista ocurre en nuevos eventos de entrada; si no llegan nuevas entradas, no existe un cron que garantice una purga puntual. Para producción se recomienda un Scheduled Worker o tarea de mantenimiento.
- La propuesta no incorpora eliminación de perfiles/visitas: eso requiere un flujo de verificación del titular y cambios coordinados con el frontend.
- No se cambió el consentimiento ni se redactaron avisos legales.
