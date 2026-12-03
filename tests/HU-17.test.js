import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignReportCrew,
  closeTechnicalOrder,
  createReport,
  getReports,
  recordMunicipalDecision,
  startAttention,
} from '../src/services/reportRepository.js';
import { selectCrewWorkOrders } from '../src/services/crewWorkOrders.js';
import { mockIndexedDB } from './helpers/mockIndexedDB.js';

test('HU-17: cuadrilla inicia atención, audita el evento y deja la bandeja al cerrar la orden', async () => {
  mockIndexedDB([], 2);
  const created = await createReport({
    reporterId: 'ciudadano-hu17',
    photos: [new Blob(['reporte'], { type: 'image/jpeg' })],
    position: { lat: 10.324, lng: -84.431 },
    category: 'Baches',
  });
  const session = {
    role: 'cuadrilla',
    crew: 'Cuadrilla de bacheo',
    department: 'Red Vial',
    fullName: 'Encargado de Cuadrilla',
  };

  await recordMunicipalDecision(created.ticket, {
    action: 'admit',
    responsible: 'Gestor Municipal',
  });
  await assignReportCrew(created.ticket, {
    department: session.department,
    crew: session.crew,
    instructions: 'Reparar el pavimento.',
    deadline: '2099-12-31',
    responsible: 'Gestor Municipal',
  });
  assert.deepEqual(selectCrewWorkOrders(await getReports(), session).map((order) => order.ticket), [created.ticket]);

  const started = await startAttention(created.ticket, { worker: session.fullName });
  assert.equal(started.status, 'En atención');
  assert.equal(started.history.at(-1).previousStatus, 'Asignado');
  assert.equal(started.history.at(-1).newStatus, 'En atención');
  assert.equal(started.auditLog.at(-1).role, 'cuadrilla');
  assert.equal(started.auditLog.at(-1).actor, session.fullName);
  assert.equal(selectCrewWorkOrders([started], session).length, 1);

  await closeTechnicalOrder(created.ticket, {
    worker: session.fullName,
    note: 'El bache fue reparado.',
    photos: [new Blob(['cierre'], { type: 'image/jpeg' })],
  });
  assert.deepEqual(selectCrewWorkOrders(await getReports(), session), []);
});
