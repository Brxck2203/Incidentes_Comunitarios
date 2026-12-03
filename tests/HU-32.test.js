import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITIZEN_DB_NAME,
  CITIZEN_DB_VERSION,
  GENERIC_LOGIN_ERROR,
  getCurrentSession,
  loginCitizenAccount,
  registerCitizenAccount,
} from '../src/services/citizenAuth.js';
import {
  GENERIC_RESET_REQUEST_MESSAGE,
  requestPasswordReset,
  readSimulatedMailbox,
  resetPasswordWithToken,
} from '../src/services/citizenPasswordRecovery.js';
import { setupMultiDbEnvironment } from './helpers/multiDbIndexedDB.js';

test('HU-32: solicita el enlace en el buzón simulado, cambia la contraseña y permite ingresar inmediatamente', async () => {
  const { dbs } = setupMultiDbEnvironment();
  const citizen = {
    email: `ciudadano-${crypto.randomUUID()}@example.local`,
    password: `Tmp-${crypto.randomUUID()}`,
  };
  const newPassword = `Tmp-${crypto.randomUUID()}`;
  const now = '2026-03-05T12:00:00.000Z';

  await registerCitizenAccount(citizen, { now, iterations: 100 });
  const response = await requestPasswordReset(citizen.email, { now });
  const message = readSimulatedMailbox()[0];
  const resetLink = new URL(message.link, 'https://reporte.local');
  const token = resetLink.searchParams.get('token');
  const account = Array.from(dbs[CITIZEN_DB_NAME].records.values())[0];

  assert.deepEqual(response, { message: GENERIC_RESET_REQUEST_MESSAGE });
  assert.equal(message.recipient, citizen.email);
  assert.equal(message.subject, 'Restablecimiento de contraseña');
  assert.equal(account.passwordReset.tokenHash === token, false);
  assert.equal(dbs[CITIZEN_DB_NAME].version, CITIZEN_DB_VERSION);

  const result = await resetPasswordWithToken({
    email: citizen.email,
    token,
    newPassword,
    confirmPassword: newPassword,
  }, { now: '2026-03-05T12:10:00.000Z' });

  assert.match(result.message, /restableció correctamente/i);
  assert.equal(getCurrentSession().session, null);
  assert.equal(
    (await loginCitizenAccount({ email: citizen.email, password: newPassword })).user.email,
    citizen.email,
  );
  await assert.rejects(
    loginCitizenAccount({ email: citizen.email, password: citizen.password }),
    new RegExp(GENERIC_LOGIN_ERROR),
  );
});
