# Katia AI — Implementación segura, fase 1
**Fecha:** 2026-12-02  
**Rama:** `web-quality/implementation-phase-1`  
**Base:** respaldo `backup/pre-web-quality-2026-12-02`  
**Estado:** cambios preparados en rama aislada; no publicados en GitHub Pages ni en producción.

## Cambios aplicados
- Metadescripción, URL canónica y metadatos Open Graph/Twitter.
- JSON-LD mínimo de tipo `SoftwareApplication`; no se inventaron precio, reseñas ni calificaciones.
- Favicon SVG local.
- Sitemap XML con la URL canónica.
- Página 404 adaptable con regreso al sitio.
- Enlace para saltar al contenido principal.
- Indicador de foco visible, enlace para saltar al contenido, región de conversación anunciada a lectores de pantalla y etiquetas accesibles para los controles del chat.
- Respeto por `prefers-reduced-motion`.
- Contraste de descripciones de Skills ligado a la variable de texto del tema, para que no se oscurezca incorrectamente en modo oscuro. Se retiró una regla demasiado amplia que podía reducir contraste en temas claros.
- Controles del avatar LivLiv con altura mínima de 44 px.
- Se conservaron las siete bibliotecas externas de Office Studio y las referencias a los módulos externos de Katia. El script principal inline recibió únicamente ajustes de etiquetas y atributos accesibles en el marcado generado; no se reescribieron las funciones de negocio.

## Decisiones: no añadir o no publicar
- **Aviso legal y política de privacidad:** se mantienen como borradores internos. Faltan responsable adulto/entidad, contacto oficial, plazos reales de conservación y proceso de eliminación; no publicar promesas ni datos inventados.
- **Consentimiento de visitantes v2:** no se aplicó porque el Worker activo todavía exige `visitor-privacy-1`. Cambiar solo el frontend podría impedir el registro de visitas.
- **Anti-spam (punto 17):** requiere preparar y probar cambios coordinados en Workers/D1 y verificar bindings/umbrales. No se tocaron servicios activos.
- **Analítica (punto 19):** se conserva el registro básico propio existente. No se añadió un proveedor externo ni seguimiento de clics antes de completar privacidad y retención.
- **WhatsApp (punto 18):** no se añadió porque no hay un canal oficial de soporte confirmado.
- **Google Business Profile (punto 8):** no aplica a una aplicación web sin sede física.
- **CTA (punto 20):** se conserva la navegación y las acciones contextuales; no se eliminan herramientas para forzar una única CTA global.
- **Cookies (punto 4):** no se añadió un banner basándose únicamente en `localStorage`; queda pendiente comprobar cookies de terceros/servicios en navegador real.
- **robots.txt (punto 7):** no se añadió un archivo engañoso en la subruta. GitHub Pages de proyecto no puede colocar desde este repositorio un `/robots.txt` en la raíz del host `gio09062009-droid.github.io`; el sitemap queda disponible en la ruta del proyecto para envío manual a herramientas de buscadores.

## Pendiente de validación antes de integrar
1. Probar la página en Chrome Android: 320/360/390/412 px, orientación horizontal y zoom.
2. Comprobar favicon, metadatos, sitemap y página 404 una vez desplegados en entorno de prueba.
3. Recorrer toda la interfaz con teclado y TalkBack; verificar foco, diálogos, etiquetas de los campos generados y anuncios dinámicos.
4. Medir Lighthouse/PageSpeed; no se afirma una mejora numérica todavía.
5. Probar carga, lectura y creación de DOCX/XLSX/PPTX/PDF antes de cualquier cambio de rendimiento en Office Studio.
6. Diseñar y probar los cambios de Workers en entorno aislado, nunca con pruebas de carga en producción.
7. Completar revisión adulta/legal antes de publicar textos legales.

## Seguridad de publicación
Esta rama no modifica `main`, GitHub Pages, Workers, D1, bindings ni secretos. No se ha desplegado ningún cambio.
