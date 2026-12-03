import test from 'node:test';
import assert from 'node:assert/strict';
import {
  confirmIncident,
  createReport,
  getCurrentReporterId,
  getReports,
} from '../src/services/reportRepository.js';
import {
  CITIZEN_DB_NAME,
  GENERIC_LOGIN_ERROR,
  buildCitizenPortfolio,
  getCurrentSession,
  loginCitizenAccount,
  logoutCurrentSession,
  registerCitizenAccount,
} from '../src/services/citizenAuth.js';
import { setupMultiDbEnvironment } from './helpers/multiDbIndexedDB.js';

const samplePhoto = () => new Blob(['evidencia'], { type: 'image/jpeg' });

test('HU-31: registro, inicio de sesión, aislamiento entre cuentas, expiración por inactividad y portafolio de reportes publicados y respaldados', async () => {
  const { dbs } = setupMultiDbEnvironment();

  // Reporte de otro vecino existente en la comunidad
  const thirdPartyReport = await createReport({
    photos: [samplePhoto()],
    position: { lat: 10.324, lng: -84.431 },
    category: 'Basura clandestina',
    reporterId: 'vecino-externo-99',
  });

  // Actividad previa del ciudadano 1 antes de registrarse
  const anonIdBeforeSignup = getCurrentReporterId();
  const ownReport = await createReport({
    photos: [samplePhoto()],
    position: { lat: 10.326, lng: -84.433 },
    category: 'Baches',
    reporterId: anonIdBeforeSignup,
  });
  await confirmIncident(thirdPartyReport.ticket, [], anonIdBeforeSignup);

  // Registro ciudadano 1 reclamando su actividad previa
  const signup1 = await registerCitizenAccount(
    {
      email: 'vecino1@comunidad.local',
      password: 'claveVecino1',
      claimBrowserReports: true,
    },
    {
      now: '2026-11-27T10:00:00.000Z',
      timeoutMinutes: 30,
      iterations: 5000,
    },
  );

  assert.equal(signup1.user.email, 'vecino1@comunidad.local');
  assert.equal(signup1.user.role, 'ciudadano');
  assert.equal('credential' in signup1.user, false);

  // Verifica que en IndexedDB jamás se guardó la contraseña en texto plano
  const rawStoredCitizen1 = dbs[CITIZEN_DB_NAME].records.get(signup1.user.id);
  assert.equal(JSON.stringify(rawStoredCitizen1).includes('claveVecino1'), false);
  assert.equal(rawStoredCitizen1.credential.algorithm, 'PBKDF2-SHA-256');

  // Cierra sesión y se registra un ciudadano 2 en el mismo navegador
  logoutCurrentSession();
  assert.equal(getCurrentSession().session, null);

  const signup2 = await registerCitizenAccount(
    {
      email: 'vecino2@comunidad.local',
      password: 'claveVecino2',
      claimBrowserReports: true,
    },
    {
      now: '2026-11-27T10:05:00.000Z',
      iterations: 5000,
    },
  );
  const allReportsAfterUser2 = await getReports();
  const portfolio2 = buildCitizenPortfolio(allReportsAfterUser2, signup2.session);
  assert.equal(portfolio2.publishedReports.length, 0);
  assert.equal(portfolio2.supportedReports.length, 0);

  logoutCurrentSession();

  // Errores genéricos uniformes en login fallido (correo inexistente vs clave incorrecta)
  await assert.rejects(
    () =>
      loginCitizenAccount(
        { email: 'noexiste@comunidad.local', password: 'claveVecino1' },
        { iterations: 5000 },
      ),
    new RegExp(GENERIC_LOGIN_ERROR),
  );
  await assert.rejects(
    () =>
      loginCitizenAccount(
        { email: 'vecino1@comunidad.local', password: 'claveIncorrecta' },
        { iterations: 5000 },
      ),
    new RegExp(GENERIC_LOGIN_ERROR),
  );

  // Inicio de sesión exitoso del ciudadano 1 y consulta de su historial completo
  const login1 = await loginCitizenAccount(
    { email: 'VECINO1@comunidad.local', password: 'claveVecino1' },
    { now: '2026-11-27T11:00:00.000Z', timeoutMinutes: 30, iterations: 5000 },
  );

  const portfolio1 = buildCitizenPortfolio(await getReports(), login1.session);
  assert.equal(portfolio1.publishedReports.length, 1);
  assert.equal(portfolio1.publishedReports[0].ticket, ownReport.ticket);
  assert.equal(portfolio1.supportedReports.length, 1);
  assert.equal(portfolio1.supportedReports[0].ticket, thirdPartyReport.ticket);

  // Expiración suave tras superar 30 minutos de inactividad
  const activeAt20Min = getCurrentSession({ now: '2026-11-27T11:20:00.000Z' });
  assert.equal(activeAt20Min.expired, false);
  assert.equal(activeAt20Min.session.email, 'vecino1@comunidad.local');

  const expiredAt35Min = getCurrentSession({ now: '2026-11-27T11:35:00.000Z' });
  assert.equal(expiredAt35Min.expired, true);
  assert.equal(expiredAt35Min.session, null);

  // La versión de 'reporte-ciudadano' se mantuvo intacta en 2
  assert.equal(dbs['reporte-ciudadano'].version, 2);
});
