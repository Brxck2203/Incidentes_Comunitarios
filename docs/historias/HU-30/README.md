# HU-30 — Comparación de concentración entre periodos

## Asignación

- Responsable: Brack Rivas.
- Sprint: por confirmar.
- Requerimiento: RF-17.
- Estimación del documento: por confirmar.
- Rama: `feature/hu-17-20-23-26-28-30-32`.
- Base: `431ad68`.

## Objetivo

Comparar las zonas con reportes georreferenciados de dos periodos para identificar cambios y posibles reducciones en sectores atendidos.

## Trabajo desarrollado

- `compareHeatmapPeriods` valida ambos rangos inclusivos, advierte si se traslapan y usa la misma cuadrícula para unir celdas por ID. Calcula conteos, diferencia, porcentaje, tendencia, zonas con mayor cambio y reducciones.
- Los reportes se particionan por fecha en una pasada; cada periodo se agrega con `buildIncidentHeatmap`.
- La comparación se integra dentro de `IncidentHeatmapView`, reutilizando su mapa Leaflet. Incluye filtros de categoría, selección de rangos, capa de tendencia, resumen, leyenda textual, tabla accesible y estado sin coincidencias.
- El tablero `/estadisticas` ahora presenta directamente el mapa de calor HU-29 además de su panel de comparación. Se corrigió así una diferencia entre el código real y la suposición del plan: el mapa existente no estaba integrado en el tablero activo.
- No existe catálogo de barrios; cada zona continúa identificada por la celda geográfica (~220 m), sin asignar nombres no disponibles.

## Base y coordinación

- Se reutilizan las fechas y la cuadrícula fija de `buildIncidentHeatmap`, preservando sus filtros de categoría, deduplicación y exclusiones.
- Los periodos pueden superponerse; se permite la comparación y se informa el traslape.
- No se modifican la persistencia ni el esquema de IndexedDB.

## Validación técnica ejecutada y resultados reales

- `npm run lint`: **0 errores; 7 advertencias preexistentes**.
- `npm test`: **41/41 pruebas aprobadas**, incluida la integración HU-30 desde IndexedDB simulado.
- `node --test --test-concurrency=1 src/services/*.test.js`: **82/82 pruebas aprobadas**, incluida la comparación de 2 500 reportes en menos de 250 ms tras calentar el cálculo con una muestra pequeña.
- `npm run build`: **compilación exitosa**, 302 módulos transformados. Vite informa que el chunk principal supera 500 kB; la dependencia PDF se mantiene en un chunk dinámico.
- En ejecución concurrente, varios tests de rendimiento existentes superaron sus umbrales de 250 ms; la ejecución secuencial aprobó todos los tests.

## Límites e integración

El mapa requiere conexión para cargar las teselas de OpenStreetMap. Las zonas son celdas de coordenadas, no barrios oficiales. **Pendiente de validación manual:** comparar dos rangos reales en `/estadisticas`, probar periodos superpuestos, cambiar categoría, revisar la leyenda, la tabla en móvil y los detalles emergentes del mapa.
