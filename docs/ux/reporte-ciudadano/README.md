# UX del apartado Reportar — Prueba de concepto (`feature/ux-mejorada-reporte-ciudadano`)

Documentación de diseño, referencias de Google Stitch, mapa de simplificación de textos, catálogo de íconos y pendientes para la aplicación de la prueba de concepto con personas usuarias no técnicas.

---

## 1. Enlace y evidencias de Google Stitch

- **Proyecto en Stitch:** `Reporte Ciudadano – Reportar`
- **ID de recurso:** `projects/16102505391925095255`
- **Enlace directo:** https://stitch.withgoogle.com/projects/16102505391925095255
- **Sistema de diseño generado:** `assets/5de2ed39257d44e5906337e340b3e1b1` (*Reporte Ciudadano Civic Utility*, paleta `#123f73` azul institucional, `#0f1e36` tinta principal, `#b91c1c` rojo grabación/error, `#b45309` ámbar aviso, `#15803d` verde confirmación, `#f3f6fa` lienzo).
- **Manifiesto y referencias locales:**
  - [`stitch-project.json`](stitch-project.json)
  - [`referencia-stitch/DESIGN.md`](referencia-stitch/DESIGN.md)
  - [`referencia-stitch/A-inicio-movil.html`](referencia-stitch/A-inicio-movil.html)

| Estado | Pantalla en Stitch | `screenId` | Dispositivo | Captura local |
| :--- | :--- | :--- | :--- | :--- |
| **A. Inicio** | Reporte Ciudadano - Inicio Rápido | `a4a3611bba5b4e9ba54890c2afe6ac0b` | `MOBILE` | [`capturas/A-inicio-movil.png`](capturas/A-inicio-movil.png) |
| **B. Grabando** | Reporte Ciudadano - Grabando Voz | `360cc393d22a442c88bf42eea2ce9edc` | `MOBILE` | [`capturas/B-grabando-movil.png`](capturas/B-grabando-movil.png) |
| **C. Evidencia agregada** | Reporte Ciudadano - Evidencia Agregada | `6a517a7f330d4231a1e0923c3757a2fa` | `MOBILE` | [`capturas/C-evidencia-agregada-movil.png`](capturas/C-evidencia-agregada-movil.png) |
| **D. Enviando** | Reporte Ciudadano - Enviando Reporte | `b7ff58f16d0f44c1b85630aecd4d4ad8` (`b7ff58f16d0f41c1b85630aecd4d4ad8`) | `MOBILE` | [`capturas/D-enviando-movil.png`](capturas/D-enviando-movil.png) |
| **E. Aviso cercano** | Reporte Ciudadano - Reporte Cercano | `074815a273c8478897b4ac126e8a8a9f` | `MOBILE` | [`capturas/E-reporte-cercano-movil.png`](capturas/E-reporte-cercano-movil.png) |
| **F. Error permiso** | Reporte Ciudadano - Permiso Denegado | `9dbf7d1ca26a4307a824567f82d4a0f7` | `MOBILE` | [`capturas/F-error-permiso-movil.png`](capturas/F-error-permiso-movil.png) |
| **G. Éxito** | Reporte Ciudadano - ¡Enviado! | `87740552c85349ab913bdb1f8da1e93a` | `MOBILE` | [`capturas/G-exito-enviado-movil.png`](capturas/G-exito-enviado-movil.png) |
| **H. Escritorio** | Reporte Ciudadano - Reportar (Escritorio) | `6228377f461c4b02ae9309f6a1f65dd7` | `DESKTOP` | [`capturas/H-variante-escritorio.png`](capturas/H-variante-escritorio.png) |

> Nota sobre adaptación de Stitch al repositorio: las exportaciones de Stitch se usaron únicamente como referencia visual y de proporciones; no se incorporó Tailwind ni librerías externas, ni direcciones simuladas en mapa previo al envío (la ubicación sigue obteniéndose estrictamente al publicar mediante `getCurrentPosition`).

---

## 2. Decisiones de diseño aplicadas

1. **Comprensión en menos de 5 segundos sin leer párrafos:**
   - La pantalla inicial en `360×640` muestra sin scroll vertical ni desborde horizontal el título corto **«¿Qué pasa?»**, la píldora **«Ubicación automática»**, los dos botones grandes **Voz** y **Foto** (`min-height: 112px`) y los cuatro chips opcionales de categoría (**Baches**, **Basura**, **Ramas**, **Aceras**).
2. **Un único botón de envío (`SendBar`):**
   - Antes existían tres puntos distintos que disparaban el envío (tocar de nuevo la tarjeta de micrófono mientras grababa, un botón «Publicar reporte» dentro del recuadro de grabación, el botón inferior «Publicar reporte») además de dos auto-envíos silenciosos (al adjuntar la primera foto sola en `handleCameraCapture` y al cumplirse los 60 s en `onTimeout`), lo que impedía escuchar la nota de 60 s o combinar foto + voz cuando se empezaba por foto.
   - Ahora **Voz** y **Foto** únicamente agregan evidencia al borrador local; **Enviar** (`min-height: 64px`, fijo abajo en móvil y al pie de la columna de `560px` en escritorio) aparece cuando hay evidencia lista o una grabación activa, detiene la grabación si está en curso y publica todo el conjunto.
3. **Camino corto de 2 toques conservado:**
   - **Voz → Enviar** y **Foto → Enviar** completan el reporte sin pasos intermedios ni escritura de texto.
4. **Categorías como chips táctiles opcionales (`CategoryPicker`):**
   - Reemplaza el `<select>` nativo por cuatro botones `aria-pressed` con ícono de `32px` y etiqueta de 1 palabra mapeados directamente al arreglo `categories` de `src/services/reportRepository.js` sin duplicar cadenas de dominio. Permite seleccionar y volver a tocar para deseleccionar.
5. **Grabación legible al sol (`RecordingPanel`):**
   - Anillo circular SVG (`role="progressbar"`) con cuenta regresiva tabular grande (`60 s` → `0 s`), punto rojo con pulso solo cuando `prefers-reduced-motion: no-preference` está activo, y dos acciones secundarias claras: **Escuchar** (detiene y conserva el audio en `EvidenceList`, con vibración breve opcional si el navegador lo admite) y **Quitar** (descarta el audio sin borrar fotos previas).
6. **Aviso de reporte cercano (`DuplicateWarning`) y tarjeta de éxito (`SuccessCard`):**
   - `DuplicateWarning` conserva intactas sus props (`matches, onContinue, onCancel, busy, continueLabel`) para seguir funcionando también al editar en `ReportDetailPage.jsx`, presentando alerta ámbar, una sola frase («Ya hay un reporte cerca»), chips de ticket/estado/distancia y botones **Ver** (nueva pestaña), **Enviar igual** (o `continueLabel`) y **Cancelar**.
   - `SuccessCard` reemplaza únicamente el banner `location.state?.created` en `ReportDetailPage.jsx` con check verde grande, «¡Enviado!», recordatorio `role="status"` («Guarda tu código de seguimiento»), tarjeta del ticket con botón accesible de copiar (`navigator.clipboard.writeText` con `try/catch` y respaldo) y botones **Ver mi reporte** y **Nuevo reporte**.

---

## 3. Mapa antes y después del texto eliminado o simplificado

| Bloque | Antes (`HomePage` / `DuplicateWarning` / confirmación) | Después (UX simplificada, tuteo CR) |
| :--- | :--- | :--- |
| Sobretítulo (`eyebrow`) | «Su comunidad, en sus manos» | *Eliminado* |
| Título principal | «Reporte un problema en su comunidad» | **«¿Qué pasa?»** (2 palabras) |
| Párrafo introductorio (`lead`) | «Grabe una nota de voz o tome una foto. La ubicación se agrega automáticamente. Puede completar los detalles después. También puede usar ambas.» | *Eliminado* |
| Nota previa de permisos | «Necesitamos su ubicación para indicar dónde está el problema, y acceso al micrófono o la cámara según el medio que elija.» | Indicador compacto con pin: **«Ubicación automática»** |
| Tarjeta micrófono | «Grabar nota de voz» + «Toque para iniciar la grabación (máximo 60 s)» | **«Voz»** (ícono `40px` + 1 palabra) |
| Tarjeta cámara | «Tomar foto» + «Abre la cámara y publica con ubicación automática» | **«Foto»** (ícono `40px` + 1 palabra) |
| Panel de grabación | Encabezado largo + «Su voz se está grabando. Presione «Publicar reporte» para enviarlo de inmediato.» + 3 botones largos | Insignia **«Grabando»**, anillo + contador **`60 s`**, botones **«Escuchar»** y **«Quitar»**, y barra única **«Enviar»** |
| Categoría | `<label>` + `<select>` («Puede seleccionarla después») + párrafo de ayuda de 2 líneas | 4 chips opcionales sin texto de ayuda: **«Baches»**, **«Basura»**, **«Ramas»**, **«Aceras»** |
| Pie de ubicación | «La ubicación de su dispositivo y la fecha se asocian automáticamente al publicar. Podrá ajustar el marcador en el mapa después.» | *Eliminado* (cubierto por la píldora superior) |
| Estado enviando | «Enviando su reporte y obteniendo ubicación…» + botón duplicado «Enviando su reporte…» | Spinner `<progress>` + pin + **«Enviando ubicación…»** en el único botón inferior |
| Aviso de duplicado | Título largo + párrafo explicativo de 2 oraciones + fecha completa en texto corrido | Ícono ámbar + **«Ya hay un reporte cerca»** + chips (`RC-...`, estado, `m`) + **«Ver»**, **«Enviar igual»**, **«Cancelar»** |
| Error de permisos | Párrafo técnico largo + segundo párrafo «Su evidencia sigue guardada en esta pantalla…» | Ícono rojo + frase directa (p. ej. **«Activa el permiso de ubicación para enviar.»**) + botón **«Reintentar»** |
| Confirmación de envío | 3 párrafos explicativos + recuadro de ticket + nota opcional | Check verde + **«¡Enviado!»** + **«Guarda tu código de seguimiento»** + tarjeta copiable + **«Ver mi reporte»** y **«Nuevo reporte»** |

---

## 4. Catálogo de íconos y etiquetas visibles (`src/components/icons.jsx`)

Todos los controles interactivos combinan ícono SVG inline (`>= 32px`) y etiqueta visible corta (excepto el botón de copiar código, que incluye `aria-label`, `title` e intercambio visual de ícono `CopyIcon` → `CheckIcon`).

| Componente SVG | Tamaño usado | Etiqueta visible | Altura mínima del control | Uso |
| :--- | :--- | :--- | :--- | :--- |
| `MicIcon` | `40px` / `20px` | **Voz** / **Grabando** | `112px` (botón) | Iniciar captura de audio e insignia de grabación |
| `CameraIcon` | `40px` | **Foto** | `112px` | Abrir cámara o selector de imágenes |
| `PotholeIcon` | `32px` | **Baches** | `52px` | Chip de categoría `Baches` |
| `TrashBagIcon` | `32px` | **Basura** | `52px` | Chip de categoría `Basura clandestina` |
| `TreeIcon` | `32px` | **Ramas** | `52px` | Chip de categoría `Ramas/arbolado` |
| `SidewalkIcon` | `32px` | **Aceras** | `52px` | Chip de categoría `Aceras dañadas` |
| `PlayIcon` | `32px` | **Escuchar** | `54px` | Detener grabación para revisar antes de enviar |
| `TrashIcon` | `32px` | **Quitar** | `48px`–`54px` | Descartar grabación o quitar audio/foto del borrador |
| `SendIcon` | `32px` | **Enviar** / **Enviar igual** | `64px` / `54px` | Envío único en `SendBar` y confirmación en `DuplicateWarning` |
| `PinIcon` | `18px` / `28px` | **Ubicación automática** / **Enviando ubicación…** | — / `64px` | Indicador superior y estado de envío |
| `AlertIcon` | `36px` | — (encabeza aviso/error) | — | Encabezado semántico en `DuplicateWarning` y `ErrorBanner` |
| `RetryIcon` | `32px` | **Reintentar** | `54px` | Reintentar publicación tras fallo de permiso o red |
| `EyeIcon` | `32px` | **Ver** / **Ver mi reporte** | `48px` / `54px` | Abrir reporte cercano o desplazarse al detalle creado |
| `CloseIcon` | `32px` | **Cancelar** | `54px` | Cerrar aviso de reporte cercano conservando el borrador |
| `CheckCircleIcon` | `64px` | **¡Enviado!** | — | Confirmación visual principal en `SuccessCard` |
| `CopyIcon` / `CheckIcon` | `28px` | *(Excepción solo ícono con `aria-label` + `title`)* | `52px × 52px` | Copiar ticket al portapapeles y confirmar copiado |
| `PlusIcon` | `32px` | **Nuevo reporte** | `54px` | Regresar a `/` desde `SuccessCard` |

---

## 5. Pendientes y observaciones fuera de alcance

1. **Validación empírica pendiente (no certificar RNF-01 / RNF-02 aún):**
   - Aunque las mediciones en navegador verifican tamaños táctiles (`>= 48px`, principales `119px` y `64px`), ausencia de scroll en `360×640` y alto contraste, **no se declaran certificados RNF-01 ni RNF-02** hasta ejecutar las pruebas físicas al sol en teléfonos reales con las al menos 5 personas ajenas a la computación y tabular su cuestionario.
2. **Prueba preexistente fuera de alcance en `tests/main-integration.test.js:196`:**
   - En la línea base de esta rama (commit `4fb51f1`), `COMBINED_EVIDENCE_ENABLED` se activó en `true` dentro de `src/constants/uiCopy.js`, mientras que `tests/main-integration.test.js` línea 196 aún afirma `assert.equal(COMBINED_EVIDENCE_ENABLED, false)`. No se modificó `tests/main-integration.test.js` ni `COMBINED_EVIDENCE_ENABLED` para respetar el alcance y mantener habilitada la evidencia combinada.
3. **Advertencias preexistentes de `oxlint` (0 errores):**
   - `npm run lint` mantiene exactamente las 3 advertencias previas de la línea base (`react(set-state-in-effect)` en `src/components/Evidence.jsx:8` y en dos efectos de carga/edición de `src/pages/ReportDetailPage.jsx`), con **0 errores** y **0 advertencias nuevas** en los componentes agregados.
4. **Simulación de permiso de GPS denegado:**
   - El entorno de verificación automatizada usó geolocalización y micrófono reales del navegador; la denegación manual de permisos del sistema operativo debe incluirse en el guion de prueba manual en teléfono físico.
