# HU-28 — Exportación del tablero estadístico

## Asignación

- Responsable: Brack Rivas.
- Sprint: por confirmar.
- Requerimiento: RF-16.
- Estimación del documento: por confirmar.
- Rama: `feature/hu-17-20-23-26-28-30-32`.
- Base: `431ad68`.

## Objetivo

Permitir descargar el tablero estadístico municipal en PDF o CSV, conservando los filtros, el resumen, las tablas y las notas de exclusión calculadas desde los reportes persistidos.

## Trabajo desarrollado

- `statisticsExport.js` genera un modelo neutral compartido por los dos formatos, construye CSV RFC 4180 con BOM UTF-8 y protege las celdas de texto contra fórmulas.
- `statisticsPdf.js` renderiza el mismo modelo como documento PDF y se carga mediante importación dinámica únicamente al solicitar la exportación.
- `StatisticsExportMenu.jsx` ofrece las opciones de descarga en la cabecera del tablero, deshabilitándolas durante la carga, ante errores de filtros o cuando no hay datos. Los fallos de exportación se muestran de forma accesible.
- La dependencia `jspdf` se eligió porque permite generar el documento localmente en el navegador, sin un backend ni servicios remotos. Es una biblioteca mantenida y con licencia MIT; la importación dinámica evita incluir su tamaño (~400 kB minificados) en el paquete inicial.

## Base y coordinación

- `StatisticsDashboardPage.jsx` utiliza `computeMunicipalStatistics` y pasa sus filtros y resultados al exportador sin recalcular estadísticas en la interfaz.
- No se agregan permisos: la ruta `/estadisticas` ya está protegida.
- El prototipo almacena y procesa los datos localmente; los reportes exportados no incluyen identificadores personales.

## Validación técnica ejecutada y resultados reales

- `npm run lint`: **0 errores; 7 advertencias preexistentes**.
- `npm test`: **40/40 pruebas aprobadas**, incluida `tests/HU-28.test.js`.
- `node --test src/services/*.test.js`: **77/77 pruebas aprobadas**, incluidas las pruebas del modelo, CSV y PDF.
- `npm run build`: **compilación exitosa**, 297 módulos transformados. La salida contiene el módulo PDF en un chunk dinámico; Vite también reporta su advertencia habitual sobre el chunk principal mayor a 500 kB.
- El test de PDF verificó que el renderizador produce bytes cuya firma comienza con `%PDF`.

## Límites e integración

La exportación opera con las estadísticas locales del navegador y no reemplaza un mecanismo de almacenamiento o envío institucional. **Pendiente de validación manual:** descargar y abrir CSV y PDF en el navegador, con y sin filtros, y revisar su visualización en hojas de cálculo y lectores PDF.
