# HU-32 — Recuperación de contraseña ciudadana

## Asignación

- Responsable: Brack Rivas.
- Sprint: por confirmar.
- Requerimiento: RF-18.
- Estimación del documento: por confirmar.
- Rama: `feature/hu-17-20-23-26-28-30-32`.
- Base: `431ad68`.

## Objetivo

Permitir a una persona con cuenta ciudadana solicitar un enlace temporal y establecer una contraseña nueva sin revelar si el correo está registrado.

## Trabajo desarrollado

- `citizenPasswordRecovery.js` genera tokens aleatorios de 32 bytes, guarda únicamente su hash SHA-256 en `passwordReset`, fija la expiración por defecto a 30 minutos y reemplaza el token anterior. Compara los hashes con `timingSafeEqualHex`.
- Limita las solicitudes a tres por hora por cuenta mediante marcas de tiempo persistidas en el mismo registro; esos datos de límite se conservan aunque se elimine `passwordReset` al completar el cambio.
- Restablecer requiere un token vigente y no usado, valida contraseña y confirmación con las reglas de HU-31, deriva la credencial PBKDF2-SHA-256 y elimina el token en la misma transacción de escritura. Si hay una sesión activa de esa cuenta, la cierra.
- Se incorporaron `/cuenta/recuperar`, `/cuenta/restablecer` y `/cuenta/correo-simulado`, más el enlace "Olvidé mi contraseña" en el inicio de sesión.
- Se extrajo `setupMultiDbEnvironment` a `tests/helpers/multiDbIndexedDB.js` y HU-31/HU-32 comparten el simulador sin modificar las aserciones de HU-31.
- No se cambia la versión 1 de la base `reporte-ciudadano-cuentas-ciudadanas` ni la base de reportes.

## Base y coordinación

- Se reutilizan `citizenTransaction`, `derivePasswordCredential`, `validateCitizenRegistrationInput` y la comparación de tiempo constante de HU-31.
- El buzón local guarda destinatario, asunto, enlace y fecha, con un máximo de 20 mensajes. La respuesta al solicitar restablecimiento es idéntica para correo registrado, inexistente, inactivo o limitado.
- `npm test` ejecuta pruebas de integración y servicios secuencialmente. Se usa concurrencia 1 porque las pruebas de rendimiento existentes miden límites estrictos y exceden esos umbrales bajo contención de CPU cuando se ejecutan en paralelo.

## Validación técnica ejecutada y resultados reales

- `npm run lint`: **0 errores; 7 advertencias preexistentes**.
- `npm test`: **128/128 pruebas aprobadas**, incluyendo integración y pruebas de servicios.
- `node --test --test-concurrency=1 src/services/*.test.js`: **86/86 pruebas aprobadas**.
- `node --test src/services/citizenPasswordRecovery.test.js`: **4/4 pruebas aprobadas** (SHA-256, respuesta genérica, límite, expiración, reemplazo y uso único del token, validación de contraseña).
- `node --test --test-concurrency=1 tests/HU-31.test.js tests/HU-32.test.js`: **2/2 pruebas de integración aprobadas**, incluida la verificación de inicio de sesión con la nueva contraseña.
- `npm run build`: **compilación exitosa**, 307 módulos transformados. Vite mantiene una advertencia de chunk principal mayor a 500 kB; el generador PDF está separado en un chunk dinámico.
- **Pendiente de validación manual:** solicitar un restablecimiento desde `/cuenta`, abrir el buzón simulado, completar el cambio y comprobar el acceso posterior.

## Límites e integración

No existe backend ni transporte de correo. El buzón y los tokens en enlaces son locales y no seguros; esto no equivale a recuperación de contraseña en producción (RNF-05). Las cuentas de funcionarios de HU-33 no tienen credenciales ciudadanas y quedan fuera de alcance. Las marcas de tasa dependen del reloj local del navegador.
