# Auditoría estática de Katia Brain (katia-braine)

**Estado:** revisión de lectura del Worker desplegado; sin cambios de configuración, secretos ni código en Cloudflare.

## Configuración observada

- Worker: katia-braine.
- Fecha de compatibilidad: 2026-11-09.
- Binding CHAT_RATE_LIMITER: 30 solicitudes por 60 segundos.
- La limitación se aplica a las rutas de chat, tutor y autenticación de Katia Malvada mediante claves separadas por bucket e IP.
- Se observan integraciones con Groq, Gemini, Venice, Tavily, Magic Hour y el servicio de Skills. Solo se inspeccionaron nombres de bindings; no se leyeron valores de secretos.
- Observabilidad: logs habilitados, persistencia habilitada, invocation logs habilitados, muestreo 1.0 y redactado de query string desactivado.

## Controles positivos

- CORS rechaza los Origin que no están en la lista permitida. Las solicitudes sin Origin se aceptan sin cabecera Access-Control-Allow-Origin; esto permite llamadas no-browser y no debe confundirse con autenticación.
- El cuerpo JSON tiene un máximo configurado de 300.000 bytes en la ruta principal, con límites menores en algunas rutas especializadas.
- Hay rate limiting Cloudflare fail-closed cuando falta el binding o falla la llamada.
- Las llamadas a proveedores externos usan AbortSignal.timeout.
- Los errores HTTP de proveedores se convierten en errores genéricos con código de estado; el contenido bruto de respuesta del proveedor no se devuelve al cliente.
- El modo auto intenta Groq y luego Gemini. Cuando el usuario fuerza explícitamente Groq o Gemini, el Worker devuelve error si ese proveedor falla, sin cambiar silenciosamente a otro.
- Los endpoints de video están desactivados de forma segura si faltan bindings/secretos requeridos.

## Hallazgo prioritario: lectura del cuerpo no limitada por stream

La función readJson comprueba Content-Length, después ejecuta request.text() y recién entonces mide el tamaño en bytes. Si Content-Length falta o no es fiable, el Worker puede consumir el cuerpo completo antes de rechazarlo. Por tanto, el límite lógico de 300 KB no evita por sí solo que una petición chunked o mal declarada consuma memoria durante la lectura.

**Propuesta:** sustituir la lectura completa por lectura incremental de request.body.getReader(), acumular como máximo maxBytes, cancelar el stream al exceder el límite, decodificar con TextDecoder UTF-8 fatal y luego parsear JSON. Validar también Content-Length cuando esté presente.

## Hallazgo prioritario: rate limit después de parsear JSON

En la ruta principal de chat, el Worker lee y parsea el cuerpo antes de aplicar CHAT_RATE_LIMITER. El endpoint de tutor también parsea antes de limitar. Esto reduce la eficacia del límite frente a solicitudes inválidas o repetidas que consumen recursos de lectura y parseo.

**Propuesta:** aplicar el rate limit por IP y ruta inmediatamente después de validar método/ruta y antes de leer el cuerpo. Mantener los buckets separados y el comportamiento fail-closed. En rutas que requieren Turnstile, aplicar primero el límite IP y después validar el token.

## Ajustes menores recomendados

- En checkRateLimit, si CF-Connecting-IP falta, devolver fallo cerrado en vez de usar la cadena compartida "unknown".
- Revisar el periodo de conservación de los logs de Worker. Los logs están persistidos con muestreo del 100% y redactado de query string desactivado. El endpoint /video/status recibe un identificador en query string; no se deben incluir tokens ni datos personales en URLs.
- Definir un presupuesto diario/alarma de consumo para Tavily y proveedores de IA. El rate limit por IP/minuto reduce abuso inmediato, pero no fija un presupuesto diario global.
- Mantener límites explícitos de longitud para URLs de resultados Tavily y aceptar solo esquemas HTTPS si esas URLs se exponen como enlaces navegables.
- Documentar qué rutas envían datos a cada proveedor y qué políticas de retención aplican.

## Video: estado fail-closed

La configuración activa no contiene VIDEO_RATE_LIMITER, VIDEO_SESSION_SECRET ni TURNSTILE_SECRET_KEY. Las rutas de creación/consulta verifican esos bindings y devuelven 503 si faltan. Se interpreta como servicio desactivado de forma segura, no como una ruta que se haya probado funcionalmente.

## Entorno de pruebas

Los Workers katia-braine-security-lab y katia-security-lab-memory no tienen bindings configurados. El Worker de memoria de laboratorio tiene además un retorno 404 inmediato de seguridad antes de su código de ruta. La cuenta solo expone las bases D1 katia-db y katia-skills-registry; katia-memory usa katia-db. No se encontró una base D1 aislada para pruebas.

Por seguridad, no se ejecutaron escrituras ni pruebas de integración contra katia-db. No se creó una base de datos de laboratorio ni se modificaron bindings. Hace falta un D1 aislado y bindings de prueba antes de ejecutar tests de concurrencia, cuerpo fragmentado o límites de proveedor.

## Plan de pruebas antes de integrar

1. En D1 aislada, comprobar que 10 intentos se permiten y el 11.º se bloquea; probar concurrencia y reinicio de ventana.
2. En Worker aislado, enviar JSON válido, malformado, Content-Length incorrecto, Content-Length ausente y stream fragmentado que supera el máximo.
3. Comprobar que el rate limit se consume antes del parseo del cuerpo en chat y tutor.
4. Probar Origin permitido, no permitido y ausente.
5. Simular fallo de D1, falta de bindings y timeout de cada proveedor; comprobar errores genéricos.
6. Verificar límites de gasto y alertas de Tavily/IA.
7. Revisar retención y redactado de logs antes de producción.

## Referencias técnicas

- Cloudflare D1 SQL Statements: https://developers.cloudflare.com/d1/sql-api/sql-statements/
- Cloudflare D1 Query Best Practices: https://developers.cloudflare.com/d1/best-practices/query-d1/

**Conclusión:** Katia Brain ya tiene limitación de solicitudes para chat/tutor/autenticación y controles de timeout. La mejora más importante es hacer que la lectura del cuerpo sea realmente acotada por stream y mover el rate limit antes del parseo. No se desplegó ningún cambio.


## Módulo de lectura acotada propuesto

El archivo read-json-limited.js contiene una implementación de lectura incremental del stream. Es una propuesta reutilizable, no está conectada al Worker desplegado.

Pruebas locales realizadas con Node:
- JSON válido: aprobado.
- Cuerpo que supera el límite sin depender de Content-Length: rechazado.
- JSON malformado: rechazado.
- Content-Length no numérico: rechazado.
- Sintaxis JavaScript: aprobada.

La prueba local no equivale a probar el runtime de Cloudflare Workers ni sustituye pruebas de integración en un Worker aislado.
