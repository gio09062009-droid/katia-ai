# Katia AI — Auditoría de los 20 puntos de calidad web
**Fecha:** 2026-12-02  
**Rama de trabajo:** `web-quality/phase-1-audit`  
**Alcance:** inspección estática de `index.html` y verificación de los recursos locales referenciados. No se desplegó ningún cambio.

| # | Punto | Estado | Hallazgo |
|---:|---|---|---|
| 1 | Aviso legal | Borrador preparado, no publicar | Se creó `AVISO_LEGAL_BORRADOR.md` con campos pendientes para responsable adulto/entidad, contacto y revisión local. No publicar ni añadir datos personales del creador menor. |
| 2 | Política de privacidad | En revisión, no publicar | Borrador con hallazgos reales y aviso de visitantes v2 más transparente en la rama. El Worker activo aún exige v1; hace falta actualización compatible y pruebas aisladas. Siguen pendientes responsable adulto, conservación, eliminación y revisión legal. |
| 3 | HTTPS | Correcto en código | La web usa URL HTTPS y los CDN externos observados también usan HTTPS. No se hizo una prueba TLS exhaustiva. |
| 4 | Aviso de cookies | No se justifica banner por el código propio revisado; verificación externa pendiente | No se encontró `document.cookie` en `index.html` ni en los cinco scripts locales revisados. La persistencia detectada usa `localStorage`, que no es una cookie. El consentimiento del registro de visitantes es un aviso de privacidad distinto. Falta comprobar cookies de terceros/servicios en navegador real y revisar sus condiciones antes de cerrar el punto. |
| 5 | Meta title/description | Preparado en rama | Se añadió meta description, canonical, Open Graph y Twitter metadata; el título sigue siendo Katia AI. |
| 6 | Schema | JSON-LD válido; rich result de app de Google no habilitado | El bloque `SoftwareApplication` parsea como JSON y describe nombre, URL, descripción y plataforma. No incluye `offers.price` ni una reseña/calificación real, requeridas para el rich result de Software App de Google; `ProductivityApplication` tampoco está entre las categorías admitidas por esa función. No inventar precio ni opiniones para forzar elegibilidad. |
| 7 | Sitemap/robots.txt | Sitemap válido; robots.txt en subruta no es global | El sitemap XML contiene la URL canónica HTTPS correcta y un `<lastmod>` actual. `robots.txt` permite rastreo, pero está dentro de `/katia-ai/`; los crawlers esperan el archivo en la raíz del host (`/robots.txt`), así que no controla globalmente `github.io`. Enviar el sitemap mediante Search Console es la alternativa para este sitio de proyecto. Publicación y rastreo real pendientes. |
| 8 | Google Business Profile | No aplica | Katia es una aplicación web, no una sede o negocio local que necesite ficha física. |
| 9 | Favicon | Correcto en revisión estática | `assets/favicon.svg` contiene un SVG simple con `viewBox`, sin referencias externas; está enlazado como `image/svg+xml` desde `index.html` y `404.html`. Falta comprobar visualmente en navegadores reales y el icono de pestaña instalado. |
| 10 | Alt de imágenes | Correcto en HTML | Los dos elementos `<img>` encontrados incluyen texto alternativo. |
| 11 | Imágenes comprimidas | Optimizado parcialmente | El avatar WebP pesa aproximadamente 5 KB y las dos etiquetas `<img>` reutilizan ese recurso. Falta revisar visualmente nitidez/calidad y recursos gráficos cargados indirectamente por LivLiv/CDN. |
| 12 | Velocidad | Optimización aplicada en rama | Las siete bibliotecas de Office Studio ahora se cargan bajo demanda al abrir el módulo. Falta medir Lighthouse/PageSpeed y verificar Android. |
| 13 | Contraste | Mejorado en rama | Los pares revisados superan 4.5:1; se añadieron foco visible, enlace para saltar al contenido y soporte para reducir movimiento. Los diálogos tienen gestión de foco y controles con nombres accesibles. Falta prueba real con teclado/lector de pantalla; no es certificación WCAG completa. |
| 14 | Diseño móvil | Estructura adaptable verificada estáticamente | Hay meta viewport, estilos flexibles, menú inferior y reglas hasta 760 px; se revisaron los seis destinos de navegación y el ancho de controles. Falta probar en Android real, orientación horizontal y anchos de 320/360/390 px. |
| 15 | Página 404 | Preparado en rama | Se añadió `404.html` con diseño adaptable y enlace de regreso a Katia. |
| 16 | Enlaces rotos | Recursos locales verificados estáticamente | Se comprobaron favicon, CSS, cinco scripts y avatar WebP en la rama; el avatar se verificó como binario WebP. El enlace de salto y la vuelta desde 404 tienen destinos internos válidos. No se probaron todos los endpoints externos ni la navegación en navegador. |
| 17 | Anti-spam | En revisión | El Worker de visitantes aún necesita limitación. Hay una propuesta HMAC aislada; Katia Brain sí tiene límite de 30 solicitudes/60 s, pero su lectura de JSON debe acotarse por stream y el límite adelantarse antes del parseo. Nada está desplegado desde esta auditoría. |
| 18 | Botón WhatsApp | No necesario por defecto | No se encontró enlace WhatsApp. Es opcional para una aplicación de IA; no conviene añadirlo sin un canal de soporte definido. |
| 19 | Analítica | No detectada en archivos revisados | No se encontraron referencias a GA/gtag, GTM, Hotjar, Clarity ni Meta Pixel en `index.html` ni en los cinco scripts locales revisados. Revisar de nuevo si se agregan nuevos proveedores. |
| 20 | CTA único | No aplica literalmente | Katia es una aplicación interactiva con varias herramientas. La acción principal es enviar un mensaje; forzar un único CTA podría perjudicar la navegación. |

## Próximas correcciones seguras sugeridas
1. Añadir descripción SEO, metadatos sociales, favicon y JSON-LD mínimo.
2. Crear `robots.txt`, `sitemap.xml` y una página `404.html`.
3. Diseñar un control antiabuso del registro de visitas antes de desplegar cambios al Worker.
4. Medir rendimiento y contraste con pruebas reales antes de optimizar.
5. Mantener Google Business Profile, WhatsApp y CTA único como no aplicables salvo que el proyecto cambie de propósito.

## Recursos locales verificados
En la rama auditada se encontraron:
- `assets/katia-avatar.webp`
- `assets/katia-enhancements-v3.js`
- `assets/katia-emotions.js`
- `assets/katia-voice.js`
- `assets/katia-livliv.js`
- `assets/katia-power-center.js`

## Límites
Este documento no sustituye pruebas con Lighthouse, axe, lectores de pantalla, pruebas reales en Android ni revisión legal. La auditoría no modificó la rama principal ni la web publicada.

## Correcciones preparadas después de la auditoría inicial
En `web-quality/phase-1-audit` se añadieron y verificaron:
- Metadatos SEO básicos, canonical, Open Graph y Twitter en `index.html`.
- JSON-LD `SoftwareApplication`; el bloque se volvió a leer desde GitHub y se validó como JSON.
- `assets/favicon.svg`.
- `robots.txt`.
- `sitemap.xml`.
- `404.html`.

Estas correcciones están únicamente en la rama de auditoría. No se publicaron ni se integraron en `main`. Las comprobaciones estáticas confirmaron que los archivos existen en GitHub y que las referencias principales coinciden. Aún falta probar la página 404 y los metadatos una vez desplegados en un entorno de prueba.

## Revisión adicional del punto 17
La propuesta de limitación por IP fue reforzada para usar HMAC-SHA-256 con un Secret del Worker, en vez de un hash simple de IP. Se probó localmente la función HMAC (misma clave produce el mismo identificador, clave distinta produce otro y clave corta se rechaza) y el UPSERT/RETURNING de SQLite (incremento y reinicio de ventana). Estas pruebas aisladas no equivalen a ejecutar el Worker completo en Cloudflare D1.

Se creó además `proposals/katia-visitor/DISENO_PRIVACIDAD_Y_BORRADO.md` para diseñar un flujo de eliminación que no confíe únicamente en el visitorId. La eliminación sigue sin implementarse.

## Revisión adicional de rendimiento y accesibilidad
### Rendimiento
Se encontraron siete bibliotecas externas en el `<head>` sin `defer`: PptxGenJS, Mammoth, XLSX, PDF.js, JSZip, jsPDF y docx. Esto puede bloquear el análisis inicial del HTML mientras se descargan. Como Office Studio es una función secundaria, una mejora candidata es cargar estas bibliotecas bajo demanda cuando el usuario abre Office Studio o selecciona una tarea documental.

No se cambió su carga porque hay dependencias entre bibliotecas y eventos inline; se debe probar el flujo completo de lectura y creación de DOCX/XLSX/PPTX/PDF antes de tocarlo. No se dispone todavía de una medición Lighthouse real.

### Contraste
Cálculo preliminar de contraste WCAG:
- `#806d96` sobre `#f3eaff`: **3.97:1** (no alcanza 4.5:1 para texto normal).
- `#d8c5e8` sobre `#ffffff` (descripción de tarjetas Skills): **1.61:1** (fallo severo para texto normal).
- `#806d96` sobre `#130c20` (texto secundario de Office Studio): **4.13:1** (no alcanza 4.5:1).
- `#302044` sobre `#f3eaff`: **12.73:1** (alcanza AA).
- Blanco sobre `#9333ea`: **5.38:1** (alcanza AA).

El color secundario también se usa en la navegación oscura; hace falta definir tokens distintos para superficies claras y oscuras, en lugar de oscurecer o aclarar globalmente el mismo color. Estos cálculos son una comprobación de pares conocidos, no una auditoría completa de contraste en todos los componentes, estados, transparencias y tamaños de texto.

### Recomendación de corrección visual
No cambiar `--muted` globalmente sin revisar los contextos: se usa tanto en tarjetas claras como en paneles oscuros. Preparar tokens separados para texto secundario en superficies claras y oscuras, y corregir especialmente la descripción de Skills, cuyo color actual es demasiado claro para la tarjeta blanca. Mantener las pruebas de contraste para texto normal (4.5:1), texto grande (3:1), controles, bordes y estados de foco.

## Hallazgo funcional adicional fuera de los 20 puntos
Se detectó en `main` que las cuatro funciones de exportación de Office Studio (DOCX, XLSX, PPTX y PDF) contienen cuerpos vacíos con comentarios de marcador de posición. No se modificaron. La evidencia y el impacto probable están documentados en `HALLAZGO_OFFICE_STUDIO_GENERADORES_2026-12-02.md`. Requiere una reparación separada y pruebas de descarga/apertura en Android.


## Restauración de Office Studio — actualización
En la rama de auditoría se implementaron funciones de generación para DOCX, XLSX, PPTX y PDF. Se reforzaron nombres únicos de hojas Excel y saltos de página PDF. La comprobación sintáctica de los dos bloques JavaScript inline terminó sin errores. Se contrastaron las APIs de navegador con documentación oficial de PptxGenJS, docx y SheetJS.

**Pendiente antes de integrar:** las pruebas de ejecución real y apertura de los cuatro archivos en Chrome Android. La comprobación sintáctica no demuestra que las descargas ni los documentos resultantes funcionen correctamente en todos los dispositivos.

## Correcciones adicionales — accesibilidad y rendimiento (2026-12-02)

### Contraste WCAG AA
Se ajustaron colores secundarios por superficie, evitando cambiar una variable global que también se usa sobre paneles oscuros:
- Texto secundario lavanda `#6b587f` sobre `#f3eaff`: **5.42:1**.
- Descripción de Skills `#665477` sobre blanco: **6.78:1**.
- Texto secundario en panel oscuro `#b9a7cb` sobre `#130c20`: **8.58:1**.
- Navegación `#c4b5fd` sobre `#130c20`: **10.33:1**.
- Texto secundario sobre el fondo de mensajes `#6b587f` sobre `#fcf9ff`: **6.05:1**.

Estos pares revisados superan 4.5:1 para texto normal. Es una corrección dirigida, no una certificación completa de accesibilidad: faltan estados hover/focus/disabled, todos los botones y campos, contenido dinámico y revisión con axe/lector de pantalla.

### Carga diferida de bibliotecas Office Studio
Se retiraron del `<head>` las siete etiquetas de scripts de PptxGenJS, Mammoth, XLSX, PDF.js, JSZip, jsPDF y docx. Ahora se cargan cuando el usuario abre Office Studio; los controles de lectura/creación quedan deshabilitados hasta que las bibliotecas estén disponibles. Si falla una descarga, se muestra un error y se permite reintentar cerrando y abriendo Office Studio.

Comprobaciones estáticas:
- [x] No quedan scripts externos de Office Studio en el `<head>`.
- [x] El cargador dinámico contempla las siete bibliotecas y comprueba sus globales.
- [x] Los dos bloques JavaScript inline se analizaron sin errores de sintaxis.
- [ ] Falta medir el impacto real en Lighthouse/PageSpeed y en Android.
- [ ] Falta probar carga correcta, reintento ante fallo de red, lectura y creación de DOCX/XLSX/PPTX/PDF en navegador real.

La optimización reduce las descargas bloqueantes iniciales de esas bibliotecas; no se afirma todavía una mejora numérica de LCP/FCP sin medición. Todo sigue únicamente en `web-quality/phase-1-audit`.


## Actualización de auditoría de Workers (2026-12-02)

Se revisaron en modo lectura los Workers katia-memory y katia-braine, además de los Workers de laboratorio disponibles.

- katia-memory: se creó una propuesta HMAC + UPSERT/RETURNING y limpieza, sin migración ni despliegue.
- katia-braine: se confirmó rate limiting 30 solicitudes/60 s para chat/tutor/autenticación. Se detectó que readJson usa request.text() antes de comprobar el tamaño real y que chat/tutor parsean antes de consumir el límite. Se creó un lector de JSON por stream como propuesta aislada.
- El entorno security-lab no tiene bindings configurados y no existe una D1 aislada disponible; no se hicieron pruebas de integración contra la D1 productiva.
- Los logs de Katia Brain están habilitados y persistidos; la redacción de query string está desactivada. Se recomienda revisar retención y evitar datos sensibles en URLs.

La revisión detallada está en AUDITORIA_WORKERS_KATIA_2026-12-02.md. Las propuestas de código están en proposals/katia-memory, proposals/katia-visitor, proposals/katia-brain y proposals/katia-braine.


### Accesibilidad de teclado y movimiento (2026-12-02)
- Se añadió un indicador global :focus-visible con doble contorno para mantener visibilidad en fondos claros y oscuros.
- Se añadió @media (prefers-reduced-motion: reduce) para reducir animaciones y transiciones cuando el sistema lo solicita.
- Se incrementó la versión de caché de katia-enhancements.css a v6 para evitar que el navegador reutilice el CSS anterior.
- Validación estática: llaves CSS balanceadas, reglas presentes y referencia v6 confirmada.
- Pendiente: recorrer toda la interfaz solo con teclado, comprobar orden de foco, menús/paneles, estados dinámicos y lector de pantalla. No se añadió aún un enlace “saltar al contenido”.


## Accesibilidad y navegación: segunda pasada (2026-12-02)

### Mejoras añadidas en la rama
- Enlace de salto al contenido principal; el destino se actualiza según la sección activa.
- Las seis secciones pueden recibir foco como destino del enlace de salto.
- Se añadieron nombres accesibles a los campos de chat, búsqueda, filtros, voz y controles de icono.
- Se asociaron etiquetas visibles con sus campos de Office Studio y configuración.
- Los paneles de Memoria/Diario/Gustos/Configuración y Office Studio se marcaron como diálogos con nombre y modalidad.
- Al abrir un diálogo, el foco se mueve dentro; Tab/Shift+Tab queda contenido; Escape cierra; al cerrar se devuelve el foco al control que lo abrió.
- La navegación actualiza aria-current="page" al cambiar de sección.
- Se añadió soporte para prefers-reduced-motion y foco visible en el CSS; versión de caché actual v7.

### Comprobaciones estáticas
- 26 controles input/textarea/select revisados: no se detectaron controles sin nombre accesible en el HTML y las plantillas dinámicas inspeccionadas.
- No se detectaron IDs duplicados ni referencias rotas de label/ARIA.
- No se detectaron botones de solo icono sin aria-label.
- Se encontraron los dos diálogos con aria-modal y aria-labelledby.
- Se confirmó la presencia del enlace de salto, el control de Escape, el ciclo de foco y la devolución de foco.

### Pendiente de prueba manual
- Navegar todo Katia solo con teclado en Chrome Android y un navegador de escritorio.
- Probar foco al abrir/cerrar cada panel y Office Studio, incluidas las rutas de error al cargar bibliotecas.
- Probar TalkBack/lector de pantalla, orden de lectura, mensajes de estado y anuncios de cambios.
- Comprobar 320, 360, 390, 412 y 768 px, tanto vertical como horizontal; revisar zoom al 200%.
- Confirmar que los controles deshabilitados y estados de error conservan contraste suficiente.

**Alcance:** estas mejoras están solo en la rama de auditoría. La comprobación fue estática; no se afirma certificación WCAG ni prueba visual real en dispositivos.


### Regiones anunciadas por lector de pantalla
- El contenedor de conversación se marcó como role="log", aria-live="polite" y aria-relevant="additions".
- El estado de Katia y los estados de carga/resultado de Office Studio se marcaron como regiones de estado educadas (polite).
- La comprobación estática confirma que los controles del formulario tienen nombre accesible; quedan pruebas manuales con TalkBack para comprobar la calidad y frecuencia de los anuncios.


### Consentimiento de visitantes versión 2
El frontend de la rama ahora informa sobre nombre, identificadores aleatorios, datos técnicos disponibles, heartbeat aproximado de 25 segundos, Cloudflare Workers/D1 y diferencia el registro de visitas del contenido enviado al chat/documentos. El Worker activo todavía exige la versión v1. Se documentó un plan compatible de transición v1/v2 en proposals/katia-visitor/CONSENT_VERSION_2.md. No desplegar el frontend v2 hasta actualizar primero el Worker en un entorno de prueba.


### Verificación estática de recursos y SEO
- Todos los recursos locales referenciados en index.html se encontraron en la rama: favicon SVG, CSS, cinco scripts JavaScript y avatar WebP (verificado en base64 por su firma WebP).
- robots.txt apunta al sitemap correcto.
- sitemap.xml contiene la URL canónica de Katia y lastmod 2026-12-02.
- index.html tiene title, description y canonical coherentes con el sitio.
- 404.html tiene título propio, favicon relativo y enlace de regreso a /katia-ai/.
- No se comprobó la respuesta HTTP real de GitHub Pages ni los códigos de estado externos porque esta rama no está desplegada como preview.


- Tras completar el registro de visitante, el foco del teclado se mueve al contenido principal de Katia para evitar que quede dentro del formulario oculto.


### Revisión de cookies y analítica en scripts locales
Se escanearon index.html y los cinco scripts locales cargados por la página. No se encontraron accesos directos a document.cookie ni referencias a las integraciones conocidas de analítica (gtag/GA, GTM, Hotjar, Clarity o Meta Pixel). Esta comprobación no descarta cookies, logs o telemetría del alojamiento, CDN, Workers o proveedores externos.


### Aviso legal
Se añadió AVISO_LEGAL_BORRADOR.md como plantilla interna. No es una página pública ni asesoramiento legal. No se puede cerrar el punto hasta que una persona adulta responsable o entidad acepte operar el servicio, defina un canal de contacto y revise el contenido conforme a la normativa aplicable.


## Cierre de la pasada técnica 2 — 2026-12-02

### Punto 17: protección contra abuso
Se amplió la revisión estática de los Workers:
- `katia-memory`: propuesta HMAC dedicada + UPSERT/RETURNING y purga de claves antiguas en `proposals/katia-memory/`.
- `katia-braine`: helper de lectura JSON acotada por stream y propuesta para mover rate limit antes del parseo en `proposals/katia-braine/`.
- En Brain se confirmó que chat y Tutor parsean antes del rate limit; el limitador también usa la clave compartida `unknown` si no llega CF-Connecting-IP y no distingue fallo del servicio de límite alcanzado.
- Las pruebas locales de sintaxis/lógica no sustituyen staging Cloudflare. No existe actualmente una D1/Worker aislada funcional para probar los cambios.

### Estado de la rama
- `web-quality/phase-1-audit` está 95 commits por delante de `main` y 0 por detrás al momento de esta comprobación.
- La comparación muestra 30 archivos modificados o añadidos respecto a `main`.
- Ningún cambio de esta rama se ha integrado ni desplegado en la web principal.
- Los Workers activos y sus bases de datos permanecen sin cambios por esta auditoría.

### Qué falta para cerrar los 20 puntos con evidencia real
1. Prueba manual en Android: TalkBack, teclado, orientación horizontal, zoom y anchos 320–768 px.
2. Lighthouse/PageSpeed real sobre una versión de preview, no sobre la rama local sin publicar.
3. Pruebas de descarga/apertura DOCX/XLSX/PPTX/PDF en Chrome Android.
4. Preview desplegable de la rama para validar SEO, 404, enlaces y recursos con respuestas HTTP reales.
5. Staging aislado de Workers/D1 para validar los cambios de seguridad y la transición de consentimiento v1/v2.
6. Revisión adulta/legal de los borradores antes de publicar avisos.

**Conclusión:** la rama contiene mejoras y propuestas preparadas, pero no debe fusionarse todavía como una versión final. Las comprobaciones pendientes dependen de un navegador Android real, un preview y un entorno backend aislado.


## Pasada adicional de DOM/XSS (2026-12-02)

Se corrigió en la rama de auditoría la construcción de tarjetas de Katia Skills/Store y opciones de voz: los datos remotos y metadatos del navegador ahora se insertan mediante APIs DOM seguras (`textContent`, `createElement`, `addEventListener`) en lugar de concatenarse dentro de HTML y manejadores inline. Los scripts ejecutables inline pasaron comprobación sintáctica estática. Las pruebas con payloads y la regresión real en Android quedan pendientes de preview. Producción y Workers no fueron modificados.


## Pasada adicional: dependencias, CDN y resiliencia (2026-12-02)

- Office Studio fija las versiones de siete bibliotecas, pero las carga dinámicamente sin SRI.
- LivLiv importa @livliv-dev/player@0.6.1 desde jsDelivr sin SRI y descarga el modelo desde la rama mutable main.
- Los scripts del motor Piper llegan desde GitHub Pages sin una versión/commit inmutable; el modelo ONNX sí referencia 375a0fe. La interfaz informa de una descarga inicial aproximada de 114 MB.
- No se encontró CSP declarada. Antes de añadirla hay que migrar los manejadores inline y probar compatibilidad.
- El supuesto avatar clásico de respaldo permanece oculto cuando falla LivLiv; queda pendiente decidir el comportamiento visual alternativo.
- Los innerHTML restantes inspeccionados en mejoras y Centro de Energía usan plantillas estáticas; no se observó interpolación de datos externos en esos puntos.
- No se detectaron enlaces target=_blank en el HTML revisado.

**Estado:** inspección estática solamente. Sin pruebas CDN/SRI, navegador Android, ni staging.

### Estado de rama actualizado
La comparación más reciente con main informa 103 commits por delante, 0 por detrás y 30 archivos modificados o añadidos. No se integró ni desplegó esta rama; el sitio principal, Workers y bases de datos permanecen fuera del alcance.



## Pasada adicional: mapa de datos del frontend (2026-12-02)

### Datos que quedan en el navegador

La inspección estática de `index.html` confirma persistencia mediante `localStorage` de:
- Historial de conversación (`katia_history_4`).
- Memorias locales (`katia_memories_4`).
- Diario (`katia_diary_4`).
- Gustos/preferencias (`katia_likes_4`).
- Nombre visible (`katia_user_name_4`).
- Preferencia de proveedor y voz.
- Token de sesión de memoria remota (`katia_memory_token_v1`).
- Una clave identificada como `katia_gemini_key_4` (se debe verificar en qué flujos se utiliza y si todavía es necesaria).
- Identificador persistente de visitante (`katia_visitor_id_v1`).

El almacenamiento del navegador no tiene cifrado propio en esta implementación. Un script ejecutado en el mismo origen podría leer los valores disponibles. Esto no demuestra una vulnerabilidad explotable, pero hace especialmente importante limitar scripts de terceros y no guardar secretos duraderos en localStorage.

### Datos que salen del dispositivo

1. **Chat:** el frontend prepara los últimos 20 mensajes y un contexto que puede contener hasta 15 recuerdos, 15 gustos y 10 entradas recientes del diario. El contexto se limita a 30.000 caracteres antes de enviarse al Worker Brain. El Worker selecciona el proveedor de IA según la preferencia del usuario; verificar retención y tratamiento con la configuración/cuenta real de cada proveedor.
2. **Memoria remota:** se crea una sesión en `katia-memory`, se conserva el token en localStorage y se sincronizan recuerdos mediante GET/POST/DELETE. La migración inicial puede enviar recuerdos locales previos al backend.
3. **Office Studio:** el contenido extraído de documentos puede enviarse al Worker para análisis/modificación; el frontend limita el campo documentText a 50.000 caracteres. El usuario debe recibir un aviso claro antes de enviar documentos.
4. **Registro de visitantes:** el endpoint `katia-visitor` recibe nombre visible, identificadores de visitante/visita, versión del consentimiento y datos técnicos disponibles (modelo de dispositivo, sistema operativo y navegador). Envía heartbeat aproximadamente cada 25 segundos y un evento de salida al abandonar la página. El endpoint de visitas no recibe el historial del chat en el código inspeccionado.
5. **Skills:** el navegador genera una clave ECDSA no exportable y conserva el par en IndexedDB para firmar desafíos de dispositivo. Las operaciones del catálogo/instalación/status se envían al Worker Brain.

### Hallazgos y recomendaciones

- **Prioridad alta:** confirmar si `katia_gemini_key_4` contiene una clave real y retirar cualquier secreto de proveedor del almacenamiento cliente. Las claves privadas de proveedor deben permanecer en el backend.
- **Prioridad alta:** añadir controles visibles para borrar historial, diario, gustos, recuerdos locales y token/sesión remota; documentar por separado el borrado remoto y su alcance.
- **Prioridad alta:** minimizar el contexto enviado al proveedor. En particular, no enviar automáticamente diario y recuerdos si no son necesarios para responder a la consulta actual.
- **Prioridad alta:** explicar claramente que los últimos mensajes y el contexto personal pueden procesarse en proveedores externos; pedir confirmación específica antes de enviar documentos.
- **Prioridad media:** revisar si el registro de visitantes necesita modelo exacto del dispositivo y heartbeat tan frecuente; preferir datos agregados/minimizados cuando sea suficiente.
- **Prioridad media:** revisar retención, borrado, ubicación/procesamiento y condiciones de Groq, Google y Cloudflare con la documentación/cuentas reales antes de redactar promesas de privacidad.

### Alcance y límites

Revisión estática del frontend de la rama `web-quality/phase-1-audit`. No se inspeccionó aquí la configuración interna de retención de Groq/Google ni se realizó captura de tráfico real. No se comprobó el contenido efectivo de la clave Gemini ni si está activa. No se modificó código, producción, Workers ni bases de datos.


**Aclaración de verificación:** se buscó cada referencia a `STORAGE.apiKey` y `katia_gemini_key_4` en el `index.html` completo de esta rama. La cadena solo aparece en la declaración del objeto `STORAGE`; no se encontró lectura ni escritura de ese campo en el frontend revisado. Por tanto, se clasifica como clave heredada declarada pero aparentemente sin uso en este archivo, no como prueba de que una clave real esté almacenada. Queda pendiente revisar los demás scripts y versiones antiguas antes de eliminar la constante.


## Punto 3/20: HTTPS y contenido mixto (2026-12-02)

- El sitio utiliza el dominio `*.github.io`. GitHub documenta que los sitios GitHub Pages en dominios `github.io` creados después del 15-06-2016 se sirven automáticamente mediante HTTPS; HTTPS enforcement redirige peticiones HTTP a HTTPS.
- Se revisó el `index.html` completo de la rama `web-quality/phase-1-audit`: no se encontraron referencias explícitas `http://` (0 coincidencias).
- La revisión anterior del HTML había identificado recursos externos mediante HTTPS (CDN y GitHub Pages); no se detectó una URL de recurso inseguro en el HTML inspeccionado.
- No se pudo completar desde este entorno una prueba HTTP→HTTPS contra el sitio desplegado, ni comprobar certificado, cadena TLS, cabeceras HSTS o recursos cargados en tiempo de ejecución. Tampoco se pudo confirmar el estado del ajuste “Enforce HTTPS” en Settings > Pages.
- Por tanto, **HTTPS en el dominio github.io: compatible/esperado por plataforma; redirección y TLS del despliegue: pendiente de comprobación externa**. No se marca como auditoría TLS completa.
- No se modificó configuración de Pages, código de producción, Workers ni DNS.

**Prueba manual pendiente:** abrir `http://gio09062009-droid.github.io/katia-ai/` y comprobar que termina en la URL HTTPS; después abrir la versión HTTPS y verificar el candado del navegador. En GitHub: repositorio > Settings > Pages > confirmar “Enforce HTTPS” cuando la opción esté disponible. GitHub indica que los recursos HTTP incrustados generan contenido mixto y deben migrarse a HTTPS.

Fuente oficial: https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https


### Punto 4/20: decisión sobre aviso de cookies
La inspección estática confirma que el código propio revisado no accede a `document.cookie` ni incorpora las integraciones conocidas de analítica. Katia sí usa `localStorage` para preferencias, historial/sesión y un identificador persistente de visitante; ese mecanismo no es una cookie HTTP. El consentimiento del registro de visitas explica la recopilación de datos de visita, pero no debe presentarse como si fuera un banner de cookies.

**Decisión técnica provisional:** no añadir un banner de cookies solo por usar `localStorage`; sería una interfaz engañosa o innecesaria si no existen cookies no esenciales. El punto queda pendiente de cierre hasta comprobar en un navegador real las cookies y almacenamiento de terceros que pudieran establecer el alojamiento, CDN, LivLiv u otros servicios cargados. Si esa comprobación detecta cookies no esenciales, se deberá identificar su finalidad y obtener el consentimiento que corresponda antes de activarlas, con revisión legal adulta/local. No se modificó el sitio ni se desplegó nada.


### Punto 6/20: validación de datos estructurados
Se extrajo el único bloque `script[type="application/ld+json"]` de `index.html` en `web-quality/phase-1-audit` y se validó mediante parseo JSON: **válido**. Declara `@context: https://schema.org`, `@type: SoftwareApplication`, nombre Katia AI, categoría ProductivityApplication, sistema Web, URL pública y descripción.

La sintaxis JSON-LD correcta no implica automáticamente elegibilidad para resultados enriquecidos. La documentación vigente de Google para Software App exige `name`, `offers.price` y una reseña o calificación (`review` o `aggregateRating`); la lista de categorías recomendadas/admitidas para ese resultado no incluye `ProductivityApplication`. No añadimos un precio de cero ni puntuaciones porque no están confirmados y no hay reseñas verificadas. Por tanto, el Schema actual sirve como descripción estructurada básica, pero **no es elegible actualmente para el rich result de Software App de Google**. La validación online del Rich Results Test y la inspección de URL quedan pendientes hasta que los cambios estén desplegados.

Fuente oficial: https://developers.google.com/search/docs/appearance/structured-data/software-app


### Punto 7/20: sitemap y robots.txt
Se revisaron los dos archivos de la rama `web-quality/phase-1-audit` y su coherencia con el canonical de `index.html`:
- `sitemap.xml`: XML con `urlset` del protocolo Sitemap, una única URL absoluta `https://gio09062009-droid.github.io/katia-ai/` y `lastmod` 2026-12-02. Coincide con la URL canónica. Para una SPA de una sola página, una única URL principal es razonable.
- `robots.txt`: reglas `User-agent: *` y `Allow: /`, más la URL absoluta del sitemap. La regla permite el rastreo, pero hay una limitación importante: el archivo está alojado bajo la ruta del proyecto `/katia-ai/robots.txt`. Los crawlers buscan el archivo de control en la raíz del host, es decir, `https://gio09062009-droid.github.io/robots.txt`; por tanto, el archivo de subruta no funciona como robots.txt global para el host GitHub Pages.

**Recomendación:** conservar el sitemap de la rama y, una vez publicado, enviarlo como sitemap en Google Search Console si se verifica la propiedad URL-prefix. No afirmar que el robots.txt en la subruta controla el rastreo. Para disponer de un robots.txt global se necesitaría controlar la raíz del host (por ejemplo, un sitio de usuario/organización), o usar un dominio propio cuya raíz se controle. No cambiar la estructura de repositorios ni el dominio en esta auditoría.

La sintaxis y el contenido se inspeccionaron estáticamente; no se comprobó la respuesta HTTP de los archivos publicados ni el estado de indexación de Google. Google explica que el sitemap es una sugerencia de rastreo, no una garantía de indexación, y que robots.txt se busca en la raíz del host.

Fuentes oficiales: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap y https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec


### Punto 9/20: favicon
Se revisó `assets/favicon.svg` y las referencias en `index.html` y `404.html` de la rama de auditoría:
- El archivo contiene un elemento SVG con namespace y `viewBox="0 0 64 64"`, gradiente y formas vectoriales simples.
- No se encontraron referencias a recursos externos.
- La página principal y la página 404 enlazan el mismo recurso mediante `rel="icon"` y `type="image/svg+xml"`.
- El favicon está basado en la identidad visual violeta de Katia.

**Resultado:** correcto en revisión estática; no hace falta modificarlo. Pendiente comprobar visualmente el icono en pestañas de Chrome/Android y otros navegadores tras publicar la rama. La caché del favicon puede hacer que un navegador siga mostrando una versión anterior durante un tiempo.


## Punto 10/20: texto alternativo de imágenes (2026-12-02)

Se inspeccionaron los elementos `<img>` estáticos de `index.html` en la rama `web-quality/phase-1-audit` (2 apariciones):
- Imagen del logotipo en la cabecera: comparte espacio con el encabezado textual “KATIA AI”, por lo que la imagen repite información ya disponible. Se cambió a `alt=""` para tratarla como decorativa y evitar una lectura redundante.
- Avatar principal: se amplió el texto alternativo a “Katia, avatar de la asistente virtual de inteligencia artificial”, que identifica de forma concisa el propósito de la imagen.

No se cambiaron imágenes, diseño, animaciones ni el reproductor LivLiv. La revisión estática de los dos elementos `<img>` no sustituye una prueba con TalkBack/lector de pantalla; queda pendiente comprobar el orden y la pronunciación en Android y verificar los elementos visuales generados por reproductores externos durante la ejecución.

**Resultado:** corrección pequeña aplicada en la rama de auditoría; revisión estática favorable para las dos imágenes HTML encontradas. Producción, Workers y bases de datos no se modificaron.


## Punto 11/20: optimización de imágenes y recursos visuales (2026-12-02)

Revisión estática de los recursos visuales referenciados por `index.html` y del reproductor LivLiv:

- La única imagen raster local referenciada directamente por la página es `assets/katia-avatar.webp`, usada como respaldo/imagen de cabecera. El archivo pesa aproximadamente 5.0 KB (5,048 bytes) y ya está en WebP; no se justifica recomprimirlo ni reemplazarlo.
- El favicon `assets/favicon.svg` es vectorial y pesa 649 bytes; no requiere conversión a raster.
- La vista 2.5D principal se dibuja mediante LivLiv/canvas; no es una imagen raster que deba comprimirse.
- El modelo `1202-efce68.livliv` pesa aproximadamente 4.28 MB (4,277,958 bytes según el contenido Base64 recibido). Es un paquete de modelo del reproductor, no una imagen WebP/JPEG; no se debe recomprimir ni alterar como si fuera una fotografía porque podría romper la carga o la apariencia del personaje.
- `assets/katia-livliv.js` carga el reproductor desde jsDelivr y solicita el modelo predeterminado desde GitHub Raw. La carga del modelo comienza durante la inicialización del avatar; optimizar ese flujo requiere pruebas reales de caché, conexión lenta y experiencia de inicio antes de cambiarlo.

**Decisión:** no se modificaron ni recomprimieron imágenes porque los recursos raster locales ya son muy ligeros y la experiencia visual depende del modelo 2.5D. Se evita un cambio sin beneficio medible. Queda pendiente medir tiempos reales de descarga/renderizado en Android y revisar el comportamiento con red lenta; esta revisión de archivos no equivale a una prueba Lighthouse.

**Resultado:** sin cambios de recursos necesarios en esta etapa; optimización estática favorable para los archivos visuales locales revisados. Producción, LivLiv y Workers no se modificaron.

## Punto 12/20: velocidad de carga y rendimiento inicial (2026-12-02)

Se revisaron `index.html`, `assets/katia-livliv.js` y la carga de dependencias de Office Studio en la rama `web-quality/phase-1-audit`.

**Cambios aplicados en la rama de auditoría:**
- Se conservaron las siete bibliotecas de Office Studio fuera de la carga inicial; se descargan cuando el usuario abre Office Studio. Los controles de documentos esperan a que las bibliotecas estén listas y muestran un error recuperable si falla la descarga.
- Se añadieron conexiones anticipadas (`preconnect`) a `cdn.jsdelivr.net` y `raw.githubusercontent.com`, orígenes usados por el reproductor y el modelo 2.5D.
- Se reprogramó el inicio de LivLiv para que espere dos ciclos de `requestAnimationFrame` y, cuando el navegador lo permite, un periodo de inactividad con límite de 1.2 segundos. En navegadores sin `requestIdleCallback` se utiliza un retraso breve de respaldo. Así el contenido principal tiene oportunidad de pintarse antes de iniciar WebGL y la carga del modelo.

**Elementos conservados:** modelo `1202-efce68.livliv`, identidad visual, canvas, sincronización de voz, expresiones, acciones y controles del avatar. No se redujo la calidad del personaje ni se modificó el Worker.

**Validación realizada:** inspección estática de los puntos de carga y comprobación de que los cambios quedaron en la rama aislada. No se ejecutó una prueba Lighthouse ni una medición real en Chrome Android desde este entorno; por eso no se atribuyen porcentajes ni milisegundos de mejora. Queda pendiente la prueba manual en teléfono con caché fría y caliente, red lenta, apertura de Office Studio y recuperación tras pérdida de WebGL.

**Resultado:** optimización inicial aplicada en la rama de auditoría; pendiente validación de rendimiento en dispositivo real. Producción (`main`), Workers y bases de datos permanecen intactos.

## Punto 13/20: contraste de colores (2026-12-02)

Se inspeccionaron los estilos de `index.html` y `assets/katia-enhancements.css` para los temas claro y oscuro. Se detectaron textos secundarios con contraste por debajo de AA en superficies claras, especialmente el placeholder del chat (3.04:1) y el texto pequeño de cabecera/proveedor sobre el fondo de mensajes (4.43:1).

**Ajustes aplicados en la rama de auditoría:**
- Texto pequeño de cabecera/proveedor: `#806d96` → `#705d84`.
- Placeholder del chat: `#9b88ad` → `#756483`.
- Pie de página: `#806d96` → `#705d84`.
- Tema oscuro: se estableció `#a994bd` para los estados secundarios del avatar, subtítulos del chat, estado del proveedor y pie.

**Contrastes representativos después del ajuste:** 5.61:1 para el texto pequeño sobre `#fcf9ff`; 5.07:1 para el placeholder sobre `#faf7ff`; 5.02:1 para el pie sobre `#f3eaff`; y 6.31:1 para texto secundario sobre `#21152f`. Los pares principales ya favorables se conservaron.

**Elementos conservados:** identidad violeta, fondos, botones, modelo LivLiv, canvas, animaciones y funciones. No se modificaron Workers ni bases de datos.

**Límites:** son mediciones estáticas de pares representativos, no una certificación WCAG completa. Queda pendiente revisar degradados, transparencias, hover, disabled, focus, errores, controles externos de LivLiv y la experiencia visual en Chrome/TalkBack Android.

**Resultado:** mejoras de contraste aplicadas y documentadas en la rama de auditoría. Producción (`main`) permanece intacta.


## Punto 14/20: diseño adaptable para móviles y tablets (2026-12-02)

Se revisaron los breakpoints y la estructura HTML/CSS. La página ya tenía una disposición de una columna hasta 760 px, avatar reducido, panel de chat más bajo y Office Studio en una columna; también incluía un ajuste para el modo de escritura. Sin embargo, el diseño no reforzaba el espacio para las zonas seguras del teléfono, los objetivos táctiles de la navegación inferior ni los anchos intermedios de tablet.

**Ajustes aplicados en la rama de auditoría (assets/katia-enhancements.css):**
- Se amplió el punto de cambio de la cuadrícula principal a 900 px para evitar dos columnas demasiado estrechas en tablets y móviles grandes.
- En móviles, la cabecera puede distribuirse en dos filas y los controles de memoria/configuración conservan un área táctil mínima de 44 × 44 px.
- La navegación inferior gana altura táctil (48 px), mantiene sus seis secciones y respeta el espacio inferior reservado por la zona segura del dispositivo.
- Se añadieron márgenes laterales y espacio inferior que consideran safe-area-inset para teléfonos con bordes/redondeados o barras del sistema.
- Se evitó que los campos de búsqueda fuercen el ancho de la pantalla; las tarjetas de Skills pasan a una columna y los mensajes pueden usar hasta el 92 % del ancho.
- Office Studio, sus encabezados y los paneles laterales se ajustan al ancho disponible; se añadieron reglas específicas para pantallas muy estrechas (hasta 380 px).

**Elementos conservados:** estructura y funciones HTML/JS, avatar y reproductor LivLiv, sincronización de voz, navegación y secciones, chat, Office Studio, Worker y almacenamiento. Los cambios se limitaron a CSS en la rama de auditoría.

**Validación y límites:** se verificó estáticamente la presencia y el orden de las reglas responsive. No se ejecutó una prueba visual real en Chrome Android ni se midieron anchos físicos; quedan pendientes pruebas en 320, 360, 390, 412 y 768 px, orientación horizontal, teclado abierto, TalkBack y apertura de Office Studio. Por ello, este punto queda **implementado en CSS, pendiente de validación visual en dispositivo**; no se afirma compatibilidad perfecta en todos los móviles.

**Resultado:** refuerzo responsive aplicado en la rama web-quality/phase-1-audit. Producción (main), Workers y bases de datos permanecen intactos.


## Punto 15/20: página 404 personalizada (2026-12-02)

Se inspeccionó el archivo `404.html` ya existente en la rama de auditoría. GitHub Pages reconoce un archivo `404.html` en la raíz del repositorio como página de error personalizada para las rutas que no encuentra dentro del sitio.

**Mejoras aplicadas en la rama de auditoría:**
- Se conservó la identidad violeta de Katia y el mensaje amigable, con explicación clara de que la dirección no existe o cambió.
- Se reforzó el título de página y la descripción para que el error sea comprensible en la pestaña y para tecnologías de asistencia.
- Se mejoró la adaptación a móviles: ancho fluido, tipografía adaptable, botón de 48 px y márgenes que respetan las zonas seguras del dispositivo.
- Se añadió un indicador visual animado con respeto a `prefers-reduced-motion`.
- Se mantuvo un enlace directo al inicio del sitio (`/katia-ai/`) y una sugerencia para revisar la dirección.
- Se mantuvo la página independiente, liviana y sin JavaScript, bibliotecas externas ni llamadas al Worker.

**Validación y límites:** se comprobó estáticamente que `404.html` está en la raíz del repositorio, contiene el enlace de retorno correcto para el proyecto GitHub Pages y dispone de estilos móviles y foco visible. No se pudo provocar una ruta inexistente en el despliegue de producción ni verificar la página servida por GitHub Pages desde esta rama aislada. La confirmación final requiere publicar el cambio y abrir una URL inexistente bajo `/katia-ai/`.

**Resultado:** página 404 personalizada mejorada en `web-quality/phase-1-audit`. La rama `main`, el Worker y las bases de datos permanecen intactos.


## 16/20 — Enlaces internos y rutas de recursos

**Alcance revisado:** index.html, 404.html, assets/katia-enhancements.css, assets/katia-livliv.js, assets/katia-enhancements-v3.js, assets/katia-emotions.js, assets/katia-voice.js, assets/katia-power-center.js, assets/katia-intro.js, assets/favicon.svg, assets/katia-avatar.webp, assets/katia-emotions.webp, 1202-efce68.livliv, sitemap.xml y robots.txt.

**Resultados:**
- Las rutas locales declaradas por index.html existen en la rama de auditoría.
- Los recursos visuales y el modelo LivLiv también existen; se verificaron los archivos binarios mediante lectura Base64 para evitar confundir un error de decodificación UTF-8 con un archivo ausente.
- El script de expresiones carga katia-intro.js; el archivo está presente.
- La referencia de salto #main-content tiene un destino existente.
- El enlace de regreso de 404.html apunta a /katia-ai/, la ruta base del proyecto GitHub Pages.
- No se encontraron referencias internas rotas en el conjunto revisado.

**Límites de esta revisión:** es una comprobación estática de rutas en la rama. No equivale a una prueba HTTP desde un navegador publicado. Los servicios externos (CDN, GitHub Raw, Hugging Face y endpoints Worker) pueden tener disponibilidad, CORS o respuestas variables; no se certifican como operativos en este punto.

**Resultado:** no se realizaron cambios funcionales porque no se detectaron enlaces internos rotos que requirieran reparación. La rama main, el sitio publicado y los Workers permanecen intactos.
