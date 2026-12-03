# HU-17 — Bandeja móvil de órdenes de cuadrilla

## Asignación

- Responsable: Brack Rivas.
- Sprint: por confirmar.
- Requerimiento: RF-11.
- Rama: `feature/hu-17-20-23-26-28-30-32`.
- Base: `main`, commit `431ad68`.

## Objetivo

Ofrecer al encargado de cuadrilla una bandeja móvil de órdenes asignadas con evidencia y ubicación, y permitir registrar el inicio de la atención.

## Trabajo desarrollado

- Se creó `/cuadrilla`, protegida por `RouteAccessGuard`, con acceso a órdenes para la cuadrilla de la sesión; gestor y administrador pueden consultar todas las asignadas.
- La selección incluye solo estados «Asignado» y «En atención» y excluye tickets secundarios. La prioridad reutiliza `priorityInfo`; los empates se ordenan por distancia si hay ubicación y, si no, por vencimiento y antigüedad.
- La geolocalización se solicita al tocar «Ordenar por cercanía». Si no está disponible o se rechaza, la lista sigue funcionando por fecha límite y antigüedad.
- Cada tarjeta muestra ticket, categoría, severidad, dependencia, fecha límite, coordenadas, mapa, enlace de direcciones a OpenStreetMap y evidencia original (fotos y audio).
- «Iniciar atención» confirma la acción, cambia el estado a «En atención», registra historial y auditoría con rol `cuadrilla`, y actualiza la bandeja. «Abrir orden y cerrar» reutiliza el formulario de cierre de `/recepcion/:ticket`.
- Se añadió el permiso `crew-start-attention`, el enlace de navegación por perfil y la nueva ruta inicial autorizada para cuadrilla. El acceso a recepción y auditoría sigue denegado para ese rol.
- La bandeja se actualiza al recibir cambios locales y al recuperar el foco.

## Base y coordinación

Se reutilizan `priorityInfo`, `calculateDistanceMeters`, `hasValidCoordinates`, `Evidence`, `LocationMap`, el repositorio y las notificaciones locales. El inicio de atención usa la transacción existente del repositorio; no cambia IndexedDB v2.

## Validación técnica ejecutada y resultados reales

| Comando | Resultado |
|---|---|
| `npm run lint` | 0 errores; 7 advertencias preexistentes, sin advertencias nuevas. |
| `npm test` | 39/39 pruebas aprobadas. |
| `node --test src/services/*.test.js` | 72/72 pruebas aprobadas. |
| `npm run build` | Compilación exitosa; Vite conserva el aviso de chunk principal mayor a 500 kB. |

## Pendiente de validación manual

- Iniciar sesión con una cuenta de cuadrilla con dependencia y cuadrilla asignadas; revisar su bandeja y probar el orden por prioridad.
- Probar ubicación permitida y denegada; comprobar que ambas opciones mantienen disponible la lista.
- Iniciar una orden, revisar el historial y abrir el formulario existente para cerrarla con foto final.
- Verificar que la orden cerrada ya no aparece y que el perfil cuadrilla no puede entrar a `/recepcion` ni a auditoría.

## Límites

El mapa y las indicaciones dependen de la conexión a OpenStreetMap. La ruta externa se abre en una pestaña aparte y no calcula navegación dentro de la aplicación. La geolocalización del dispositivo es opcional; al denegarla no se bloquea el trabajo.
