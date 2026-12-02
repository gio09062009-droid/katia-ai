# Katia AI — Diseño seguro de acceso, conservación y eliminación de datos de visitantes
**Fecha:** 2026-12-02  
**Estado:** diseño pendiente; NO implementado ni desplegado.  
**Objetivo:** definir un flujo comprensible y seguro antes de prometer derechos de acceso o borrado en una política pública.

## 1. Situación actual confirmada
- El navegador genera un `visitorId` y lo guarda en `localStorage`.
- El `visitorId` se envía al Worker en los eventos `entry`, `heartbeat` y `exit`.
- El `visitId` se genera para cada visita.
- El ID usa `crypto.randomUUID()` cuando está disponible, pero tiene un fallback basado en `Math.random()`; por ello no debe tratarse como una credencial de seguridad.
- El Worker registra nombre visible, identificadores, modelo de dispositivo cuando está disponible, sistema operativo, navegador y marcas de tiempo.
- No existe un endpoint de borrado para visitantes.
- El formulario no muestra todavía una política completa ni explica claramente identificadores y latidos cada 25 segundos.

## 2. Por qué no crear un DELETE por visitorId solamente
El `visitorId` es un identificador de aplicación, no una autenticación de titular. Además, su fallback actual no es criptográficamente seguro. Un endpoint que borre por `visitorId` sin prueba adicional podría permitir borrados no autorizados si un ID se filtra o se adivina.

No se debe exponer un endpoint que acepte únicamente `visitorId`, nombre visible o `visitId`.

## 3. Diseño recomendado para nuevos visitantes
### Credencial de eliminación independiente
1. El navegador genera un token aleatorio de 256 bits con `crypto.getRandomValues()`. Si la API criptográfica no está disponible, no se ofrece el flujo automático; no usar `Math.random()` como fallback.
2. El token se envía únicamente por HTTPS durante el registro inicial.
3. El Worker guarda en D1 solo el hash SHA-256 del token, nunca el token original.
4. El token original se conserva localmente como credencial bearer para solicitar eliminación desde ese mismo navegador.
5. Se muestra al usuario que borrar los datos del navegador o perder el token puede impedir el autoservicio; debe existir un canal alternativo de contacto administrado por una persona adulta.

### Endpoint de solicitud
- Ruta propuesta: `POST /api/privacy/delete-request`.
- Requiere `visitorId` y token de eliminación.
- Debe tener límites de frecuencia y respuestas que no revelen si un visitorId existe.
- Debe eliminar de forma transaccional el perfil y sus visitas asociadas solo si el hash del token coincide.
- Debe evitar registrar el token, el nombre, el visitorId completo o el contenido de la solicitud en logs.
- Debe protegerse frente a CSRF/orígenes no esperados; CORS por sí solo no es autenticación.
- Debe confirmar la acción al usuario sin exponer datos de terceros.

**Esto requiere migración de D1, cambios coordinados en el frontend, pruebas de integración y revisión de seguridad. No implementar directamente en producción.**

## 4. Visitantes ya registrados
Los registros existentes no tienen credencial de eliminación independiente. No se debe asignar una credencial nueva basándose solo en un visitorId recibido sin evaluar el riesgo de suplantación.

Alternativas:
- Un canal de solicitud administrado por el responsable adulto, con un proceso de verificación proporcional y sin pedir documentos sensibles innecesarios.
- Una migración asistida solo si se puede verificar de forma razonable el control del navegador que contiene el identificador original.
- Si no se puede verificar, no afirmar que el autoservicio cubre los registros antiguos.

## 5. Conservación y borrado
Antes de publicar la política, la persona responsable debe decidir y documentar:
- Plazo de conservación de perfiles de visitantes.
- Plazo de conservación de visitas y datos técnicos.
- Plazo de conservación de logs de Workers.
- Plazo/ventana de recuperación de D1 y cualquier copia exportada.
- Qué ocurre con las filas de limitación de frecuencia.
- Qué datos quedan en servicios externos y bajo qué condiciones.

La eliminación de la base activa no implica que el dato desaparezca instantáneamente de la ventana de recuperación Time Travel. La política debe explicarlo con precisión y no prometer eliminación física inmediata de todas las copias.

No fijar un plazo arbitrario en el código ni en la política sin confirmar finalidad, obligaciones aplicables, plan de Cloudflare y capacidad real de borrado.

## 6. Minimización de datos recomendada
Revisar si Katia realmente necesita:
- El modelo exacto del dispositivo (posible reducirlo a familia de dispositivo o no guardarlo).
- Versiones exactas de navegador y sistema operativo (posible guardar solo familia).
- Nombre visible obligatorio (considerar alias opcional si el producto lo permite).
- Heartbeat cada 25 segundos (mantener solo si el cálculo de duración lo necesita; evaluar intervalo menos frecuente).

No cambiar estos campos sin revisar cómo los usa el panel administrativo y sin autorización para la modificación.

## 7. Texto propuesto para el aviso de entrada
**Borrador sujeto a revisión adulta/legal y a completar los campos pendientes:**

“Para registrar la visita, Katia procesa el nombre o alias que ingresás, identificadores aleatorios de visitante y de visita, datos técnicos del navegador y dispositivo cuando están disponibles, y marcas de tiempo de entrada, actividad periódica y salida. Estos datos se envían al servicio de Katia alojado en Cloudflare y son accesibles para la administración del proyecto. La hora de salida puede ser aproximada si se pierde la conexión. Consultá la Política de privacidad para conocer el plazo de conservación y cómo solicitar acceso, corrección o eliminación: [enlace a política]. Contacto del responsable: [contacto adulto/entidad].”

No publicar este texto hasta completar el plazo de conservación, contacto y política definitiva.

## 8. Lista de aprobación previa a implementación
- [ ] Responsable adulto/entidad y contacto definidos.
- [ ] Plazos de conservación acordados.
- [ ] Migración de D1 revisada y respaldada.
- [ ] Token de eliminación probado en navegadores compatibles.
- [ ] Flujo de visitantes antiguos definido.
- [ ] Borrado transaccional probado en D1 aislada.
- [ ] Ventana de recuperación/backups explicada.
- [ ] Logs y secretos revisados.
- [ ] Revisión adulta/legal completada.
- [ ] Autorización explícita del creador antes de cualquier despliegue.
