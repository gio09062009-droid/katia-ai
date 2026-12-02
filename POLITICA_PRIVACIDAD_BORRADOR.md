# Katia AI — Borrador de política de privacidad
**Estado:** borrador interno de auditoría. No publicar todavía.  
**Fecha de revisión:** 2026-12-02  
**Rama:** `web-quality/phase-1-audit`

> Este documento describe hallazgos del código revisado. No es asesoramiento legal ni una declaración de cumplimiento. Los campos marcados como PENDIENTE deben resolverse antes de publicar una política definitiva.

## 1. Quién opera Katia
- Nombre público del proyecto: Katia AI.
- Autoría/créditos: se puede mostrar el seudónimo elegido por su creador.
- **PENDIENTE:** identificar a la persona adulta responsable o entidad que corresponda, junto con un medio de contacto. No publicar datos personales del creador menor de edad.

## 2. Datos que el código actual recopila o utiliza

### Registro de visitantes
Antes de entrar, la interfaz solicita:
- Nombre visible introducido por el visitante (máximo 60 caracteres; no se verifica como identidad real).
- Consentimiento para el registro descrito en pantalla.

El navegador genera identificadores de visitante y de visita. El código envía al Worker de registro:
- Evento de entrada, latido periódico y salida.
- Identificadores de visitante y visita.
- Nombre visible en el evento de entrada.
- Modelo del dispositivo, sistema operativo y navegador, cuando el navegador los proporciona.
- La hora de entrada/salida y duración se gestionan en el servicio de registro; la salida puede no llegar si se pierde la conexión.

En la rama de auditoría se actualizó el aviso a la versión visitor-privacy-2: explica los identificadores aleatorios, los datos técnicos disponibles, el heartbeat aproximado cada 25 segundos, el procesamiento mediante Cloudflare Workers/D1 y que el consentimiento de visitas no cubre el contenido del chat/documentos. El Worker activo todavía exige visitor-privacy-1; por eso el nuevo texto no debe publicarse hasta desplegar primero un Worker compatible que acepte ambas versiones. La política completa y el canal de solicitudes siguen pendientes.

### Datos guardados en el navegador
El código guarda en `localStorage` elementos como:
- Historial de conversación y sesiones de chat.
- Memorias locales y token de sesión de memoria.
- Diario y gustos.
- Nombre introducido, proveedor de IA seleccionado y voz elegida.
- Preferencias de apariencia, idioma, tono y tamaño de texto.
- Skills instaladas (metadatos).

El modelo de avatar LivLiv y una identidad criptográfica de Skills usan `IndexedDB`. El código del avatar indica que el modelo se conserva localmente y no se sube al servidor.

### Memoria remota y base de datos
La aplicación se conecta a un Worker separado de memoria:
- Crea una sesión y conserva un token Bearer en el almacenamiento local.
- Lee y sincroniza memorias.
- Puede importar memorias locales antiguas.
- Permite solicitar la eliminación lógica de recuerdos individuales o de todas las memorias del usuario.
- El código crea sesiones con caducidad de 365 días.
- El token se almacena como hash en la base de datos, no como token en texto plano.
- El Worker actual no ofrece una ruta para borrar por completo el perfil, preferencias, conversaciones, auditoría y todas las sesiones de una persona.

La base D1 está compartida entre los Workers de visitantes y memoria. En la consulta de auditoría del 2026-12-02 se encontraron 6 perfiles de visitantes y 40 visitas. Las tablas remotas de perfiles de memoria, sesiones, memorias, conversaciones y auditoría no tenían filas en ese momento. Son cifras puntuales y pueden cambiar.

**Importante sobre el borrado:** las rutas de memoria actualizan `deleted_at`; no eliminan físicamente las filas. Además, D1 ofrece Time Travel (recuperación a un punto anterior) de forma automática. La ventana documentada depende del plan de Cloudflare: 7 días en Free o 30 días en Paid. Por lo tanto, no se debe prometer borrado físico inmediato de todas las copias/historiales al eliminar un registro de la base activa.

### Registro de visitantes: conservación y borrado
El Worker de visitantes actual inserta y actualiza perfiles/visitas, pero no expone una ruta de consulta, corrección o eliminación para el propio visitante. En el código revisado no se encontró una rutina de vencimiento, limpieza programada ni triggers de base de datos para purgar esos registros. El panel administrativo consultado permite ver estadísticas y visitas, pero sus rutas autenticadas son de lectura y no incluyen borrado.

**PENDIENTE CRÍTICO:** definir un plazo de conservación y construir, probar y documentar un procedimiento seguro de solicitud de eliminación antes de publicar una promesa de borrado.

### Conversaciones, documentos y tutor
El navegador envía solicitudes al Worker de Katia:
- En chat, incluye hasta los últimos 20 mensajes, el proveedor seleccionado (Groq, Gemini o automático) y contexto de Katia.
- El módulo de expresiones puede enviar hasta 8 mensajes recientes para clasificar el tono.
- Las tareas de documentos pueden enviar texto del documento (hasta 50.000 caracteres) e instrucciones (hasta 12.000 caracteres).
- El Tutor envía temas, nivel, objetivos y datos de la actividad educativa.

El código frontend confirma el envío al Worker, pero no basta para verificar qué registros conserva el Worker ni qué datos exactos recibe cada proveedor externo.

## 3. Proveedores y servicios externos observados
- GitHub Pages: alojamiento de la web.
- Cloudflare Workers y D1: procesamiento de solicitudes de chat, registro de visitas y memoria remota.
- Groq y Google Gemini: proveedores seleccionables/posibles para respuestas de IA según la configuración y el Worker.
- CDNs/bibliotecas: jsDelivr, cdnjs y unpkg.
- Avatar LivLiv: reproductor servido desde jsDelivr y modelo descargado desde GitHub.
- Voz Piper: motor/modelo descargado desde el sitio de Piper y Hugging Face.

No se encontró en el código revisado una integración visible de Google Analytics, Google Tag Manager, Hotjar, Meta Pixel ni uso directo de `document.cookie`. Esto no descarta cookies o registros técnicos gestionados por el alojamiento, CDN, navegador o servicios externos.

## 4. Finalidades
Según las funciones observadas:
- Permitir el acceso y personalizar la experiencia.
- Mantener historial, preferencias, diario, gustos y memorias.
- Responder conversaciones y procesar documentos/actividades del Tutor.
- Registrar visitas y funcionamiento básico de la sesión.
- Cargar avatar, bibliotecas y voz.

## 5. Conservación y eliminación
**PENDIENTE CRÍTICO:** definir plazos concretos para los registros de visitantes, memorias remotas, registros técnicos y copias/historiales de recuperación. No afirmar que los datos se eliminan automáticamente mientras no exista y se verifique ese mecanismo.

El visitante debe recibir un procedimiento claro para:
- Consultar o corregir datos cuando corresponda.
- Solicitar eliminación de su registro de visitante.
- Eliminar memorias remotas y datos locales.
- Revocar una sesión/token cuando corresponda.

La eliminación de datos del navegador no elimina por sí sola los datos remotos. Borrar una memoria individual no equivale a borrar el historial de visitas, el perfil completo, las conversaciones ni los historiales de recuperación de la base de datos.

## 6. Seguridad
Se observan conexiones HTTPS y uso de Workers separados. El panel administrativo revisado exige contraseña y TOTP y expone estadísticas/visitas a una sesión autenticada; el código consultado no implementa operaciones de borrado. Esto no permite prometer seguridad absoluta. Antes de publicar, verificar controles de acceso al panel administrativo, límites de acceso a registros, configuración de base de datos, gestión de secretos, recuperación y respuesta ante incidentes.

## 7. Menores de edad
**PENDIENTE DE REVISIÓN ADULTA Y LEGAL.** Definir las condiciones de uso por menores, el mecanismo apropiado de información/consentimiento y el tratamiento de datos conforme a la normativa aplicable. No solicitar datos innecesarios ni publicar datos personales del creador menor.

## 8. Información que falta para una versión publicable
1. Identidad y contacto del responsable adulto/entidad.
2. País/jurisdicción y alcance del servicio.
3. Plazos de conservación de cada sistema (visitantes, memoria, logs, copias e historial de recuperación).
4. Procedimiento y canal para solicitudes de acceso, corrección y eliminación.
5. Confirmación de las prácticas de registro y retención de Cloudflare, Groq y Google Gemini aplicables a las cuentas/configuración usadas.
6. Confirmación de si se habilitará analítica o se añadirán nuevos servicios.
7. Revisión final por una persona adulta responsable y, si es posible, asesoría legal local.

## 9. Límites de esta auditoría
Esta revisión combina análisis estático del frontend y lectura del código/configuración desplegados de `katia-visitor`, `katia-memory` y `katia-admin`, más consultas agregadas de solo lectura a D1. No se inspeccionaron los registros de contenido de visitantes ni se consultaron los paneles internos de Groq/Gemini. Tampoco se verificó el plan contratado de Cloudflare. Por eso, los puntos pendientes no deben convertirse en promesas dentro de una política pública hasta verificarlos.
