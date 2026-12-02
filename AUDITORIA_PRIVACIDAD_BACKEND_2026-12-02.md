# Katia AI — Auditoría técnica de privacidad del backend
**Fecha:** 2026-12-02  
**Rama:** `web-quality/phase-1-audit`  
**Alcance:** lectura de Workers desplegados y consultas SQL agregadas de solo lectura. No se modificó producción.

## Resumen ejecutivo
Se revisaron los Workers desplegados `katia-visitor`, `katia-memory` y `katia-admin`, su configuración de bindings y la estructura de la base D1 compartida.

Hallazgos principales:
1. Los Workers de visitantes y memoria usan la misma base D1.
2. El registro de visitantes no tiene endpoint de eliminación para el visitante ni limpieza automática visible en el código revisado.
3. El Worker de memoria permite borrado lógico de recuerdos, pero no eliminación completa de cuenta/datos.
4. Las sesiones de memoria se crean con vencimiento de 365 días.
5. El panel administrativo consultado es de lectura: muestra estadísticas y registros, pero no implementa borrado.
6. D1 ofrece recuperación automática Time Travel; la ventana depende del plan Cloudflare (7 días Free / 30 días Paid, según la documentación vigente consultada). No se verificó el plan de esta cuenta.

## 1. Workers y base de datos
- `katia-visitor` tiene un binding D1 llamado `DB`.
- `katia-memory` tiene un binding D1 llamado `KATIA_MEMORY_DB`.
- Ambos bindings apuntan a la misma base D1.
- La base contiene tablas para visitantes/visitas, perfiles/sesiones/memorias, conversaciones, preferencias y auditoría.
- No se encontraron triggers ni vistas en `sqlite_master` durante la consulta de solo lectura.

## 2. Registro de visitantes
El Worker `katia-visitor` acepta únicamente eventos `entry`, `heartbeat` y `exit` en `/api/visit`.

En `entry`:
- Exige nombre visible de 2 a 60 caracteres.
- Exige aceptación de la versión de consentimiento `visitor-privacy-1`.
- Inserta/actualiza perfil de visitante y crea la visita si no existe.

En `heartbeat` y `exit`:
- Actualiza las marcas de actividad/salida de la visita y del perfil.

No se encontró:
- Endpoint GET para que el visitante consulte sus datos.
- Endpoint DELETE para eliminar perfil o visitas.
- TTL, cron, job o rutina de limpieza en el código del Worker.
- Trigger SQL de expiración/limpieza.

Consulta agregada realizada el 2026-12-02:
- 6 filas en `site_visitors`.
- 40 filas en `site_visits`.
- No se consultaron ni copiaron nombres ni otros valores personales.

## 3. Memoria remota
El Worker `katia-memory`:
- Crea perfiles y sesiones mediante `POST /v1/session`.
- Guarda el hash SHA-256 del token, no el token en texto plano.
- Configura `expires_at` a 365 días desde la creación.
- Permite leer hasta 100 memorias activas.
- Permite crear memorias.
- Permite marcar una memoria o todas las memorias de un usuario con `deleted_at`.
- Registra eventos de auditoría.

Limitaciones:
- El borrado implementado es lógico (`UPDATE ... SET deleted_at`), no un borrado físico.
- No hay endpoint para eliminar el perfil completo, preferencias, conversaciones, eventos de auditoría y todas las sesiones.
- No se encontró endpoint para revocar una sesión individual.
- No se encontró rutina de limpieza para sesiones expiradas, límites de creación o eventos de auditoría.

Consulta agregada realizada el 2026-12-02:
- 0 filas en `user_profiles`.
- 0 filas en `user_sessions`.
- 0 filas en `user_memories`.
- 0 filas en `conversation_sessions`.
- 0 filas en `conversation_messages`.
- 0 filas en `memory_audit_events`.
- 0 filas en `session_creation_limits`.

Estas cifras describen el instante de la consulta, no garantizan que sigan iguales.

## 4. Panel administrativo
El Worker `katia-admin` contiene autenticación con contraseña y TOTP, cookie de sesión HttpOnly/Secure/SameSite=Strict y rutas de consulta para:
- Resumen de perfiles, sesiones, conversaciones, memorias y visitas.
- Listado de visitas con nombre visible y datos técnicos.
- Listado de perfiles con ID parcial.

Después de la autenticación, el código limita las rutas protegidas a solicitudes GET. No se encontró función de borrado o modificación de registros en ese panel.

La revisión del código no equivale a una prueba de penetración ni confirma el estado actual de inscripción TOTP o configuración de secretos.

## 5. Copias e historial de recuperación D1
La base informa `version: production`. Cloudflare documenta D1 Time Travel como recuperación automática a un punto anterior, sin activación manual:
- Workers Free: ventana de 7 días.
- Workers Paid: ventana de 30 días.

La cuenta/plan concreto no se verificó. Por eso, la política no debe afirmar un plazo único hasta confirmar el plan. El borrado de la base activa no implica necesariamente que el dato deje de estar disponible inmediatamente en el historial de recuperación.

Documentación consultada:
- https://developers.cloudflare.com/d1/reference/time-travel/
- https://developers.cloudflare.com/d1/platform/limits/

## 6. Riesgos y prioridades recomendadas
### Prioridad alta
1. Definir plazo de conservación para visitantes y visitas.
2. Implementar un procedimiento autenticado para que una persona solicite acceso/corrección/eliminación de su registro.
3. Definir cómo se purgarán físicamente registros y cómo se tratarán los historiales de recuperación de D1.
4. Diseñar un procedimiento de eliminación completa para memoria remota, incluyendo perfil, sesiones, memorias, preferencias, conversaciones y auditoría, respetando las necesidades de seguridad y las obligaciones aplicables.
5. Actualizar el aviso de consentimiento para explicar identificadores y latidos periódicos.

### Prioridad media
6. Definir limpieza de sesiones expiradas, límites de creación y auditoría.
7. Revisar minimización de datos: evaluar si se necesita guardar modelo exacto del dispositivo, navegador y nombre visible.
8. Confirmar condiciones de tratamiento y retención aplicables en Groq y Google Gemini desde sus cuentas/configuraciones.

## 7. Estado de cambios
- Solo lectura sobre Cloudflare.
- No se ejecutaron INSERT, UPDATE, DELETE, migraciones, despliegues ni cambios de configuración.
- Se actualizó el borrador interno `POLITICA_PRIVACIDAD_BORRADOR.md` en esta rama de auditoría.
- Producción permanece sin cambios por esta auditoría.



## Mapa de datos del frontend y recomendaciones (2026-12-02)

La inspección de la rama `web-quality/phase-1-audit` identificó persistencia local de historial, memorias, diario, gustos, nombre visible, preferencia de proveedor, voz, token de sesión remota y un campo de almacenamiento denominado `katia_gemini_key_4`. También se conserva un identificador persistente de visitante. No se verificó si el campo de clave Gemini contiene actualmente un secreto válido.

El chat prepara los últimos 20 mensajes y un contexto que puede incorporar hasta 15 memorias, 15 gustos y 10 entradas de diario; el contexto se limita a 30.000 caracteres antes de enviarse al Worker Brain. La memoria remota se sincroniza con el Worker de memoria usando un token guardado en localStorage. Office Studio puede enviar texto extraído de documentos al Worker (límite frontend observado: 50.000 caracteres). El registro de visitantes recibe identificadores, nombre visible y metadatos técnicos del dispositivo/navegador, con heartbeat aproximado de 25 segundos. En el código inspeccionado, el endpoint de visitas no recibe el historial de chat.

**Prioridades:** verificar y retirar secretos de proveedor del navegador; ofrecer borrado local y remoto comprensible; minimizar el contexto personal enviado; explicar el procesamiento por proveedores externos; solicitar confirmación clara antes del envío de documentos; revisar minimización de metadatos y frecuencia de heartbeat.

**Límites:** análisis estático del frontend, sin captura de tráfico, sin verificación del contenido de la clave Gemini y sin revisión de retención contractual/configurada en los proveedores. No se modificaron código, producción, Workers ni bases de datos.


**Aclaración de verificación:** se buscó cada referencia a `STORAGE.apiKey` y `katia_gemini_key_4` en el `index.html` completo de esta rama. La cadena solo aparece en la declaración del objeto `STORAGE`; no se encontró lectura ni escritura de ese campo en el frontend revisado. Por tanto, se clasifica como clave heredada declarada pero aparentemente sin uso en este archivo, no como prueba de que una clave real esté almacenada. Queda pendiente revisar los demás scripts y versiones antiguas antes de eliminar la constante.
