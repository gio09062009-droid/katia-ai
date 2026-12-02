# Propuesta de paleta accesible — Katia AI
**Estado:** propuesta de diseño; NO aplicada al sitio.  
**Fecha:** 2026-12-02  
**Objetivo:** corregir los pares de texto con contraste insuficiente sin romper los paneles oscuros ni el tema violeta.

## Pares de color medidos
| Uso | Color actual | Fondo | Contraste aprox. | Resultado |
|---|---|---|---:|---|
| Texto secundario general | `#806d96` | `#f3eaff` | 3.97:1 | No alcanza AA para texto normal |
| Descripción de Skills | `#d8c5e8` | `#ffffff` | 1.61:1 | Insuficiente |
| Texto secundario de Office | `#806d96` | `#130c20` | 4.13:1 | No alcanza AA para texto normal |
| Texto principal | `#302044` | `#f3eaff` | 12.73:1 | AA |
| Texto blanco en botón violeta | `#ffffff` | `#9333ea` | 5.38:1 | AA |

## Tokens candidatos
| Token | Color | Fondo de referencia | Contraste aprox. |
|---|---|---|---:|
| `--muted-light` | `#705d84` | `#f3eaff` | 5.02:1 |
| `--muted-dark` | `#a994bd` | `#130c20` | 6.95:1 |
| `--skill-description` | `#6b587e` | `#ffffff` | 6.32:1 |

## Mapeo candidato
- Superficies claras: usar `--muted-light` para textos secundarios, metadatos, subtítulos y estados vacíos.
- Superficies oscuras: usar `--muted-dark` en navegación inactiva, paneles de Office Studio y tarjetas del Tutor.
- Tarjetas blancas de Skills: usar `--skill-description` para la descripción, en lugar del lavanda claro actual.
- Mantener los colores de texto principal y botones que ya superan AA, salvo que una prueba visual encuentre otro problema.

## Precauciones
- No reemplazar globalmente `--muted`: el mismo token se usa sobre superficies claras y oscuras.
- Confirmar el color final de fondos con transparencia antes de aprobar.
- Medir estados hover, disabled, focus, errores, placeholders, bordes y controles.
- Verificar texto normal (4.5:1) y texto grande (3:1).
- Hacer captura/prueba en Android y escritorio antes de integrar.

**No se modificó CSS ni se cambió la interfaz activa.**
