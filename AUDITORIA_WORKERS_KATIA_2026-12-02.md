# Auditoría de seguridad de Workers — Katia AI
Fecha: 2026-12-02
Alcance: inspección estática, en modo lectura, de los Workers desplegados `katia-braine`, `katia-memory`, `katia-visitor` y `katia-skills`, más metadatos de sus bindings. No se modificó ni desplegó ningún Worker. No se consultaron valores de secretos ni datos personales almacenados en D1.

## Resumen

El Worker principal presenta controles importantes: lista de orígenes permitidos, límites de tamaño para el cuerpo JSON, validación de mensajes, rate limiting para chat y tutor, y secretos de proveedores referenciados mediante bindings de tipo secreto. Los endpoints de video también están diseñados para exigir Turnstile, token de sesión y rate limiting; sin embargo, los bindings requeridos para esos controles no aparecen en la configuración inspeccionada, por lo que el código responde de forma cerrada con servicio no disponible en vez de generar videos sin esas protecciones.

Los puntos más importantes pendientes están en privacidad y abuso del Worker de visitantes, y en el ciclo de vida de las sesiones y memorias.

## Hallazgos por Worker

### 1. `katia-braine` — riesgo residual bajo/medio; buena base de controles

- CORS compara el origen recibido con una lista fija y con los orígenes configurados en `ALLOWED_ORIGINS`. Un origen no permitido recibe 403.
- El cuerpo JSON general tiene un máximo configurado de 300.000 bytes; hay límites más bajos en rutas específicas.
- El endpoint principal del chat usa `CHAT_RATE_LIMITER` y responde 429 si el límite no permite la solicitud. Si el binding no está disponible, el helper también bloquea la solicitud.
- Tutor y autenticación privada también aplican rate limiting.
- Los nombres de las claves de Groq, Gemini, Tavily y otros proveedores se leen desde variables del entorno. En la inspección no se expusieron ni consultaron sus valores.
- El código de Skills se carga como contexto no confiable y se aplican controles de identidad del dispositivo.
- No se encontró una clave de proveedor literal en el HTML de Katia durante la auditoría frontend previa.

**Video:** las rutas de video requieren `MAGIC_HOUR_API_KEY`, `TURNSTILE_SECRET_KEY`, `VIDEO_SESSION_SECRET` y `VIDEO_RATE_LIMITER` según la operación. En los bindings inspeccionados no aparecen los tres últimos; por tanto, esas rutas deberían quedar desactivadas con respuesta 503. No recomiendo configurar video hasta confirmar que se desea habilitarlo y probar todos sus controles.

### 2. `katia-memory` — prioridad alta para privacidad y ciclo de vida de datos

- CORS rechaza orígenes distintos al sitio de Katia.
- Las operaciones de lectura, creación y borrado de memorias requieren una sesión Bearer válida.
- El token de sesión se almacena como hash en D1, no como token en texto plano.
- La creación de sesiones tiene un límite de 10 por hora por IP, usando un hash de la IP en la tabla de límites.
- Las sesiones expiran a los 365 días.
- El contenido de una memoria está limitado a 4.000 caracteres.
- El borrado de memorias es lógico: marca `deleted_at`; el Worker no realiza borrado físico ni muestra una política de purga automática.
- No se encontró una ruta de revocación de sesión expuesta en este Worker, aunque la autenticación sí comprueba `revoked_at`.

**Recomendación:** definir y documentar una retención realista; añadir un mecanismo de purga física y revocación de sesiones antes de presentar el borrado como eliminación definitiva. No cambiar el plazo de 365 días sin revisar primero cómo la app usa esas sesiones.

### 3. `katia-visitor` — prioridad alta

- El endpoint público `POST /api/visit` acepta eventos de entrada, heartbeat y salida.
- Guarda nombre elegido por el visitante, identificadores de visitante/visita y datos técnicos del dispositivo: modelo, sistema operativo y navegador.
- La entrada exige `consent=true` y la versión `visitor-privacy-1`.
- Valida el formato UUID y limita la longitud de varios campos.
- **No se encontró un límite de tamaño del cuerpo JSON ni rate limiting en este Worker.**
- **No se encontró una ruta de eliminación de los registros ni una política de retención/purga en el código inspeccionado.**
- La validación CORS no equivale a autenticación: solicitudes que no envían encabezado Origin no son rechazadas por esa comprobación.

**Recomendación:** antes de seguir recopilando datos, publicar un aviso de privacidad claro; limitar el tamaño de las solicitudes; agregar protección contra abuso; y definir un plazo de retención y un mecanismo real de eliminación. También conviene evaluar si hace falta guardar modelo exacto del dispositivo o si bastan datos técnicos menos detallados.

### 4. `katia-skills` — controles positivos; revisión adicional recomendada

- Usa D1 para el catálogo y el estado de Skills.
- Las rutas están limitadas a endpoints concretos.
- Implementa desafío y prueba criptográfica de dispositivo; el sujeto se deriva de la clave pública verificada.
- Los desafíos tienen expiración y se eliminan los caducados o consumidos antiguos.
- La carga de Skills tiene límites de tamaño y validación de datos.
- El Worker principal exige identidad de dispositivo para cargar contexto de Skills.

**Recomendación:** mantener la ejecución de código de Skills deshabilitada y continuar probando importaciones malformadas, referencias GitHub y paquetes grandes en un entorno separado.

## Plan de corrección recomendado

1. **Primero — visitantes:** añadir límite de bytes, rate limiting y retención/eliminación; revisar el aviso de consentimiento.
2. **Segundo — memoria:** acordar plazo de sesión, revocación y purga física; documentar qué significa realmente “borrar”.
3. **Tercero — Skills:** pruebas negativas de paquetes y verificación de que ningún contenido importado se ejecuta.
4. **Cuarto — video:** mantener desactivado hasta configurar Turnstile, secreto de sesión y rate limiter, y validar los endpoints.
5. **Quinto — frontend:** migrar los handlers inline inseguros a listeners y probar cada función antes de considerar una CSP.

## Limitaciones

Esta es una revisión estática del código desplegado y de los nombres/tipos de bindings. No es una prueba de penetración ni una certificación de seguridad. No se inspeccionaron filas de D1, valores de secretos, logs privados ni configuración de cuenta ajena al alcance. Tampoco se ejecutaron pruebas dinámicas contra los endpoints.

**Estado:** informe de auditoría solamente. Sin cambios de código ni despliegues en producción.

## Revisión complementaria del registro de visitantes y su propuesta (2026-12-02)

### Aviso y comportamiento observado en frontend
- El aviso solicita nombre y consentimiento; explica que se registran fecha/hora y datos técnicos.
- El código obtiene modelo del dispositivo, sistema operativo y navegador cuando están disponibles.
- Se genera un identificador persistente de visitante y uno por visita. El fallback actual de generación usa `Math.random()`, por lo que estos IDs no deben considerarse credenciales.
- Se envía un evento `heartbeat` cada 25 segundos mientras la página permanece abierta.
- El aviso no explica con claridad los identificadores, la frecuencia del heartbeat, el almacenamiento en Cloudflare ni el plazo de conservación.
- La frase “visible únicamente para la administración” debe revisarse para no dar a entender que la infraestructura que procesa/alberga los datos no interviene.

### Revisión estática de la propuesta `proposals/katia-visitor`
Aspectos positivos:
- Limita el cuerpo real leído a 8 KiB, sin confiar solo en Content-Length.
- Limita por HMAC-SHA-256 de la IP con secreto del Worker; no guarda la IP en claro ni un hash simple.
- El secreto ausente o demasiado corto provoca respuesta 503 antes de procesar eventos.
- El UPSERT incrementa el contador en una sola sentencia y el endpoint devuelve 429 al superar 120 solicitudes por ventana de 60 segundos.
- Conserva el contrato de eventos y exige consentimiento/versionado en `entry`.
- Los errores no registran el secreto ni la IP.

Puntos que deben cubrirse en staging:
- Probar desde navegador el flujo `exit` enviado con `sendBeacon` y Content-Type `text/plain`; la propuesta actualmente acepta JSON parseable sin exigir Content-Type, lo cual mantiene compatibilidad con el frontend.
- Probar requests sin Origin y con Origin no permitido. CORS no autentica clientes no navegador; el rate limit es un control separado.
- Probar redes compartidas, porque 120 solicitudes/minuto por IP puede afectar a varias personas detrás de una misma conexión.
- Probar fallos de D1, falta de secret, cuerpo fragmentado que excede 8 KiB, solicitudes malformadas y límites justo al cambiar la ventana.
- Verificar en D1 de staging que la limpieza oportunista no se confunda con una política de retención de visitas: solo limpia filas del limitador, no perfiles ni visitas.
- Medir coste/latencia de una escritura D1 por solicitud y revisar la limpieza oportunista de filas de limitación.

### Decisión
La propuesta es razonable como primera barrera contra abuso, pero no se aprueba para producción todavía. Antes se requieren pruebas de integración en D1 aislada, revisión del aviso y decisión adulta sobre finalidad, conservación y borrado. No se ha desplegado ni migrado nada.

## Hallazgo adicional: límite de creación de sesiones en katia-memory

La lectura del código desplegado confirma que `POST /v1/session`:
- Obtiene `CF-Connecting-IP` y aplica SHA-256 simple antes de guardar el identificador en `session_creation_limits`.
- Incrementa el contador con un UPSERT, pero después realiza un SELECT separado para consultar el total.
- No se observó una limpieza programada de filas antiguas en esta ruta.

Riesgos y límites:
- Un SHA-256 simple de una IP IPv4/IPv6 no equivale a anonimización: un tercero con acceso a la tabla podría probar direcciones candidatas y comparar hashes.
- La lectura separada del contador puede observar cambios de solicitudes concurrentes; conviene preferir una sola operación con `RETURNING` para que el resultado usado en la decisión sea el del incremento propio.
- Sin purga, los identificadores técnicos antiguos pueden acumularse indefinidamente.
- El límite de 10 sesiones por hora es una protección básica, no sustituye autenticación robusta, detección de abuso ni políticas de retención.

Recomendación para una futura propuesta aislada:
1. Evaluar HMAC-SHA-256 con secreto dedicado del Worker, sin reutilizar el secreto del registro de visitantes.
2. Usar UPSERT + RETURNING en una única sentencia.
3. Definir limpieza de filas expiradas mediante una tarea programada o una estrategia oportunista con límites de trabajo.
4. Probar rotación del secreto, concurrencia, fallo de D1 y redes compartidas.
5. No desplegar ni migrar hasta probar en staging y recibir autorización expresa.

Este hallazgo es de inspección estática. No se consultaron IP, hashes, tokens ni valores de secretos, y no se modificó el Worker.

## Revisión complementaria: katia-skills (Worker desplegado)

Controles positivos confirmados por lectura del código:
- Cuerpo de solicitud limitado a 8 KiB mediante lectura acotada del stream.
- Orígenes de navegador validados contra `ALLOWED_ORIGINS`; solicitudes sin Origin no se tratan como autenticadas.
- La identidad de Katia Brain se verifica mediante HMAC-SHA-256, emisor/audiencia fijos y vigencia máxima de cinco minutos.
- La identidad de dispositivo usa un desafío de cinco minutos vinculado a clave pública P-256, contexto y nonce; la marca de consumo se actualiza condicionalmente y se comprueba que exactamente una solicitud lo consumió.
- Importación desde GitHub resuelve la referencia a un commit SHA inmutable antes de leer el árbol.
- El paquete se limita a 50 archivos, 64 KiB por archivo y 256 KiB totales.
- El analizador solo admite archivos de texto Markdown/JSON/TXT y bloquea extensiones ejecutables, binarios y documentos activos.
- El manifiesto exige punto de entrada declarativo Markdown/JSON; no se encontró evaluación ni ejecución del contenido del paquete.
- La instalación requiere identidad autenticada, aprobación explícita y permisos concedidos como subconjunto de los solicitados; se guarda inicialmente desactivada.

Limitaciones y pruebas pendientes:
- Las advertencias de contenido se basan en patrones/regex; no constituyen detección completa de prompt injection ni garantizan que una Skill sea segura.
- Los contenidos importados deben seguir tratándose como instrucciones/datos no confiables por Katia Brain; no deben poder sobrescribir políticas del sistema ni ejecutar herramientas sin autorización independiente.
- Probar replay concurrente del desafío, revocación de identidad, firmas inválidas, contextHash incorrecto, archivos duplicados, rutas con traversal, manifiestos malformados y repositorios con árbol truncado.
- Revisar límites de concurrencia y rate limiting de endpoints de análisis/registro para prevenir consumo abusivo de la API de GitHub y D1.
- Mantener la ejecución de Skills deshabilitada hasta que exista un sandbox aislado y una revisión de permisos por acción.

**Evaluación provisional:** los controles estáticos del Worker de Skills son sólidos para un catálogo declarativo sin ejecución de código. No equivalen a una auditoría dinámica ni justifican activar ejecución automática. No se modificó el Worker ni se ejecutaron acciones sobre el catálogo.


## Revisión estática de Katia Brain (Worker desplegado, 2026-12-02)

### Configuración confirmada
- El Worker activo usa compatibilidad 2026-11-09.
- CHAT_RATE_LIMITER está configurado a 30 solicitudes por 60 segundos.
- El limitador se aplica a chat, tutor y autenticación de Katia Malvada, con buckets separados.
- Observabilidad tiene logs habilitados, persistencia activa, invocation logs y muestreo 1.0; el redactado de query string está desactivado.
- Se observaron bindings para Groq, Gemini, Venice, Tavily, Magic Hour y el servicio de Skills. Solo se inspeccionaron nombres y tipos; no se leyeron valores de secretos.

### Controles positivos
- CORS rechaza Origin no permitido; solicitudes sin Origin se aceptan sin cabecera Access-Control-Allow-Origin. Esto no constituye autenticación.
- Hay límite de cuerpo configurado de 300.000 bytes en chat y límites menores en rutas especializadas.
- El limitador falla cerrado si el binding falta o falla.
- Las llamadas externas tienen timeout.
- Los errores HTTP de proveedores no devuelven al cliente el cuerpo bruto del proveedor.
- En modo auto se intenta Groq y luego Gemini; si se selecciona explícitamente un proveedor, no se cambia silenciosamente a otro.
- Las rutas de video verifican bindings y secretos requeridos; con la configuración actual, al faltar VIDEO_RATE_LIMITER, VIDEO_SESSION_SECRET y TURNSTILE_SECRET_KEY, el servicio responde 503 y permanece desactivado.

### Hallazgo prioritario: el límite del cuerpo se aplica después de leerlo
La función readJson comprueba Content-Length, luego ejecuta request.text() y solo después mide el tamaño en bytes. Si Content-Length falta o no es fiable, el Worker puede consumir el cuerpo completo antes de rechazarlo. El máximo lógico de 300 KB no limita por sí solo la memoria usada durante la lectura.

**Recomendación:** lectura incremental mediante request.body.getReader(), acumulación limitada a maxBytes, cancelación del stream al exceder el límite y decodificación UTF-8 estricta antes de JSON.parse.

### Hallazgo prioritario: rate limit después del parseo
En chat y tutor se lee y parsea el JSON antes de consumir el rate limit. Las solicitudes inválidas repetidas pueden consumir recursos de lectura y parseo antes de ser limitadas.

**Recomendación:** aplicar el limitador por IP/ruta después de validar método y ruta, pero antes de leer el cuerpo. En rutas con Turnstile, aplicar primero el límite IP y luego verificar el desafío.

### Ajustes de privacidad y robustez
- Si falta CF-Connecting-IP, checkRateLimit usa la clave compartida "unknown". Se recomienda fallar cerrado en vez de agrupar clientes en una misma clave.
- Los logs se conservan y el query string no se redacta. Revisar la retención de observabilidad y evitar tokens/datos personales en URLs. /video/status recibe un identificador en query string; no se observó que sea un token de autorización.
- Tavily está limitado a 5 resultados por búsqueda y usa search_depth basic; no se observó un presupuesto diario global ni una alarma de gasto. Añadir límites de gasto y alertas.
- Las URLs de resultados Tavily no tienen en el saneador un límite de longitud ni una validación explícita de esquema HTTPS; conviene endurecerlo si se exponen como enlaces.

### Estado del entorno de pruebas
- katia-braine-security-lab y katia-security-lab-memory no tienen bindings configurados.
- katia-security-lab-memory contiene un retorno 404 inmediato antes del código de rutas.
- La cuenta muestra las bases D1 katia-db y katia-skills-registry. katia-memory usa katia-db; no se encontró una D1 aislada para pruebas.
- No se ejecutaron escrituras ni pruebas contra katia-db y no se crearon bases, bindings o secretos.

### Validación de la propuesta katia-memory
- Se ejecutó localmente el SQL de UPSERT + RETURNING: intentos 1–10 permitidos, 11 y posteriores bloqueados (contador saturado en 11), y una ventana vencida reinicia en 1.
- El módulo JavaScript propuesto pasó node --check y una prueba smoke de HMAC (clave de 64 caracteres hexadecimales y resultado esperado).
- La documentación oficial de D1 recomienda operaciones atómicas con RETURNING y documenta el uso de first() para devolver una fila. Esto respalda el patrón, pero no sustituye la integración con D1 aislada.
- No se desplegó el módulo ni se cambió el Worker activo.

**Conclusión provisional:** Katia Brain cuenta con rate limiting para sus rutas principales y timeouts de proveedores. Las prioridades son limitar el stream real antes de parsear, adelantar el rate limit y revisar la retención de logs. Para validar todo se necesita primero un entorno D1/Worker aislado con bindings de prueba.


## Cambio de consentimiento de visitantes: versión 2 (bloqueo de despliegue)

El frontend en la rama de auditoría ahora envía visitor-privacy-2 y muestra un aviso más completo sobre los identificadores, los datos técnicos, el heartbeat aproximado de 25 segundos, Cloudflare Workers/D1 y el tratamiento separado del contenido de chat/documentos.

El Worker desplegado katia-visitor todavía valida exactamente visitor-privacy-1 y persiste ese literal fijo. Por tanto, publicar solo el frontend nuevo provocaría que el evento entry sea rechazado. La transición propuesta acepta temporalmente v1 y v2, almacena la versión recibida y permite desplegar Worker primero y frontend después. El detalle está en proposals/katia-visitor/CONSENT_VERSION_2.md.

No se modificó el Worker activo. El nuevo consentimiento no está listo para producción hasta probar la transición en un Worker y D1 aislados y completar la política, retención, borrado y responsable adulto.


## Verificación adicional del entorno de katia-memory (2026-12-02)

- Se inspeccionó el SQL de `sqlite_master` mediante consulta de solo lectura. `session_creation_limits` ya existe con `ip_hash TEXT PRIMARY KEY`, `window_start INTEGER NOT NULL`, `attempts INTEGER NOT NULL DEFAULT 0` y un CHECK de longitud 64. No hace falta migración para sustituir SHA-256 por HMAC hexadecimal.
- La cuenta muestra las bases D1 `katia-db` y `katia-skills-registry`; no se identificó una D1 aislada para memoria.
- Se leyó nuevamente `katia-security-lab-memory`: contiene un retorno 404 inmediato antes de las rutas. El inventario previo indica que no tiene bindings configurados; no sirve para pruebas de integración.
- Se armonizó la propuesta en `proposals/katia-memory/`: HMAC dedicado con separación de contexto, UPSERT + RETURNING, contador saturado en 11, Retry-After y purga diaria de claves de más de 24 horas.
- El módulo continúa siendo propuesta. No se creó secreto, no se configuró Cron Trigger, no se ejecutaron escrituras D1, no se modificó el Worker ni se desplegó código.
- La compatibilidad de la sentencia debe confirmarse en D1 aislada. Una consulta de introspección SQLite no permitida por D1 fue rechazada sin modificar datos.

**Estado:** revisión de solo lectura y propuesta estática. Integración D1 pendiente por falta de entorno aislado.


## Revisión adicional de orden de lectura y rate limiting en katia-braine (2026-12-02)

Se volvió a inspeccionar el módulo principal del Worker desplegado y se verificó el orden real de las rutas:

- `readJson` convierte Content-Length a número, después ejecuta `request.text()` y solo entonces mide el tamaño codificado en bytes. Si Content-Length falta o no refleja el cuerpo real, el límite lógico se aplica después de consumirlo.
- `POST /` lee y parsea el cuerpo antes de llamar al limitador `katia-chat`.
- `POST /tutor` lee/valida el cuerpo y la operación antes de llamar al limitador `katia-tutor`.
- `POST /malvada/auth` sí limita antes de leer el JSON; ese orden debe conservarse.
- La función `checkRateLimit` usa `CF-Connecting-IP || "unknown"`. Si falta la IP, las solicitudes comparten la misma clave. Si falta el binding o falla el limitador, devuelve `configured:false, allowed:false`; chat/Tutor lo presentan como 429 en lugar de distinguir un fallo de infraestructura (503).
- `/video/status` y `/video/text-to-video` requieren bindings/secretos. En la configuración observada las rutas responden 503 antes de operar. La generación de video lee y valida el cuerpo y Turnstile antes de aplicar su limitador; si se habilita en el futuro, el límite IP debe ir antes del parseo y de llamadas costosas.
- Los resultados de Tavily limitan el título a 200 caracteres y el contenido a 2.000, pero la URL se pasa como cadena sin validación explícita de esquema HTTPS ni longitud.

Se creó `proposals/katia-braine/STREAM_BODY_AND_RATE_LIMIT.md` con helpers y orden sugerido. La propuesta no está integrada. Requiere pruebas con cuerpos chunked, Content-Length falso/ausente, UTF-8 inválido, concurrencia, binding/IP ausentes, redes compartidas y regresión funcional.

**Estado:** inspección estática del código desplegado y propuesta de corrección. No se modificó ni desplegó `katia-braine`; las rutas de video permanecen sin habilitar.


### Validación local de lectura incremental propuesta
- Se creó `proposals/katia-braine/read-json-stream.js` como helper independiente, sin integrarlo al Worker.
- Pasó `node --check` y pruebas smoke locales de JSON válido, cuerpo sobredimensionado, JSON malformado y Content-Length no numérico.
- Se probó localmente el UPSERT + RETURNING del limitador de memoria con SQLite 3.46.1: intentos 1–10, saturación en 11 y reinicio tras ventana vencida.
- Estas son pruebas locales de lógica; no sustituyen pruebas en Cloudflare Workers ni integración con D1 aislada.


## Revisión adicional de inserción de datos dinámicos en DOM (2026-12-02)

### Hallazgo corregido en la rama de auditoría

En `index.html`, los renderizadores de Skills instaladas y Katia Store construían tarjetas mediante concatenación de HTML y atributos `onclick`. Aunque los valores pasaban por `skillsEscape()`, el escape HTML no es un encoder fiable para el contexto JavaScript dentro de atributos: las entidades HTML pueden decodificarse antes de interpretar el manejador.

También el selector de voz insertaba `voiceURI`, nombre y lenguaje del proveedor del navegador dentro de una plantilla HTML. El valor URI solo escapaba comillas dobles; los textos de nombre/idioma no tenían escape HTML.

### Corrección aplicada solo a la rama

- Los renderizadores de Skills y Store ahora construyen tarjetas con `createElement`, `textContent`, `replaceChildren` y `addEventListener`.
- Los identificadores y versiones se conservan en cierres de JavaScript, no se interpolan en atributos HTML.
- Errores remotos se muestran con `textContent`.
- El selector de voz construye cada `option` y sus valores con APIs DOM; no inserta metadatos del navegador como HTML.
- Se mantiene el diseño de tarjetas, estados, botones y acciones existentes.

### Verificación estática

- Los dos bloques inline JavaScript ejecutables pasaron compilación sintáctica con V8 (`new Function`); el bloque JSON-LD se excluyó correctamente de esa prueba.
- Comprobación del bloque Skills: no quedan asignaciones a `innerHTML` ni atributos `onclick` generados con datos.
- Comprobación del selector de voz: no quedan asignaciones a `innerHTML`.
- El mensaje de chat, recuerdos, diario y gustos ya se representan con `textContent`; sus `innerHTML` restantes son solo limpieza del contenedor o encabezados estáticos.
- Los `innerHTML` observados en paneles de configuración y Centro de Energía contienen plantillas estáticas sin datos externos interpolados. Pendiente revisión de regresión visual y funcional.

### Pruebas de navegador aún pendientes

Probar en un preview aislado nombres de Skill, descripciones, publisher, skillId, version, voz y voiceURI con caracteres como comillas, apóstrofes, etiquetas HTML y cadenas tipo `<img onerror=...>`. Deben mostrarse literalmente y no crear elementos ni ejecutar manejadores. Verificar además activar/desactivar/instalar/ficha, filtro, orden y selección/guardado de voz en Android.

**Alcance:** modificación del frontend en `web-quality/phase-1-audit` únicamente. No se modificó `main`, el sitio publicado ni ningún Worker.


## Revisión adicional de dependencias externas y resiliencia del avatar (2026-12-02)

### Hallazgos estáticos

1. **Office Studio:** carga siete bibliotecas desde jsDelivr, cdnjs y unpkg. Las versiones de paquete están fijadas (pptxgenjs@4.0.1, mammoth@1.8.0, xlsx@0.18.5, pdf.js@3.11.174, jszip@3.10.1, jspdf@2.5.1, docx@8.5.0), pero el cargador crea etiquetas script sin integrity ni crossOrigin. Esto deja la verificación de integridad de los recursos al transporte/CDN; no se detectó compromiso de ninguna biblioteca.
2. **LivLiv Player:** el módulo se importa dinámicamente desde jsDelivr con versión de paquete fijada @livliv-dev/player@0.6.1, pero no hay comprobación SRI. El modelo .livliv se obtiene desde una URL de raw.githubusercontent.com en la rama main; esa referencia es mutable y no identifica un commit inmutable.
3. **Voz Piper:** los scripts ort.wasm.min.js, piper_phonemize.js y piper-browser.js se cargan desde GitHub Pages sin versión/commit explícito ni verificación de integridad. El modelo ONNX y su JSON sí usan una referencia de repositorio fijada (375a0fe). La interfaz avisa que la primera descarga del modelo ronda 114 MB.
4. **Política de seguridad:** no se encontró una CSP declarada en el HTML. La página usa varios manejadores inline, por lo que una CSP estricta requeriría primero migrarlos a listeners y diseñar una política compatible. En GitHub Pages no se configuraron encabezados HTTP propios en esta revisión.
5. **Respaldo LivLiv:** el comentario del módulo dice que el avatar clásico queda como respaldo, pero buildUi() lo oculta y el camino de error de loadModel() también lo mantiene oculto. Si WebGL2, el módulo o el modelo fallan, la interfaz puede quedar sin avatar visible. No se cambió porque la decisión de UX sobre mostrar un avatar alternativo debe respetar el diseño solicitado.
6. **Plantillas DOM restantes:** las asignaciones innerHTML de katia-enhancements-v3.js y katia-power-center.js observadas contienen plantillas estáticas; no se encontró interpolación de mensajes, nombres, resultados remotos o metadatos de usuario en esas asignaciones. Se conserva como deuda de mantenimiento, no como XSS confirmado.

### Recomendaciones antes de producción

- Preferir alojar localmente las bibliotecas críticas o incorporar hashes SRI comprobados y actualizados de forma controlada.
- Fijar el modelo LivLiv a un commit SHA o release inmutable, no a main.
- Fijar versiones/commits de los scripts Piper y validar sus hashes; revisar además licencias y origen de los artefactos.
- Diseñar CSP después de migrar los manejadores inline y probar todos los flujos; no aplicar una política estricta a ciegas.
- Decidir explícitamente si se desea mostrar un avatar alternativo cuando LivLiv no pueda iniciarse.

**Alcance:** inspección estática de la rama web-quality/phase-1-audit. No se probó la descarga real de cada CDN, no se verificaron hashes remotos y no se ejecutó la app en Android. No se modificó la configuración de producción, el modelo, LivLiv ni ningún Worker.


## Punto 3/20: HTTPS y contenido mixto (2026-12-02)

- El sitio utiliza el dominio `*.github.io`. GitHub documenta que los sitios GitHub Pages en dominios `github.io` creados después del 15-06-2016 se sirven automáticamente mediante HTTPS; HTTPS enforcement redirige peticiones HTTP a HTTPS.
- Se revisó el `index.html` completo de la rama `web-quality/phase-1-audit`: no se encontraron referencias explícitas `http://` (0 coincidencias).
- La revisión anterior del HTML había identificado recursos externos mediante HTTPS (CDN y GitHub Pages); no se detectó una URL de recurso inseguro en el HTML inspeccionado.
- No se pudo completar desde este entorno una prueba HTTP→HTTPS contra el sitio desplegado, ni comprobar certificado, cadena TLS, cabeceras HSTS o recursos cargados en tiempo de ejecución. Tampoco se pudo confirmar el estado del ajuste “Enforce HTTPS” en Settings > Pages.
- Por tanto, **HTTPS en el dominio github.io: compatible/esperado por plataforma; redirección y TLS del despliegue: pendiente de comprobación externa**. No se marca como auditoría TLS completa.
- No se modificó configuración de Pages, código de producción, Workers ni DNS.

**Prueba manual pendiente:** abrir `http://gio09062009-droid.github.io/katia-ai/` y comprobar que termina en la URL HTTPS; después abrir la versión HTTPS y verificar el candado del navegador. En GitHub: repositorio > Settings > Pages > confirmar “Enforce HTTPS” cuando la opción esté disponible. GitHub indica que los recursos HTTP incrustados generan contenido mixto y deben migrarse a HTTPS.

Fuente oficial: https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https
