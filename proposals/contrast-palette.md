# Revisión de contraste accesible — Katia AI
**Estado:** ajustes de contraste aplicados en la rama de auditoría; validación visual en dispositivos pendiente.  
**Fecha:** 2026-12-02  
**Objetivo:** mejorar legibilidad de textos secundarios en los temas claro y oscuro sin alterar la identidad violeta ni el diseño del avatar 2.5D.

## Hallazgos estáticos y mediciones
Contraste calculado con la fórmula de luminancia relativa WCAG. Para texto normal se usa como referencia AA de 4.5:1.

| Elemento | Antes | Fondo de referencia | Antes | Después | Resultado |
|---|---|---|---:|---:|---|
| Texto pequeño de cabecera/proveedor | `#806d96` | `#fcf9ff` | 4.43:1 | `#705d84` | 5.61:1 |
| Placeholder del campo de chat | `#9b88ad` | `#faf7ff` | 3.04:1 | `#756483` | 5.07:1 |
| Texto del pie | `#806d96` | `#f3eaff` | 4.62:1 | `#705d84` | 5.02:1 |
| Estado secundario en tema oscuro | tonos de tema claro | `#21152f` | variable | `#a994bd` | 6.31:1 |

Otros pares ya favorables revisados:
- Texto principal `#302044` sobre `#f3eaff`: aproximadamente 12.73:1.
- Descripción de tarjetas de Skills `#665477` sobre blanco: aproximadamente 6.78:1.
- Texto claro `#b9a7cb` sobre `#130c20`: aproximadamente 8.58:1.

## Cambios aplicados
- En `index.html`: se oscurecieron los textos secundarios de cabecera/proveedor y pie, y el placeholder del campo de chat.
- En `assets/katia-enhancements.css`: se fijó un color secundario lavanda legible para el estado del avatar, subtítulos de chat, estado del proveedor y pie cuando está activo `body.katia-dark`.

## Elementos conservados
No se alteraron el color principal violeta, los fondos, las tarjetas, los botones, los estados funcionales, el modelo LivLiv, el canvas ni las animaciones. No se modificó el Worker ni la base de datos.

## Límites de la validación
Las mediciones son de pares de color estáticos representativos. Aún falta comprobar visualmente hover, disabled, focus, errores, elementos con transparencia, controles del reproductor LivLiv y la apariencia real en Chrome/TalkBack en Android. Los degradados deben revisarse en sus puntos de menor contraste.

**Resultado:** mejoras concretas aplicadas y medidas en la rama aislada; no se declara una certificación WCAG completa.
