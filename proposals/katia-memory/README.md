# Propuesta: limitador atómico de creación de sesiones

**Estado:** propuesta aislada; no integrada en el Worker activo y no desplegada.

## Hallazgo confirmado

El Worker desplegado katia-memory calcula actualmente SHA-256(CF-Connecting-IP), hace un UPSERT y luego un SELECT separado para consultar los intentos. Esto presenta dos problemas:

- El hash simple no usa un secreto y permite correlación/precomputación si se conoce el espacio de direcciones.
- El SELECT separado puede observar un contador distinto bajo concurrencia; la decisión no queda ligada al incremento hecho por esa misma petición.

La tabla existente session_creation_limits admite una clave hexadecimal de 64 caracteres, por lo que puede reutilizarse sin migración.

## Cambio propuesto

1. Calcular HMAC-SHA-256 de la IP con un secreto dedicado KATIA_MEMORY_RATE_LIMIT_SECRET (mínimo 32 caracteres).
2. Fallar de forma cerrada si falta el secreto o no llega CF-Connecting-IP; responder 503 genérico, sin crear sesión.
3. Usar un único INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING attempts.
4. Mantener el umbral actual: 10 intentos permitidos por IP por ventana fija de 1 hora; desde el intento 11 se devuelve 429.
5. Saturar el contador en 11 para evitar incrementos innecesarios durante el bloqueo.
6. Limpiar filas antiguas mediante un trigger programado diario. La propuesta incluye la función, pero no configura un Cron Trigger.
7. No registrar ni almacenar la IP en claro. El secreto debe ser exclusivo de este Worker.

## Integración sugerida

En POST /v1/session, sustituir el bloque actual de SHA-256 + UPSERT + SELECT por:

    const rate = await checkSessionCreationLimit(request, env, env[DB]);
    if (!rate.allowed) return json({ error: "RATE_LIMITED" }, 429, headers);

Importar la función desde el módulo propuesto. En el catch, mapear RATE_LIMIT_SECRET_NOT_CONFIGURED, CLIENT_IP_UNAVAILABLE y errores D1 a una respuesta 503 sin exponer detalles internos.

Añadir un handler scheduled que llame a purgeOldRateLimitRows(env[DB]); configurar el Cron Trigger por separado solo después de aprobar y probar el cambio.

## Pruebas requeridas antes de integrar

- 1.º y 10.º intento permitidos; 11.º y siguientes bloqueados.
- Dos peticiones concurrentes en el límite no deben conseguir ambas un permiso adicional.
- Una ventana vencida reinicia el contador a 1.
- IP distintas generan claves distintas; misma IP y mismo secreto producen la misma clave.
- Rotar el secreto produce claves nuevas; documentar que las filas antiguas se eliminan con la limpieza.
- Secreto ausente/corto, IP ausente y fallo D1: no se crea perfil ni sesión.
- Verificar respuesta 429 y 503 sin filtrar IP, hash ni secretos.
- Verificar limpieza de filas antiguas sin tocar otras tablas.

## Validación realizada

- La sentencia SQL UPSERT ... RETURNING se ejecutó localmente con SQLite 3.46.1 y devolvió el contador actualizado.
- El esquema real de session_creation_limits fue leído en modo consulta: ip_hash TEXT PRIMARY KEY, window_start INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, CHECK(length(ip_hash)=64).
- No se aplicaron consultas de escritura, migraciones, cambios de secretos, despliegues ni cambios de configuración en Cloudflare.

**Importante:** la prueba local de SQLite no sustituye una prueba de integración con D1 en un entorno aislado. La documentación oficial de D1 confirma el patrón RETURNING con .first(); aun así, falta una prueba de integración en una base D1 aislada antes de integrar.
