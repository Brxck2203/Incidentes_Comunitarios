import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignReportCrew,
  closeTechnicalOrder,
  createReport,
  recordMunicipalDecision,
} from '../src/services/reportRepository.js';
import { consolidateReports } from '../src/services/consolidationService.js';
import { lookupPublicTicket } from '../src/services/publicTicketTracking.js';
import { mockIndexedDB, original } from './helpers/mockIndexedDB.js';

const photo = () => new Blob(['evidencia final'], { type: 'image/png' });

async function createSampleReport(reporterId) {
  return createReport({
    reporterId,
    photos: [photo()],
    position: { lat: 10.324, lng: -84.431 },
    category: 'Baches',
  });
}

test('HU-20: consulta pública muestra dictamen y resultado de cierre del expediente maestro sin datos privados', async () => {
  mockIndexedDB([original], 2);

  const dismissed = await createSampleReport('reportante-privado');
  await recordMunicipalDecision(dismissed.ticket, {
    action: 'dismiss',
    cause: 'Fuera de jurisdicción cantonal',
    justification: 'La ubicación pertenece a otro cantón.',
    responsible: 'Gestor privado',
  });

  const dismissedView = await lookupPublicTicket(dismissed.ticket);
  assert.equal(dismissedView.outcome.type, 'dismissed');
  assert.equal(dismissedView.outcome.cause, 'Fuera de jurisdicción cantonal');
  assert.equal(dismissedView.outcome.explanation, 'La ubicación pertenece a otro cantón.');

  const master = await createSampleReport('ciudadano-maestro');
  const secondary = await createSampleReport('ciudadano-secundario');
  await consolidateReports({
    tickets: [master.ticket, secondary.ticket],
    masterTicket: master.ticket,
    reason: 'Incidentes en el mismo sitio',
    official: 'Gestor privado',
  });
  await recordMunicipalDecision(master.ticket, {
    action: 'admit',
    responsible: 'Gestor privado',
  });
  await assignReportCrew(master.ticket, {
    department: 'Red Vial',
    crew: 'Cuadrilla de bacheo',
    instructions: 'Reparar el pavimento.',
    deadline: '2099-12-31',
    responsible: 'Gestor privado',
  });
  await closeTechnicalOrder(master.ticket, {
    worker: 'Encargado privado',
    note: 'El pavimento fue reparado.',
    photos: [photo()],
  });

  const closedView = await lookupPublicTicket(secondary.ticket);
  assert.equal(closedView.outcome.type, 'closed');
  assert.equal(closedView.outcome.note, 'El pavimento fue reparado.');
  assert.equal(closedView.outcome.department, 'Red Vial');
  assert.equal(closedView.outcome.photos.length, 1);
  assert.doesNotMatch(
    JSON.stringify({ dismissedView, closedView }),
    /reportante-privado|ciudadano-maestro|ciudadano-secundario|Gestor privado|Encargado privado|reporterId|confirmations|position|worker/,
  );
});
