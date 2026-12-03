import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITIZEN_DB_NAME,
  GENERIC_LOGIN_ERROR,
  getCurrentSession,
  loginCitizenAccount,
  registerCitizenAccount,
  verifyPasswordCredential,
} from './citizenAuth.js';
import {
  GENERIC_RESET_REQUEST_MESSAGE,
  INVALID_RESET_TOKEN_ERROR,
  MAX_RESET_REQUESTS_PER_HOUR,
  requestPasswordReset,
  resetPasswordWithToken,
  readSimulatedMailbox,
} from './citizenPasswordRecovery.js';
import { setupMultiDbEnvironment } from '../../tests/helpers/multiDbIndexedDB.js';

function createCitizenCredentials() {
  return {
    email: `ciudadano-${crypto.randomUUID()}@example.local`,
    password: `Tmp-${crypto.randomUUID()}`,
  };
}

function getTokenFromMailbox(message = readSimulatedMailbox()[0]) {
  assert.ok(message);
  return new URL(message.link, 'https://reporte.local')
    .searchParams.get('token');
}

function addMinutes(value, minutes) {
  return new Date(Date.parse(value) + minutes * 60 * 1000).toISOString();
}

test('requestPasswordReset devuelve una respuesta genérica y guarda solo el hash del token en la cuenta', async () => {
  const { dbs } = setupMultiDbEnvironment();
  const citizen = createCitizenCredentials();
  const now = '2026-03-01T10:00:00.000Z';
  await registerCitizenAccount(citizen, { now, iterations: 100 });

  const response = await requestPasswordReset(citizen.email, { now });
  const unknownResponse = await requestPasswordReset(
    `ausente-${crypto.randomUUID()}@example.local`,
    { now },
  );
  const token = getTokenFromMailbox();
  const account = Array.from(dbs[CITIZEN_DB_NAME].records.values())[0];
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  const expectedHash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0')).join('');

  assert.deepEqual(response, { message: GENERIC_RESET_REQUEST_MESSAGE });
  assert.deepEqual(unknownResponse, response);
  assert.equal(token.length, 64);
  assert.equal(account.passwordReset.tokenHash, expectedHash);
  assert.equal(account.passwordReset.expiresAt, '2026-03-01T10:30:00.000Z');
  assert.equal(account.passwordReset.usedAt, null);
  assert.equal(Object.hasOwn(account.passwordReset, 'token'), false);
  assert.equal(readSimulatedMailbox().length, 1);
});

test('resetPasswordWithToken invalida el enlace anterior, cambia la credencial y permite iniciar sesión una sola vez', async () => {
  const { dbs } = setupMultiDbEnvironment();
  const citizen = createCitizenCredentials();
  const nextPassword = `Tmp-${crypto.randomUUID()}`;
  const now = '2026-03-02T10:00:00.000Z';
  await registerCitizenAccount(citizen, { now, iterations: 100 });

  await requestPasswordReset(citizen.email, { now });
  const firstToken = getTokenFromMailbox();
  await requestPasswordReset(citizen.email, { now: addMinutes(now, 1) });
  const latestToken = getTokenFromMailbox();
  assert.notEqual(firstToken, latestToken);

  await assert.rejects(
    resetPasswordWithToken({
      email: citizen.email,
      token: firstToken,
      newPassword: nextPassword,
      confirmPassword: nextPassword,
    }, { now: addMinutes(now, 2) }),
    (failure) => failure.message === INVALID_RESET_TOKEN_ERROR,
  );

  const result = await resetPasswordWithToken({
    email: citizen.email,
    token: latestToken,
    newPassword: nextPassword,
    confirmPassword: nextPassword,
  }, { now: addMinutes(now, 2) });
  const account = Array.from(dbs[CITIZEN_DB_NAME].records.values())[0];

  assert.match(result.message, /restableció correctamente/i);
  assert.equal(account.passwordReset, undefined);
  assert.equal(getCurrentSession().session, null);
  assert.equal(await verifyPasswordCredential(nextPassword, account.credential), true);
  assert.equal(await verifyPasswordCredential(citizen.password, account.credential), false);
  assert.equal(
    (await loginCitizenAccount({ email: citizen.email, password: nextPassword })).user.email,
    citizen.email,
  );
  await assert.rejects(
    loginCitizenAccount({ email: citizen.email, password: citizen.password }),
    new RegExp(GENERIC_LOGIN_ERROR),
  );
  await assert.rejects(
    resetPasswordWithToken({
      email: citizen.email,
      token: latestToken,
      newPassword: nextPassword,
      confirmPassword: nextPassword,
    }, { now: addMinutes(now, 3) }),
    (failure) => failure.message === INVALID_RESET_TOKEN_ERROR,
  );
});

test('resetPasswordWithToken rechaza enlaces vencidos, contraseñas inválidas y confirmaciones distintas', async () => {
  setupMultiDbEnvironment();
  const citizen = createCitizenCredentials();
  const now = '2026-03-03T10:00:00.000Z';
  await registerCitizenAccount(citizen, { now, iterations: 100 });
  await requestPasswordReset(citizen.email, { now });
  const token = getTokenFromMailbox();
  const validPassword = `Tmp-${crypto.randomUUID()}`;

  await assert.rejects(
    resetPasswordWithToken({
      email: citizen.email,
      token,
      newPassword: ''.padEnd(5, 'x'),
      confirmPassword: ''.padEnd(5, 'x'),
    }, { now: addMinutes(now, 1) }),
    /entre 6 y 128 caracteres/i,
  );
  await assert.rejects(
    resetPasswordWithToken({
      email: citizen.email,
      token,
      newPassword: validPassword,
      confirmPassword: `${validPassword}x`,
    }, { now: addMinutes(now, 1) }),
    /confirmación de contraseña/i,
  );
  await assert.rejects(
    resetPasswordWithToken({
      email: citizen.email,
      token,
      newPassword: validPassword,
      confirmPassword: validPassword,
    }, { now: addMinutes(now, 31) }),
    (failure) => failure.message === INVALID_RESET_TOKEN_ERROR,
  );
});

test('requestPasswordReset limita a tres solicitudes por hora y los límites mantienen la respuesta genérica', async () => {
  const { dbs } = setupMultiDbEnvironment();
  const citizen = createCitizenCredentials();
  const now = '2026-03-04T10:00:00.000Z';
  await registerCitizenAccount(citizen, { now, iterations: 100 });

  let response;
  for (let index = 0; index < MAX_RESET_REQUESTS_PER_HOUR; index += 1) {
    response = await requestPasswordReset(citizen.email, {
      now: addMinutes(now, index),
    });
  }
  const latestToken = getTokenFromMailbox();
  const limitedResponse = await requestPasswordReset(citizen.email, {
    now: addMinutes(now, MAX_RESET_REQUESTS_PER_HOUR),
  });
  const account = Array.from(dbs[CITIZEN_DB_NAME].records.values())[0];
  const unknownResponse = await requestPasswordReset(
    `otro-${crypto.randomUUID()}@example.local`,
    { now },
  );

  assert.deepEqual(response, { message: GENERIC_RESET_REQUEST_MESSAGE });
  assert.deepEqual(limitedResponse, response);
  assert.deepEqual(unknownResponse, response);
  assert.equal(readSimulatedMailbox().length, MAX_RESET_REQUESTS_PER_HOUR);
  assert.equal(account.passwordResetRequestsAt.length, MAX_RESET_REQUESTS_PER_HOUR);
  assert.equal(getTokenFromMailbox(), latestToken);
});
