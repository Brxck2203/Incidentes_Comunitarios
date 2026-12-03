# HU-26 — Inconformidad por persistencia del incidente

## Asignación

- Responsable: Brack Rivas.
- Sprint: por confirmar.
- Requerimiento: RF-15.
- Rama: `feature/hu-17-20-23-26-28-30-32`.
- Base: `main`, commit `431ad68`.

## Objetivo

Permitir que una persona reportante o confirmante avise que el incidente persiste después del cierre técnico y generar una alerta para revisión municipal.

## Trabajo desarrollado

- Se agregó `closureDispute` al mismo reporte de IndexedDB v2; no se modificó la versión ni el almacén.
- La observación debe tener de 10 a 500 caracteres después de recortarse. El servicio verifica autorización, cierre técnico «Atendido», plazo de 72 horas, archivo definitivo e inconformidades duplicadas.
- Se guarda la inconformidad con estado `open`, historial y auditoría; la observación solo aparece en la vista municipal.
- Una inconformidad abierta impide archivar el expediente. Al marcarla como `reviewed`, se habilita de nuevo la confirmación si aún está dentro del plazo.
- La recepción municipal muestra el conteo, filtro y distintivo de inconformidades abiertas. Gestor y administrador pueden revisar y marcar una como revisada.
- Un ticket secundario autorizado registra y revisa la inconformidad desde el maestro. El seguimiento secundario solo propaga fecha, observación y estado; no revela la identidad de quien la reportó.
- La revisión no reabre ni cambia el estado del reporte: únicamente registra la revisión y su auditoría.

## Base y decisiones

Se reutilizan `isAuthorizedCitizen`, la constancia de HU-25, `addAudit`, las notificaciones locales y la política de permisos de `accessControl.js`. No existe una utilidad compartida para abrir `reporte-ciudadano`; se mantiene una copia acotada del patrón de IndexedDB utilizado por HU-25, como permite el plan.

## Validación técnica ejecutada y resultados reales

| Comando | Resultado |
|---|---|
| `npm run lint` | 0 errores; 7 advertencias preexistentes en páginas/componentes fuera del cambio. |
| `npm test` | 38/38 pruebas aprobadas. |
| `node --test src/services/*.test.js` | 69/69 pruebas aprobadas en la ejecución aislada. |
| `npm run build` | Compilación exitosa; Vite conserva el aviso de chunk principal mayor a 500 kB. |

El test de rendimiento del mapa de calor (HU-29) excedió su umbral una vez durante ejecuciones concurrentes; al repetir la suite de servicios sin carga concurrente, pasó. No se modificó ese test ni el mapa.

## Pendiente de validación manual

- Cerrar un reporte, enviar una inconformidad como reportante y como confirmante y verificar el aviso en `/recepcion`.
- Confirmar que no se permita archivar mientras la inconformidad siga abierta.
- Marcar la alerta como revisada y confirmar que no se reabra el expediente y que la confirmación ciudadana vuelva a estar disponible dentro del plazo.
- Repetir el flujo desde un ticket secundario consolidado y verificar que se actualice el expediente maestro.

## Límites

La decisión por defecto es no reabrir el expediente ni volverlo a «Asignado»: la alerta solo solicita revisión municipal. IndexedDB y los permisos del navegador son locales y no constituyen una autenticación o auditoría segura en producción; el servicio externo y la seguridad del servidor quedan fuera del prototipo.
