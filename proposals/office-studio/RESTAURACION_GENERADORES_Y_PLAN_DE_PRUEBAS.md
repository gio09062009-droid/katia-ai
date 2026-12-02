# Office Studio — restauración de generadores (2026-12-02)

## Alcance
Se reemplazaron los cuatro generadores vacíos encontrados en `index.html` de la rama `web-quality/phase-1-audit`:
- Word: usa la biblioteca `docx` cargada en el HTML y genera un DOCX con párrafos, títulos Markdown y listas sencillas.
- Excel: interpreta filas separadas por tabulaciones y hojas delimitadas por `### HOJA: Nombre`; genera un XLSX.
- PowerPoint: interpreta bloques de diapositivas delimitados por `## Título`; genera un PPTX con título y contenido.
- PDF: genera un PDF A4 con ajuste de línea y salto de página.

## Límites conocidos
- Son exportadores básicos de texto estructurado; no reproducen el diseño original de un archivo DOCX/XLSX/PPTX/PDF.
- La lectura y modificación de documentos existentes sigue dependiendo de los lectores actuales y del Worker.
- Los PDF escaneados sin capa de texto no se convierten mediante OCR.
- El exportador Excel espera tabulaciones para separar columnas y encabezados `### HOJA:` para separar hojas.
- El exportador PowerPoint espera `## Título` para separar diapositivas.

## Estado de verificación
- [x] Se confirmó en el código de `main` que las cuatro funciones estaban vacías.
- [x] Se implementaron las cuatro funciones solamente en `web-quality/phase-1-audit`.
- [x] Se revisó que las bibliotecas correspondientes ya están incluidas en el HTML: PptxGenJS 4.0.1, SheetJS, jsPDF 2.5.1 y docx 8.5.0.
- [x] Se verificó en la documentación oficial de PptxGenJS que el bundle de navegador expone `PptxGenJS` en `window`.
- [x] Se verificó en documentación oficial que `writeFile({ fileName })` descarga en navegador, que docx define el global `docx` y ofrece `Packer.toBlob`, y que SheetJS ofrece `XLSX.writeFile` para descargas web.
- [x] Se ejecutó una comprobación sintáctica de los dos bloques JavaScript inline del HTML auditado: sin errores de sintaxis.
- [x] Se reforzó la generación Excel para evitar nombres de hojas duplicados o mayores a 31 caracteres.
- [x] Se reforzaron los saltos de página PDF para que las líneas largas avancen de página individualmente.
- [ ] Falta prueba real en navegador Android y apertura de los cuatro archivos generados en sus aplicaciones compatibles.
- [ ] Falta probar con entradas grandes, caracteres acentuados, varias hojas y varias diapositivas.

## Pruebas manuales obligatorias antes de integrar
1. Crear un DOCX con título, párrafos y viñetas; descargarlo y abrirlo.
2. Crear un XLSX con dos columnas y dos hojas usando `### HOJA: Ventas` y `### HOJA: Resumen`; verificar datos y nombres de hojas.
3. Crear un PPTX con dos bloques `## Diapositiva 1` y `## Diapositiva 2`; abrirlo y revisar que no haya texto cortado.
4. Crear un PDF con varias páginas y tildes; abrirlo y comprobar saltos de página.
5. Probar la descarga en Android Chrome y verificar que cada archivo tenga extensión correcta.

## Seguridad de cambios
No se modificó `main`, no se desplegó GitHub Pages y no se modificó ningún Cloudflare Worker. La restauración queda aislada en la rama de auditoría hasta completar las pruebas manuales.
