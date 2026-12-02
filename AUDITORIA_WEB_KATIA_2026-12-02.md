# Auditoría técnica inicial — Katia AI
Fecha: 2026-12-02
Repositorio: https://github.com/gio09062009-droid/katia-ai
Alcance: revisión estática del frontend y sus módulos referenciados. No se modificó el Worker ni se ejecutó una prueba dinámica completa en navegador.

## Estado general

Katia conserva su estructura actual: `index.html` (2.299 líneas), LivLiv Player, módulos de emociones y voz, Power Center, funciones de memoria y conexión con Workers. La revisión se realizó sobre la rama `main`; el respaldo previo está en `backup/pre-web-quality-2026-12-02`. Esta auditoría está en la rama `web-quality/phase-1-audit`.

## Hallazgos

### Prioridad alta — privacidad y tratamiento de datos
- La pantalla de entrada solicita un nombre y consentimiento para registrar visitas.
- El código del navegador envía al servicio `katia-visitor` el nombre elegido, identificadores de visitante/visita y datos técnicos del navegador/dispositivo (modelo, sistema operativo y navegador cuando están disponibles), además de eventos de entrada, actividad periódica y salida.
- El frontend guarda datos en `localStorage`, incluyendo historial, recuerdos, diario, gustos, nombre, preferencias y un token de sesión de memoria. También usa almacenamiento del navegador para claves de dispositivo y el modelo LivLiv.
- No se encontró una política de privacidad enlazada desde la pantalla de consentimiento ni una página de privacidad en la raíz revisada.
- Antes de redactar una política publicable hay que confirmar quién opera el sitio, un contacto público, qué datos conserva cada Worker, plazos de retención, controles de eliminación y qué proveedores procesan los mensajes. No se deben inventar esos detalles.

### Prioridad alta — revisión de seguridad pendiente
- El frontend contiene inserciones mediante `innerHTML`. Parte del contenido remoto de Katia Skills se escapa con `skillsEscape`, pero el valor escapado también se inserta en atributos `onclick`. El escape HTML por sí solo no garantiza seguridad dentro de código JavaScript inline; conviene migrar esos botones a listeners y atributos de datos seguros.
- El flujo del chat envía mensajes al Worker principal. La seguridad real de autenticación, límites, validación, almacenamiento, CORS y manejo de claves depende del Worker y no puede certificarse mirando solo este repositorio.
- Se cargan bibliotecas JavaScript desde CDN sin atributos SRI visibles en las etiquetas revisadas. Debe evaluarse fijación e integridad de dependencias antes de añadir políticas CSP.
- No se encontró una clave API literal incrustada en el frontend durante esta revisión. Las URLs de Workers son públicas por diseño; no son secretos.

### Prioridad media — SEO técnico
- Existe un título de página, pero no se encontró meta descripción ni URL canónica.
- No se encontraron datos estructurados JSON-LD, `robots.txt` ni `sitemap.xml`.
- No se encontró una página `404.html`.
- Las dos etiquetas `img` encontradas tienen texto alternativo.

### Rendimiento y accesibilidad
- El CSS y varios scripts se cargan desde el HTML principal; algunas bibliotecas externas podrían bloquear el renderizado. Medir antes de cambiar carga o atributos `defer`.
- La interfaz tiene reglas responsive para pantallas pequeñas.
- El contraste debe verificarse con mediciones WCAG; no se certifica solo por inspección visual.

## Cambios deliberadamente no realizados
- No se modificó `index.html`, el Worker, LivLiv, memoria, voz ni los módulos existentes.
- No se publicó texto legal provisional, porque faltan datos reales del responsable, contacto y retención.
- No se añadió CSP a ciegas: el sitio contiene scripts y estilos inline y una política mal configurada podría dejar partes de Katia sin funcionar.

## Próximos pasos seguros
1. Revisar el código del Worker por separado, en modo lectura, para documentar almacenamiento, retención, autenticación, CORS y límites.
2. Confirmar los datos reales del responsable del sitio y un canal público de contacto para la documentación legal.
3. Preparar una política de privacidad y aviso legal fieles al funcionamiento real, y enlazarlos desde el consentimiento.
4. Corregir el uso de `innerHTML`/handlers inline en Skills mediante listeners seguros.
5. En una fase independiente, añadir metadatos SEO, Schema, sitemap, robots, favicon y 404.
6. Medir rendimiento, contraste y accesibilidad antes de optimizar.

## Nota
Esta auditoría es técnica y preliminar; no constituye certificación de seguridad ni asesoramiento jurídico.
