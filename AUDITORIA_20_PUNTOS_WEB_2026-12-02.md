# Katia AI — Auditoría de los 20 puntos de calidad web
**Fecha:** 2026-12-02  
**Rama de trabajo:** `web-quality/phase-1-audit`  
**Alcance:** inspección estática de `index.html` y verificación de los recursos locales referenciados. No se desplegó ningún cambio.

| # | Punto | Estado | Hallazgo |
|---:|---|---|---|
| 1 | Aviso legal | Pendiente | Falta definir responsable adulto/entidad y contacto. No publicar datos personales del creador menor. |
| 2 | Política de privacidad | En revisión | Borrador ampliado con hallazgos reales de Workers y D1. Falta definir conservación, eliminación y revisar con persona adulta. |
| 3 | HTTPS | Correcto en código | La web usa URL HTTPS y los CDN externos observados también usan HTTPS. No se hizo una prueba TLS exhaustiva. |
| 4 | Aviso de cookies | Condicional | No se encontró uso directo de `document.cookie` en el HTML revisado. No afirmar que ningún proveedor usa cookies/logs sin revisar sus condiciones. |
| 5 | Meta title/description | Preparado en rama | Se añadió meta description, canonical, Open Graph y Twitter metadata; el título sigue siendo Katia AI. |
| 6 | Schema | Preparado en rama | Se añadió JSON-LD `SoftwareApplication` mínimo; JSON validado y sin precios ni reseñas inventadas. |
| 7 | Sitemap/robots.txt | Preparado en rama | Se añadieron `sitemap.xml` y `robots.txt` para la URL pública de Katia AI. |
| 8 | Google Business Profile | No aplica | Katia es una aplicación web, no una sede o negocio local que necesite ficha física. |
| 9 | Favicon | Preparado en rama | Se añadió `assets/favicon.svg` y se enlazó desde la página principal y la 404. |
| 10 | Alt de imágenes | Correcto en HTML | Los dos elementos `<img>` encontrados incluyen texto alternativo. |
| 11 | Imágenes comprimidas | Parcial | El avatar usa WebP y el archivo local existe. No se midió calidad visual ni se hizo una auditoría completa de todos los recursos. |
| 12 | Velocidad | Pendiente de medición | Se cargan siete bibliotecas externas de documentos de forma síncrona. Conviene medir antes de cambiar la carga para no romper Office Studio. |
| 13 | Contraste | Pendiente de prueba | No se ejecutó una prueba automatizada de contraste WCAG. |
| 14 | Diseño móvil | Parcialmente correcto | Hay meta viewport, estilos flexibles y media queries hasta 760 px. Falta prueba funcional en varios tamaños/dispositivos. |
| 15 | Página 404 | Preparado en rama | Se añadió `404.html` con diseño adaptable y enlace de regreso a Katia. |
| 16 | Enlaces rotos | Parcial | Los seis recursos locales principales referenciados (avatar y cinco scripts) existen. No hay enlaces HTML `<a>` en el documento; no se probaron todos los endpoints externos en ejecución. |
| 17 | Anti-spam | Propuesta reforzada | El Worker activo aún no tiene rate limit. Se preparó una propuesta con límite por HMAC de IP, cuerpo máximo y pruebas pendientes; no está desplegada. |
| 18 | Botón WhatsApp | No necesario por defecto | No se encontró enlace WhatsApp. Es opcional para una aplicación de IA; no conviene añadirlo sin un canal de soporte definido. |
| 19 | Analítica | No detectada | No se encontró Google Analytics, GTM, Hotjar, Clarity ni Meta Pixel en el HTML revisado. Mantenerlo así reduce recopilación adicional. |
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
