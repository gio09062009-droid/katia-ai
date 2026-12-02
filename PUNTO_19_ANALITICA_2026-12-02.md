# Katia AI — Punto 19/20: analítica instalada
**Fecha:** 2026-12-02  
**Rama documental:** `web-quality/phase-1-audit`  
**Estado:** auditoría estática completada; seguimiento básico existente, analítica de comportamiento incompleta.  
**Alcance:** revisión de `index.html` en la rama `web-quality/phase-1-audit`, especialmente el bloque `VISITOR LOG · Katia AI` y su integración con `https://katia-visitor.gio09062009.workers.dev/api/visit`. No se modificaron el sitio, los Workers, D1, bindings, secretos ni producción.

## 1. Resultado ejecutivo

Katia **sí tiene un sistema propio de registro de visitas**, por lo que no parte de cero. El frontend envía eventos `entry`, `heartbeat` y `exit` al Worker `katia-visitor`. También genera identificadores aleatorios de visitante y visita, y recoge información disponible del dispositivo/navegador.

Sin embargo, esto es principalmente un registro de visitas y actividad de sesión. En el código inspeccionado no se encontró integración visible de Google Analytics, Google Tag Manager, Plausible, Umami, Matomo, PostHog u otra plataforma de analítica de comportamiento; tampoco se encontró instrumentación que registre qué secciones o botones utiliza cada visitante. No se verificó un panel de estadísticas ni informes agregados disponibles para el propietario.

**Veredicto:** punto 19 **parcialmente cumplido**. Existe medición básica de entradas y sesiones, pero falta analítica útil de uso y un panel/informe que permita interpretar esos datos.

## 2. Evidencia encontrada en el frontend

En `index.html` (bloque aproximado líneas 2478–2560):
- El endpoint de registro es `/api/visit` del Worker `katia-visitor`.
- Al entrar, envía `event: "entry"`, `visitorId`, `visitId`, el nombre visible introducido, consentimiento y versión del consentimiento.
- Intenta obtener modelo del dispositivo, sistema operativo y navegador cuando el navegador lo permite; si no, registra “No disponible” o el dato que puede inferir del user agent.
- Envía `heartbeat` cada 25 segundos mientras la sesión está activa.
- Envía `exit` al producirse `pagehide`, usando `sendBeacon` cuando está disponible.
- El identificador persistente de visitante se guarda en `localStorage` como `katia_visitor_id_v1`; el identificador de visita se genera para cada entrada.

Esto permite construir métricas básicas como visitas registradas, sesiones y actividad aproximada. La confirmación de qué informes o agregaciones se pueden consultar depende también del Worker y del esquema/consultas de D1; no se certifica aquí la existencia de un dashboard.

## 3. Lo que falta para considerar completa la analítica

- Métricas agregadas y fáciles de consultar: visitas por día, visitantes recurrentes, sesiones y duración aproximada.
- Eventos de navegación/uso que aporten valor (por ejemplo, apertura de Office Studio o uso de Tutor), solo si se justifican y documentan.
- Un panel privado o informes periódicos para consultar tendencias sin exponer datos personales.
- Definiciones claras de retención, eliminación y acceso a los registros.
- Verificación de que los eventos se guardan correctamente y de que las métricas no cuentan duplicados por reintentos o sesiones repetidas.

No se debe añadir seguimiento de cada clic, grabación de sesiones, fingerprinting ni recopilación excesiva: las métricas deben ser proporcionales a la finalidad del sitio.

## 4. Privacidad y consentimiento: observación importante

El formulario de entrada informa que se registra el nombre escrito y ciertos identificadores, y solicita consentimiento. También indica que la política completa, los plazos de conservación y el canal para solicitudes de eliminación siguen pendientes de definición. Por eso, antes de ampliar la analítica hay que completar y hacer coherente la información de privacidad: qué datos se recogen, para qué, durante cuánto tiempo, quién puede acceder y cómo solicitar su eliminación.

No se recomienda instalar una plataforma de terceros por defecto. Primero conviene definir las métricas necesarias y evaluar una opción ligera que minimice datos y cookies, respetando la elección del visitante y la normativa aplicable.

## 5. Validación y límites

- Se hizo inspección estática del código fuente en la rama de auditoría.
- Se identificaron los eventos y datos enviados desde el navegador al Worker.
- No se consultó ni modificó la base D1 para comprobar conteos reales.
- No se inició sesión en un panel de analítica ni se verificó un dashboard.
- No se ejecutaron pruebas de tráfico, seguimiento en navegador ni mediciones en producción.
- La ausencia de etiquetas conocidas en el archivo inspeccionado no descarta que existan informes externos o servicios configurados fuera del repositorio.

## 6. Recomendación

Mantener el registro propio actual y, en una fase posterior autorizada:
1. Verificar en un entorno de lectura qué tablas/eventos conserva D1 y qué consultas agregadas existen.
2. Definir un conjunto pequeño de métricas útiles, sin rastrear innecesariamente a las personas.
3. Completar la política de privacidad, retención y eliminación antes de ampliar la recolección.
4. Si hace falta un panel, evaluar una solución ligera y respetuosa con la privacidad o crear un panel privado sobre datos agregados.
5. Probar en un entorno aislado y no desplegar cambios sin autorización explícita.

## 7. Decisión de auditoría

**Punto 19: parcialmente cumplido — existe registro básico de visitas/sesiones; falta analítica de comportamiento, informes/panel verificado y completar la documentación de privacidad.**

No se implementó ninguna herramienta nueva ni se modificó el sitio o los servicios activos. La rama `main`, GitHub Pages, Workers y bases de datos permanecen intactos.
