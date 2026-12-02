# Katia AI — Punto 17/20: protección antispam y antiabuso
**Fecha:** 2026-12-02  
**Rama documental:** `web-quality/phase-1-audit`  
**Estado:** auditoría técnica completada; correcciones necesarias pendientes de implementación y pruebas.  
**Alcance:** lectura de los Workers activos `katia-visitor` y `katia-braine` desde la API de Cloudflare, además de revisión del frontend y del informe de auditoría. No se enviaron solicitudes de carga, no se modificaron Workers, bindings, D1, producción ni secretos.

## 1. Resultado ejecutivo

La protección antispam **sí es necesaria**. El Worker de visitantes acepta escrituras en D1 sin un limitador de frecuencia propio y parsea el cuerpo con `request.json()` sin imponer un límite de bytes. Katia Brain ya utiliza un binding de rate limiting en varias rutas, pero su parser principal lee el cuerpo completo antes de comprobar el tamaño real, por lo que el límite no protege completamente frente a cuerpos grandes enviados sin un `Content-Length` fiable.

## 2. Hallazgos: Worker `katia-visitor`

Se inspeccionó el script activo `katia-visitor` (última modificación que devolvió Cloudflare: 2026-11-26).

### Controles existentes
- Acepta únicamente `POST` y la ruta `/api/visit`.
- Responde a `OPTIONS` para CORS.
- Configura `Access-Control-Allow-Origin` para el origen de GitHub Pages esperado.
- Rechaza un valor `Origin` presente que no coincida con el origen permitido.
- Valida el formato UUID de `visitorId` y `visitId`.
- Para `entry`, limpia el nombre visible, limita su longitud, exige un mínimo de dos caracteres y requiere `consent === true` junto con la versión `visitor-privacy-1`.
- Usa consultas parametrizadas de D1.

### Hallazgos que requieren corrección
1. **Sin rate limiting propio:** el script no consulta un binding limitador ni aplica una cuota por IP/acción. Un cliente automatizado puede repetir eventos y generar escrituras en D1.
2. **Cuerpo sin límite:** usa `await request.json()` directamente; no verifica `Content-Length` ni cuenta bytes mientras lee el stream.
3. **Eventos sin autenticación:** `visitorId` y `visitId` son identificadores aportados por el cliente, no una prueba de identidad. Heartbeat y exit pueden actualizar filas si se conocen ambos identificadores.
4. **CORS no es autenticación:** restringir el origen ayuda a navegadores, pero no impide llamadas directas desde scripts o clientes que no aplican la política CORS. Además, el código solo rechaza un origen incorrecto cuando el encabezado está presente.
5. **Escrituras periódicas:** los heartbeats actualizan D1 repetidamente. Debe existir una frecuencia mínima en servidor, no depender exclusivamente del temporizador del navegador.

## 3. Hallazgos: Worker `katia-braine`

Se inspeccionó el script activo `katia-braine` (última modificación que devolvió Cloudflare: 2026-11-27).

### Controles existentes
- Tiene una función común `checkRateLimit` que usa el binding `CHAT_RATE_LIMITER`, identifica la clave por bucket e IP de `CF-Connecting-IP` y rechaza cuando el limitador no está configurado o falla.
- El módulo de Skills usa `readJsonBounded`, que verifica el tamaño declarado y cuenta bytes mientras lee el stream, con máximo de 8 KiB.
- Tutor y rutas de chat usan buckets diferenciados, y responden HTTP 429 cuando se supera el límite.
- La lógica de rate limiting falla de forma cerrada si el binding no está disponible.

### Mejora pendiente
La función principal `readJson` comprueba `Content-Length`, luego ejecuta `request.text()` y recién después mide los bytes reales. Si falta el encabezado o no es fiable, el cuerpo ya se consumió antes de aplicar el límite efectivo. El control de frecuencia de chat se ejecuta después del parseo en el flujo inspeccionado. Por tanto, protege el uso posterior de IA mejor que el consumo inicial de CPU/memoria.

**Nota:** el código consultado confirma el uso del binding, pero esta auditoría no verificó el umbral efectivo configurado en el panel de Cloudflare ni realizó pruebas de tráfico.

## 4. Correcciones recomendadas

### Prioridad alta — `katia-visitor`
- Añadir un binding de rate limiting independiente para visitantes, con buckets separados para `entry`, `heartbeat` y `exit`.
- Aplicar el límite antes de parsear el JSON y antes de cualquier consulta/escritura D1.
- Sustituir `request.json()` por lectura limitada por stream, con máximo propuesto de 4 KiB para este endpoint y rechazo HTTP 413 al excederlo.
- Añadir un intervalo mínimo de servidor para heartbeats y evitar escrituras repetidas demasiado frecuentes.
- Validar tamaños y tipos de todos los campos aceptados, no solo el nombre y los UUID.
- Mantener respuestas de error genéricas y no registrar nombres, identificadores completos ni contenido sensible en logs.

### Prioridad alta — `katia-braine`
- Adaptar el parser principal al patrón probado de `readJsonBounded`: verificar encabezado si existe y contar bytes reales durante la lectura del stream.
- Aplicar el limitador antes de consumir el cuerpo en las rutas que generan coste o escrituras, manteniendo límites separados por función.
- Confirmar en Cloudflare que el binding `CHAT_RATE_LIMITER` está asociado a los entornos desplegados y revisar sus umbrales, sin exponer secretos.
- Conservar el comportamiento fail-closed si la protección no está configurada.

### Protección complementaria
- Mantener validación de método, ruta, tipos, longitudes y consentimiento.
- Considerar un token de un solo uso o prueba firmada para operaciones que lo necesiten; no tratar un UUID del navegador ni CORS como autenticación.
- No añadir CAPTCHA/Turnstile de forma indiscriminada al chat: puede perjudicar la accesibilidad y la experiencia móvil. Reservarlo para abuso detectado o flujos de alto riesgo.
- Si se usa IP para limitar frecuencia o generar identificadores, evitar guardar IP en claro cuando no sea imprescindible; usar un identificador HMAC con secreto del Worker y definir una retención corta para los contadores.

## 5. Pruebas necesarias antes de publicar

- Solicitud normal de entrada: se registra una sola vez y conserva el flujo actual.
- Ráfaga de entradas desde un mismo origen: el límite responde 429 sin generar escrituras ilimitadas.
- Heartbeat repetido por debajo del intervalo permitido: se limita o se agrupa sin romper el estado de visita.
- JSON mayor al máximo: responde 413 mientras se lee el stream, sin consumir el cuerpo completo.
- JSON malformado, campos de tipo incorrecto, UUID inválido y origen inesperado: respuestas 400/403 apropiadas.
- Binding de rate limiting ausente o con error: no permitir escrituras desprotegidas.
- Chat y Tutor: el límite continúa aplicándose y el flujo normal de Katia sigue funcionando.
- Verificar en D1 aislada que los límites no duplican ni corrompen registros.
- Pruebas en Android con conexión lenta y uso normal del avatar/registro.

No se deben ejecutar pruebas de carga contra producción. Las pruebas de abuso deben realizarse en un entorno aislado con datos de prueba.

## 6. Decisión de auditoría

**Punto 17: auditado; protección incompleta y requiere correcciones.**

No se modificó el Worker activo porque su código se administra directamente en Cloudflare, no como archivo fuente versionado en la rama GitHub de esta auditoría. Tampoco se modificaron bindings, umbrales, D1 ni secretos. La propuesta previa de HMAC y contadores SQLite sigue siendo un diseño/prototipo aislado, no una protección desplegada.

Antes de implementar se necesita:
1. Guardar una copia verificable del Worker activo.
2. Preparar la corrección en un Worker de laboratorio o entorno de prueba.
3. Verificar bindings y límites reales.
4. Ejecutar las pruebas de integración descritas.
5. Obtener autorización explícita antes de cualquier despliegue en producción.

**Producción y servicios activos permanecen intactos.**
