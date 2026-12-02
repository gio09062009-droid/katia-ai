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
| 5 | Meta title/description | Mejorable | Existe `<title>Katia AI 💜</title>`, pero no meta description ni metadatos sociales Open Graph/Twitter. |
| 6 | Schema | Pendiente | No se encontró JSON-LD. Se puede añadir un esquema sencillo de aplicación web sin inventar precio, reseñas ni datos del responsable. |
| 7 | Sitemap/robots.txt | Pendiente | No existen `sitemap.xml` ni `robots.txt` en la rama auditada. |
| 8 | Google Business Profile | No aplica | Katia es una aplicación web, no una sede o negocio local que necesite ficha física. |
| 9 | Favicon | Pendiente | No se encontró enlace a favicon ni archivo de favicon en la raíz. |
| 10 | Alt de imágenes | Correcto en HTML | Los dos elementos `<img>` encontrados incluyen texto alternativo. |
| 11 | Imágenes comprimidas | Parcial | El avatar usa WebP y el archivo local existe. No se midió calidad visual ni se hizo una auditoría completa de todos los recursos. |
| 12 | Velocidad | Pendiente de medición | Se cargan siete bibliotecas externas de documentos de forma síncrona. Conviene medir antes de cambiar la carga para no romper Office Studio. |
| 13 | Contraste | Pendiente de prueba | No se ejecutó una prueba automatizada de contraste WCAG. |
| 14 | Diseño móvil | Parcialmente correcto | Hay meta viewport, estilos flexibles y media queries hasta 760 px. Falta prueba funcional en varios tamaños/dispositivos. |
| 15 | Página 404 | Pendiente | No existe `404.html` en la rama auditada. |
| 16 | Enlaces rotos | Parcial | Los seis recursos locales principales referenciados (avatar y cinco scripts) existen. No hay enlaces HTML `<a>` en el documento; no se probaron todos los endpoints externos en ejecución. |
| 17 | Anti-spam | Pendiente | Hay un formulario de registro de visitante. No se encontró CAPTCHA/honeypot ni rate limit en el Worker de visitantes revisado. |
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
