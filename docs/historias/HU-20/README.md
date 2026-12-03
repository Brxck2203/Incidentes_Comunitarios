# HU-20 — Dictamen y evidencia de cierre en la consulta pública

## Asignación

- Responsable: Brack Rivas.
- Sprint: por confirmar.
- Requerimiento: RF-12.
- Rama: `feature/hu-17-20-23-26-28-30-32`.
- Base: `main`, commit `431ad68` (verificada al iniciar la implementación).

## Objetivo

Mostrar a la persona ciudadana el dictamen técnico de desestimación o el respaldo del cierre de su ticket, sin divulgar datos personales ni información interna de la cuadrilla.

## Trabajo a desarrollar

- La vista pública ahora contiene `outcome`: dictamen de desestimación (causal, explicación y fecha) o cierre (nota, fotos válidas, fecha y dependencia).
- `lookupPublicTicket` reutiliza `buildPublicTicketView`; para tickets secundarios obtiene la decisión y el cierre del expediente maestro.
- La página pública presenta secciones accesibles de «Dictamen técnico» o «Respaldo de cierre» y un mensaje cuando falta evidencia fotográfica.
- Se excluyen responsable, persona trabajadora, identificadores privados, confirmaciones, ubicación y evidencia original del ciudadano. Una relación secundaria sin maestro disponible no inventa un resultado.
- La evidencia que no es un Blob de imagen válido se omite; los errores de renderizado de imágenes muestran una explicación accesible.

## Base y coordinación

Se reutilizan `resolveReportTracking` y `getConsolidatedTrackingForTicket` de HU-08, así como el componente `Evidence`. No se modifica la versión de IndexedDB.

## Validación técnica ejecutada y resultados reales

Pruebas agregadas:

- Unitarias: dictamen, cierre con/sin foto, datos privados y expediente maestro no disponible.
- Integración: dictamen de desestimación y respaldo de cierre de un caso maestro consultado desde su ticket secundario.
- Ejecución local al cerrar HU-20: `npm run lint`, **0 errores; 7 advertencias preexistentes**; `npm test`, **35/35 aprobadas**; `node --test src/services/*.test.js`, **62/62 aprobadas**; `npm run build`, **compilación exitosa (86 módulos)**.

## Pendiente de validación manual

- Consultar en `/consulta` un ticket desestimado y uno atendido.
- Confirmar la visualización y el texto alternativo cuando una fotografía final está dañada o no existe.

## Límites e integración

La consulta pública solo muestra los campos del resultado operativo previstos por RF-12. El texto de justificación se publica como explicación del dictamen; el prototipo no hace revisión semántica para retirar datos personales que un funcionario hubiera escrito accidentalmente ahí.
