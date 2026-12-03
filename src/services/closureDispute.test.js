import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyClosureDispute,
  isDisputeOpen,
  markDisputeReviewed,
} from './closureDispute.js';
import { validateCrewAssignment } from './crewAssignment.js';
import { validateTechnicalClosure } from './technicalClosure.js';
import { applySolutionConfirmation, extractClosureCertificate } from './closureConfirmation.js';

function createAttendedReport(overrides = {}) {
  const report = {
    ticket: 'RC-2601',
    reporterId: 'reportante',
    confirmations: [{ reporterId: 'confirmante' }],
    status: 'Admitido a trámite',
    category: 'Baches',
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
    history: [{ at: '2026-12-01T08:00:00.000Z', action: 'Reporte registrado' }],
    auditLog: [{
      id: 'RC-2601:1',
      at: '2026-12-01T08:00:00.000Z',
      action: 'Reporte registrado',
      actor: 'reportante',
      role: 'ciudadano',
      previousStatus: '',
      newStatus: 'Registrado / Recibido',
    }],
  };
  const assigned = validateCrewAssignment(report, {
    department: 'Red Vial',
    crew: 'Cuadrilla de bacheo',
    instructions: 'Reparar el pavimento.',
    deadline: '2099-12-31',
    responsible: 'Gestor Municipal',
  }, '2026-12-02T08:00:00.000Z');
  const closed = validateTechnicalClosure(assigned, {
    worker: 'Encargado de Cuadrilla',
    note: 'Bache reparado.',
    photos: [{ size: 12, type: 'image/jpeg' }],
  }, '2026-12-03T08:00:00.000Z');
  return { ...closed, ...overrides };
}

test('applyClosureDispute registra inconformidad auditada sin reabrir el expediente', () => {
  const report = createAttendedReport();
  const updated = applyClosureDispute(report, {
    reporterId: 'confirmante',
    observation: 'El bache persiste después de la reparación.',
    now: '2026-12-04T08:00:00.000Z',
  });

  assert.equal(updated.status, report.status);
  assert.equal(updated.closureDispute.status, 'open');
  assert.equal(updated.closureDispute.reporterId, 'confirmante');
  assert.equal(updated.closureDispute.reviewedAt, null);
  assert.equal(updated.history.length, report.history.length + 1);
  assert.equal(updated.history.at(-1).type, 'closure-dispute');
  assert.equal(updated.auditLog.at(-1).actor, 'confirmante');
  assert.equal(updated.auditLog.at(-1).role, 'ciudadano');
  assert.equal(isDisputeOpen(updated), true);
});

test('applyClosureDispute valida autorización, observación, duplicados, estado y plazo', () => {
  const report = createAttendedReport();
  const input = {
    reporterId: 'reportante',
    observation: 'La reparación no resolvió el problema.',
    now: '2026-12-04T08:00:00.000Z',
  };

  assert.throws(() => applyClosureDispute(report, { ...input, reporterId: 'ajeno' }), /Solo la persona reportante/i);
  assert.throws(() => applyClosureDispute(report, { ...input, observation: 'corto' }), /entre 10 y 500/i);
  assert.throws(() => applyClosureDispute(report, { ...input, observation: 'a'.repeat(501) }), /entre 10 y 500/i);
  assert.throws(() => applyClosureDispute(report, { ...input, observation: '   ' }), /entre 10 y 500/i);
  assert.throws(() => applyClosureDispute({ ...report, status: 'En atención' }, input), /atendido con cierre técnico/i);
  assert.throws(() => applyClosureDispute({ ...report, technicalClosure: null }, input), /atendido con cierre técnico/i);
  assert.throws(() => applyClosureDispute(report, {
    ...input,
    now: '2026-12-07T08:00:01.000Z',
  }), /plazo de 72 horas/i);
  assert.throws(() => applyClosureDispute({ ...report, closureArchived: true }, input), /archivado/i);

  const open = applyClosureDispute(report, input);
  assert.throws(() => applyClosureDispute(open, input), /Ya existe una inconformidad abierta/i);
  assert.equal(extractClosureCertificate(open, { now: input.now }).canConfirmSolution, false);
  assert.throws(() => applySolutionConfirmation(open, { now: input.now }), /inconformidad abierta/i);
});

test('markDisputeReviewed cierra la alerta con historial y auditoría, sin reabrir el reporte', () => {
  const report = applyClosureDispute(createAttendedReport(), {
    reporterId: 'reportante',
    observation: 'La reparación no resolvió el problema.',
    now: '2026-12-04T08:00:00.000Z',
  });
  assert.throws(() => markDisputeReviewed(report, {
    reviewer: 'Encargado de Cuadrilla',
    role: 'cuadrilla',
  }), /no está autorizado/i);
  const reviewed = markDisputeReviewed(report, {
    reviewer: 'Gestora Municipal',
    role: 'gestor',
    now: '2026-12-05T08:00:00.000Z',
  });

  assert.equal(reviewed.status, report.status);
  assert.equal(reviewed.closureDispute.status, 'reviewed');
  assert.equal(reviewed.closureDispute.reviewedBy, 'Gestora Municipal');
  assert.equal(reviewed.closureDispute.reviewedAt, '2026-12-05T08:00:00.000Z');
  assert.equal(isDisputeOpen(reviewed), false);
  assert.equal(reviewed.auditLog.at(-1).role, 'gestor');
  assert.throws(() => markDisputeReviewed(reviewed, {
    reviewer: 'Gestora Municipal',
    role: 'gestor',
  }), /no tiene una inconformidad abierta/i);
});
