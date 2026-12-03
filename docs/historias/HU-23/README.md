# HU-23 — Avisos de admisión y asignación

## Asignación

- Responsable: Brack Rivas.
- Sprint: por confirmar.
- Requerimiento: RF-14.
- Rama: `feature/hu-17-20-23-26-28-30-32`.
- Base: `main`, commit `431ad68`.

## Objetivo

Informar a la persona reportante y a quienes confirmaron el incidente cuando un reporte se admite a trámite o se asigna a una cuadrilla.

## Trabajo a desarrollar

- `administrativeNotices` deriva avisos de admisión (`municipalDecision.at`), asignación (`assignment.at`/historial) y reasignación (evento tipado o acción diferenciada en historial).
- Cada aviso contiene identificador estable, fecha, ticket, título, mensaje con el estado y enlace codificado al detalle.
- Se mantiene la autorización: solo la persona reportante o quienes confirmaron reciben los avisos.
- Los tickets secundarios heredan avisos de admisión, asignación y reasignación desde el expediente maestro; sus enlaces apuntan al maestro. Se conserva además el aviso de consolidación.
- Los avisos se muestran en el detalle y en «Mis reportes», ordenados del más reciente al más antiguo. No se agregó un contador independiente.

## Base y coordinación

Se reutilizan los timestamps de `assignment.at`, las entradas existentes en `history`, el `trackingMap` de HU-08 y las constantes de estado ya exportadas. No se modifica la persistencia ni el esquema de IndexedDB.

## Validación técnica ejecutada y resultados reales

| Comando | Resultado |
|---|---|
| `npm run lint` | 0 errores; 7 advertencias preexistentes en páginas/componentes fuera del cambio. |
| `npm test` | 36/36 pruebas aprobadas. |
| `node --test src/services/*.test.js` | 66/66 pruebas aprobadas. |
| `npm run build` | Compilación exitosa; Vite reporta el aviso existente de chunk principal mayor a 500 kB. |

Pruebas: autorización de reportante/confirmante, eventos de admisión y asignación, orden descendente, enlaces, reasignación secundaria, ticket o viewer ausente y flujo de persistencia real.

## Pendiente de validación manual

- Admitir y asignar un reporte; comprobar los avisos en el detalle y en «Mis reportes» como reportante y confirmante.
- Reasignar una orden y comprobar que el aviso refleja la nueva asignación.

## Límites e integración

El proyecto no dispone de servidor ni servicio de correo. Estos avisos se derivan de los datos guardados y solo aparecen dentro de la plataforma; no se envían correos. El buzón de avisos no es un servicio de entrega ni sustituye notificaciones externas.
