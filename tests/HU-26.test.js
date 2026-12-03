import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignReportCrew,
  closeTechnicalOrder,
  confirmIncident,
  createReport,
  getReport,
  recordMunicipalDecision,
} from '../src/services/reportRepository.js';
import { consolidateReports } from '../src/services/consolidationService.js';
import {
  ARCHIVED_CLOSURE_STATUS,
  ATTENDED_STATUS,
  confirmClosureSolution,
  extractClosureCertificate,
} from '../src/services/closureConfirmation.js';
import {
  markClosureDisputeReviewed,
  reportClosureDissatisfaction,
} from '../src/services/closureDispute.js';
import { getConsolidatedTrackingForTicket } from '../src/services/consolidatedTracking.js';
import { mockIndexedDB, original } from './helpers/mockIndexedDB.js';

const photo = () => new Blob(['evidencia'], { type: 'image/jpeg' });

async function createSampleReport(reporterId) {
  return createReport({
    reporterId,
    photos: [photo()],
    position: { lat: 10.324, lng: -84.431 },
    category: 'Baches',
  });
}

async function admitAssignAndClose(ticket) {
  await recordMunicipalDecision(ticket, { action: 'admit', responsible: 'Gestor Municipal' });
  await assignReportCrew(ticket, {
    department: 'Red Vial',
    crew: 'Cuadrilla de bacheo',
    instructions: 'Reparar el pavimento.',
    deadline: '2099-12-31',
    responsible: 'Gestor Municipal',
  });
  return closeTechnicalOrder(ticket, {
    worker: 'Encargado de Cuadrilla',
    note: 'El bache fue reparado.',
    photos: [photo()],
  });
}

test('HU-26: registra inconformidad auditada, bloquea el archivo y permite confirmarlo tras la revisión', async () => {
  mockIndexedDB([original], 2);
  const report = await createSampleReport('ciudadano-reportante');
  await confirmIncident(report.ticket, [], 'ciudadano-confirmante');
  const closed = await admitAssignAndClose(report.ticket);
  const disputeAt = new Date(Date.parse(closed.technicalClosure.at) + 2 * 60 * 60 * 1000).toISOString();
  const reviewAt = new Date(Date.parse(closed.technicalClosure.at) + 3 * 60 * 60 * 1000).toISOString();
  const observation = 'El bache persiste después de la reparación.';

  await assert.rejects(
    reportClosureDissatisfaction(report.ticket, {
      reporterId: 'ciudadano-ajeno',
      observation,
      now: disputeAt,
    }),
    /Solo la persona reportante o quienes confirmaron/i,
  );
  const disputed = await reportClosureDissatisfaction(report.ticket, {
    reporterId: 'ciudadano-confirmante',
    observation,
    now: disputeAt,
  });
  assert.equal(disputed.status, ATTENDED_STATUS);
  assert.equal(disputed.closureDispute.status, 'open');
  assert.equal(disputed.auditLog.at(-1).role, 'ciudadano');
  assert.equal(extractClosureCertificate(disputed, { now: disputeAt }).canConfirmSolution, false);

  await assert.rejects(
    confirmClosureSolution(report.ticket, { reporterId: 'ciudadano-reportante', now: disputeAt }),
    /inconformidad abierta/i,
  );
  const reviewed = await markClosureDisputeReviewed(report.ticket, {
    reviewer: 'Gestora Municipal',
    role: 'gestor',
    now: reviewAt,
  });
  assert.equal(reviewed.status, ATTENDED_STATUS);
  assert.equal(reviewed.closureDispute.status, 'reviewed');
  assert.equal(reviewed.auditLog.at(-1).role, 'gestor');

  const confirmed = await confirmClosureSolution(report.ticket, {
    reporterId: 'ciudadano-reportante',
    now: reviewAt,
  });
  assert.equal(confirmed.status, ARCHIVED_CLOSURE_STATUS);
  const stored = await getReport(report.ticket);
  assert.equal(stored.closureDispute.status, 'reviewed');
  assert.equal(stored.history.length, closed.history.length + 3);
});

test('HU-26: un ticket secundario crea la inconformidad en el maestro sin divulgar identidad en tracking', async () => {
  mockIndexedDB([original], 2);
  const master = await createSampleReport('ciudadano-maestro');
  const secondary = await createSampleReport('ciudadano-secundario');
  await consolidateReports({
    tickets: [master.ticket, secondary.ticket],
    masterTicket: master.ticket,
    reason: 'Incidentes persistentes en el mismo sitio',
    official: 'Gestor Municipal',
  });
  const closed = await admitAssignAndClose(master.ticket);
  const at = new Date(Date.parse(closed.technicalClosure.at) + 60 * 60 * 1000).toISOString();

  const updatedMaster = await reportClosureDissatisfaction(secondary.ticket, {
    reporterId: 'ciudadano-secundario',
    observation: 'El problema aún continúa en el mismo punto.',
    now: at,
  });
  assert.equal(updatedMaster.ticket, master.ticket);
  assert.equal(updatedMaster.closureDispute.status, 'open');

  const { tracking } = await getConsolidatedTrackingForTicket(secondary.ticket);
  assert.equal(tracking.effectiveClosureDispute.status, 'open');
  assert.equal(tracking.effectiveClosureDispute.observation, 'El problema aún continúa en el mismo punto.');
  assert.equal('reporterId' in tracking.effectiveClosureDispute, false);
  assert.equal('reviewedBy' in tracking.effectiveClosureDispute, false);
});
