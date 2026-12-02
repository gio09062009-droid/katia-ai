# Cambio coordinado de consentimiento de visitantes: versión 2

**Estado:** propuesta de despliegue coordinado. No se modificó ni desplegó el Worker activo.

## Por qué se cambia

El aviso anterior decía que los datos eran "visibles únicamente para la administración", algo que no se puede asegurar porque el registro se procesa mediante Cloudflare Workers y D1. Además, el texto no explicaba los identificadores aleatorios ni el heartbeat cada 25 segundos.

El nuevo texto explica:
- Nombre visible escrito por el visitante.
- Identificador aleatorio de visitante y de visita.
- Modelo de dispositivo, sistema operativo y navegador cuando están disponibles.
- Señal de actividad aproximadamente cada 25 segundos mientras la página está abierta.
- Intento de registrar la salida, que puede no llegar si se pierde la conexión.
- Procesamiento y almacenamiento mediante Cloudflare Workers y D1.
- Que el consentimiento de visita no cubre el contenido enviado al chat/documentos y proveedores de IA.

## Cambios ya preparados en la rama

- El aviso visible de `index.html` fue reescrito.
- El texto indica que la política completa, los plazos de conservación y el canal de eliminación siguen pendientes.
- El frontend envía `consentVersion: "visitor-privacy-2"`.

## Compatibilidad requerida en el Worker

El Worker activo `katia-visitor` actualmente exige exactamente `visitor-privacy-1` y también guarda ese valor de forma fija. Si se publica el frontend v2 antes de actualizar el Worker, la entrada será rechazada.

Para un despliegue compatible, actualizar primero el Worker para aceptar temporalmente ambas versiones y almacenar la versión recibida:

1. Reemplazar la validación estricta:
   `d.consentVersion !== "visitor-privacy-1"`

   por una validación de lista permitida:
   `!["visitor-privacy-1", "visitor-privacy-2"].includes(d.consentVersion)`

2. En el INSERT del perfil, reemplazar el valor fijo `"visitor-privacy-1"` por `d.consentVersion`. Como el valor se valida contra una lista cerrada, se conserva el control de versiones.

3. Probar en un Worker de staging que ambas versiones sean aceptadas y que una versión desconocida sea rechazada.

4. Desplegar primero el Worker compatible y después el frontend que envía v2. Mantener temporalmente v1 para clientes con HTML en caché.

5. Cuando se confirme que no quedan clientes legítimos v1, retirar v1 en una actualización posterior.

## Condiciones para publicar

- Crear/usar un entorno Worker y D1 aislados; no probar escrituras en la base productiva.
- Verificar que el texto del aviso y la versión enviada coincidan exactamente.
- Definir y publicar antes de abrir el servicio a visitantes reales: responsable adulto/entidad, canal de contacto, conservación y eliminación.
- Revisar la política final con una persona adulta responsable y asesoría local cuando corresponda.

**No desplegar solo el frontend v2:** depende del cambio compatible del Worker. No se realizó ninguna modificación en Cloudflare durante esta revisión.
