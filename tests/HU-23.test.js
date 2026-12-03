import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignReportCrew,
  confirmIncident,
  createReport,
  getReport,
  recordMunicipalDecision,
} from '../src/services/reportRepository.js';
import { administrativeNotices } from '../src/services/administrativeNotices.js';
import { mockIndexedDB, original } from './helpers/mockIndexedDB.js';

test('HU-23: reportante y confirmante reciben avisos persistidos de admisión y asignación', async () => {
  mockIndexedDB([original], 2);
  const report = await createReport({
    reporterId: 'ciudadano-reportante',
    photos: [new Blob(['reporte'], { type: 'image/png' })],
    position: { lat: 10.324, lng: -84.431 },
    category: 'Baches',
  });
  await confirmIncident(report.ticket, [], 'ciudadano-confirmante');
  await recordMunicipalDecision(report.ticket, {
    action: 'admit',
    responsible: 'Gestor Municipal',
  });
  await assignReportCrew(report.ticket, {
    department: 'Red Vial',
    crew: 'Cuadrilla de bacheo',
    instructions: 'Revisar el pavimento.',
    deadline: '2099-12-31',
    responsible: 'Gestor Municipal',
  });

  const persisted = await getReport(report.ticket);
  for (const viewerId of ['ciudadano-reportante', 'ciudadano-confirmante']) {
    const notices = administrativeNotices(persisted, viewerId);
    assert.equal(notices.length, 2);
    assert.ok(notices.some((notice) => notice.message.includes('Admitido a trámite')));
    assert.ok(notices.some((notice) => notice.message.includes('Asignado')));
    assert.ok(notices.every((notice) => notice.url === `/reportes/${report.ticket}`));
  }
  assert.deepEqual(administrativeNotices(persisted, 'otra-persona'), []);
});
