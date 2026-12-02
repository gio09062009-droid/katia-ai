# Katia Brain — propuestas de hardening

- `STREAM_BODY_AND_RATE_LIMIT.md`: límite real del cuerpo por stream, rate limit antes de parsear y tratamiento de fallos del limitador.

Estado: análisis estático y propuestas solamente. No se modificó ni desplegó `katia-braine`. No existe un Worker de staging funcional con bindings aislados para probar estos cambios.


Validación local de la propuesta: `read-json-stream.js` pasó `node --check` y pruebas smoke de JSON válido, cuerpo sobredimensionado, JSON malformado y Content-Length no numérico. No se ha probado en el runtime de Workers.
