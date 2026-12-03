import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  citizenTransaction,
  derivePasswordCredential,
  getCurrentSession,
  logoutCurrentSession,
  normalizeCitizenEmail,
  timingSafeEqualHex,
  validateCitizenRegistrationInput,
} from './citizenAuth.js';

export const SIMULATED_MAILBOX_STORAGE_KEY = 'reporte-ciudadano-correo-simulado';
export const DEFAULT_RESET_TOKEN_EXPIRY_MINUTES = 30;
export const MAX_RESET_REQUESTS_PER_HOUR = 3;
export const GENERIC_RESET_REQUEST_MESSAGE =
  'Si la cuenta está activa, recibirá un enlace temporal en el buzón simulado de este prototipo.';
export const INVALID_RESET_TOKEN_ERROR =
  'El enlace de restablecimiento no es válido o ya venció. Solicita uno nuevo.';

const HOUR_MS = 60 * 60 * 1000;
const MAX_MAILBOX_MESSAGES = 20;

function normalizeTimestamp(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('La fecha de la solicitud de restablecimiento no es válida.');
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    throw new Error('La fecha de la solicitud de restablecimiento no es válida.');
  }
  return new Date(timestamp).toISOString();
}

function getLocalStorage() {
  try {
    if (globalThis.localStorage) return globalThis.localStorage;
  } catch {
    throw new Error('El navegador no permite acceder al buzón simulado.');
  }
  throw new Error('El navegador no permite acceder al buzón simulado.');
}

function isValidMailboxMessage(message) {
  return Boolean(
    message
      && typeof message === 'object'
    && typeof message.id === 'string'
      && typeof message.recipient === 'string'
      && typeof message.subject === 'string'
      && typeof message.link === 'string'
      && message.link.startsWith('/cuenta/restablecer?')
      && typeof message.createdAt === 'string'
      && Number.isFinite(Date.parse(message.createdAt)),
  );
}

export function readSimulatedMailbox() {
  const storage = getLocalStorage();
  let serialized;
  try {
    serialized = storage.getItem(SIMULATED_MAILBOX_STORAGE_KEY);
  } catch {
    throw new Error('No se pudo leer el buzón simulado del navegador.');
  }
  if (serialized === null) return [];

  let messages;
  try {
    messages = JSON.parse(serialized);
  } catch {
    throw new Error('El buzón simulado contiene información dañada.');
  }
  if (!Array.isArray(messages) || messages.some((message) => !isValidMailboxMessage(message))) {
    throw new Error('El buzón simulado contiene mensajes con formato inválido.');
  }
  return messages.slice(-MAX_MAILBOX_MESSAGES).reverse();
}

function writeSimulatedMailbox(messages) {
  const storage = getLocalStorage();
  try {
    storage.setItem(
      SIMULATED_MAILBOX_STORAGE_KEY,
      JSON.stringify(messages.slice(0, MAX_MAILBOX_MESSAGES).reverse()),
    );
  } catch {
    throw new Error('No se pudo guardar el mensaje en el buzón simulado. No se envió ningún correo.');
  }
}

function createResetToken() {
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('El navegador no permite generar un enlace seguro de restablecimiento.');
  }
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hashResetToken(token) {
  if (!globalThis.crypto?.subtle?.digest) {
    throw new Error('El navegador no permite proteger el enlace de restablecimiento.');
  }
  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(token),
  );
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function validateExpiryMinutes(value) {
  if (!Number.isFinite(value) || value <= 0 || value > 60) {
    throw new Error('La vigencia del enlace debe ser mayor que cero y no superar 60 minutos.');
  }
}

function isStoredTokenValid(account, tokenHash, nowMs) {
  const reset = account?.passwordReset;
  const expiresAt = Date.parse(reset?.expiresAt || '');
  return Boolean(
    account
      && account.active !== false
      && reset
      && (reset.usedAt === null || reset.usedAt === undefined)
      && Number.isFinite(expiresAt)
      && expiresAt > nowMs
      && timingSafeEqualHex(reset.tokenHash, tokenHash),
  );
}

async function findAccountByEmail(email) {
  return citizenTransaction('readonly', (store, done, abort) => {
    const request = store.index('email').getAll(email);
    request.onsuccess = () => done(request.result?.[0] || null);
    request.onerror = () => abort(new Error('No se pudo consultar la cuenta ciudadana.'));
  });
}

export async function requestPasswordReset(
  email,
  {
    now = new Date().toISOString(),
    expiryMinutes = DEFAULT_RESET_TOKEN_EXPIRY_MINUTES,
  } = {},
) {
  const nowIso = normalizeTimestamp(now);
  const nowMs = Date.parse(nowIso);
  validateExpiryMinutes(expiryMinutes);

  let normalizedEmail;
  try {
    normalizedEmail = normalizeCitizenEmail(email);
  } catch {
    return { message: GENERIC_RESET_REQUEST_MESSAGE };
  }

  const existingMessages = readSimulatedMailbox();
  const token = createResetToken();
  const tokenHash = await hashResetToken(token);
  const expiresAt = new Date(nowMs + expiryMinutes * 60 * 1000).toISOString();
  const accountResult = await citizenTransaction('readwrite', (store, done, abort) => {
    const request = store.index('email').getAll(normalizedEmail);
    request.onsuccess = () => {
      const account = request.result?.[0];
      if (!account || account.active === false) {
        done(null);
        return;
      }

      const recentRequests = (Array.isArray(account.passwordResetRequestsAt)
        ? account.passwordResetRequestsAt
        : []).filter((value) => {
        const timestamp = Date.parse(value);
        return Number.isFinite(timestamp) && timestamp <= nowMs && nowMs - timestamp < HOUR_MS;
      });
      if (recentRequests.length >= MAX_RESET_REQUESTS_PER_HOUR) {
        done(null);
        return;
      }

      const updatedAccount = {
        ...account,
        passwordResetRequestsAt: [...recentRequests, nowIso],
        passwordReset: {
          tokenHash,
          expiresAt,
          usedAt: null,
        },
        updatedAt: nowIso,
      };
      const putRequest = store.put(updatedAccount);
      putRequest.onsuccess = () => done({ accountId: account.id });
      putRequest.onerror = () => abort(new Error('No se pudo guardar la solicitud de restablecimiento.'));
    };
    request.onerror = () => abort(new Error('No se pudo consultar la cuenta ciudadana.'));
  });

  if (accountResult) {
    const query = new URLSearchParams({ email: normalizedEmail, token });
    const message = {
      id: globalThis.crypto.randomUUID(),
      recipient: normalizedEmail,
      subject: 'Restablecimiento de contraseña',
      link: `/cuenta/restablecer?${query.toString()}`,
      createdAt: nowIso,
    };
    writeSimulatedMailbox([message, ...existingMessages]);
  } else {
    writeSimulatedMailbox(existingMessages);
  }

  return { message: GENERIC_RESET_REQUEST_MESSAGE };
}

export async function resetPasswordWithToken(input = {}, { now = new Date().toISOString() } = {}) {
  const email = typeof input?.email === 'string'
    ? input.email
    : '';
  let normalizedEmail;
  try {
    normalizedEmail = normalizeCitizenEmail(email);
  } catch {
    throw new Error(INVALID_RESET_TOKEN_ERROR);
  }

  if (typeof input?.newPassword !== 'string' || typeof input?.confirmPassword !== 'string') {
    throw new Error(`La contraseña debe tener entre ${MIN_PASSWORD_LENGTH} y ${MAX_PASSWORD_LENGTH} caracteres.`);
  }
  if (input.newPassword !== input.confirmPassword) {
    throw new Error('La confirmación de contraseña no coincide.');
  }
  const validated = validateCitizenRegistrationInput({
    email: normalizedEmail,
    password: input.newPassword,
  });
  if (typeof input.token !== 'string' || !/^[0-9a-f]{64}$/i.test(input.token)) {
    throw new Error(INVALID_RESET_TOKEN_ERROR);
  }

  const nowIso = normalizeTimestamp(now);
  const nowMs = Date.parse(nowIso);
  const tokenHash = await hashResetToken(input.token);
  const existingAccount = await findAccountByEmail(normalizedEmail);
  if (!isStoredTokenValid(existingAccount, tokenHash, nowMs)) {
    throw new Error(INVALID_RESET_TOKEN_ERROR);
  }
  const credential = await derivePasswordCredential(validated.password);

  const updatedAccount = await citizenTransaction('readwrite', (store, done, abort) => {
    const request = store.index('email').getAll(normalizedEmail);
    request.onsuccess = () => {
      const account = request.result?.[0];
      if (!isStoredTokenValid(account, tokenHash, nowMs)) {
        abort(new Error(INVALID_RESET_TOKEN_ERROR));
        return;
      }
      const updated = {
        ...account,
        credential,
        updatedAt: nowIso,
      };
      delete updated.passwordReset;
      const putRequest = store.put(updated);
      putRequest.onsuccess = () => done(updated);
      putRequest.onerror = () => abort(new Error('No se pudo guardar la nueva contraseña.'));
    };
    request.onerror = () => abort(new Error('No se pudo consultar la cuenta ciudadana.'));
  });

  const session = getCurrentSession().session;
  if (session?.userId === updatedAccount.id) {
    logoutCurrentSession();
  }

  return { message: 'La contraseña se restableció correctamente. Ya puedes iniciar sesión.' };
}
