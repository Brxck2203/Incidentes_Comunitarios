import test from 'node:test';
import assert from 'node:assert/strict';
import { administrativeNotices } from './administrativeNotices.js';

test('administrativeNotices genera avisos de admisión y asignación con ticket, estado y enlace', () => {
  const report = {
    ticket: 'RC-1001',
    reporterId: 'reportante',
    municipalDecision: { action: 'admit', at: '2026-12-01T10:00:00.000Z' },
    assignment: { at: '2026-12-02T10:00:00.000Z' },
    history: [
      { at: '2026-12-02T10:00:00.000Z', action: 'Asignado a cuadrilla (Red Vial).' },
    ],
  };

  const notices = administrativeNotices(report, 'reportante');
  assert.equal(notices.length, 2);
  assert.deepEqual(notices.map((notice) => notice.title), [
    'Cuadrilla asignada',
    'Reporte admitido a trámite',
  ]);
  assert.equal(notices[0].id, 'assign:RC-1001:2026-12-02T10:00:00.000Z');
  assert.match(notices[0].message, /RC-1001.*Asignado/);
  assert.equal(notices[0].url, '/reportes/RC-1001');
  assert.equal(notices[1].id, 'admit:RC-1001:2026-12-01T10:00:00.000Z');
});

test('administrativeNotices mantiene autorización para reportante y confirmante', () => {
  const report = {
    ticket: 'RC-1002',
    reporterId: 'reportante',
    confirmations: [{ reporterId: 'confirmante' }],
    municipalDecision: { action: 'admit', at: '2026-12-01T10:00:00.000Z' },
  };

  assert.equal(administrativeNotices(report, 'reportante').length, 1);
  assert.equal(administrativeNotices(report, 'confirmante').length, 1);
  assert.deepEqual(administrativeNotices(report, 'persona-ajena'), []);
});

test('administrativeNotices da a secundarias avisos del maestro y diferencia reasignaciones', () => {
  const report = {
    ticket: 'RC-1004',
    reporterId: 'reportante-secundario',
    masterTicket: 'RC-1003',
    consolidation: { role: 'secondary', masterTicket: 'RC-1003', consolidatedAt: '2026-11-30T10:00:00.000Z' },
  };
  const tracking = {
    isConsolidatedSecondary: true,
    masterUnavailable: false,
    masterTicket: 'RC-1003',
    effectiveDecision: { action: 'admit', at: '2026-12-01T10:00:00.000Z' },
    masterProgressHistory: [
      { at: '2026-12-02T10:00:00.000Z', action: 'Asignado a Cuadrilla de bacheo.' },
      { at: '2026-12-03T10:00:00.000Z', action: 'Reasignado a Cuadrilla de vías por necesidad operativa.' },
    ],
  };

  const notices = administrativeNotices(report, 'reportante-secundario', tracking);
  assert.equal(notices.length, 4);
  assert.equal(notices[0].title, 'Cuadrilla reasignada');
  assert.equal(notices[0].ticket, 'RC-1003');
  assert.equal(notices[0].url, '/reportes/RC-1003');
  assert.equal(notices[1].title, 'Cuadrilla asignada');
  assert.ok(notices.some((notice) => notice.title === 'Reporte admitido a trámite' && notice.ticket === 'RC-1003'));
  assert.ok(notices.some((notice) => notice.title === 'Reporte unido a expediente maestro'));
  assert.doesNotMatch(JSON.stringify(notices), /Cuadrilla de bacheo|necesidad operativa/);
});

test('administrativeNotices no devuelve avisos con ticket nulo, viewer nulo o maestro no disponible', () => {
  assert.deepEqual(administrativeNotices({ reporterId: 'a' }, 'a'), []);
  assert.deepEqual(administrativeNotices({ ticket: 'RC-1', reporterId: 'a' }, null), []);

  const secondary = {
    ticket: 'RC-2',
    reporterId: 'a',
    masterTicket: 'RC-1',
    consolidation: { role: 'secondary', masterTicket: 'RC-1' },
  };
  assert.deepEqual(administrativeNotices(secondary, 'a', {
    isConsolidatedSecondary: true,
    masterUnavailable: true,
    masterTicket: 'RC-1',
    effectiveDecision: { action: 'admit', at: '2026-12-01T10:00:00.000Z' },
    masterProgressHistory: [],
  }).filter((notice) => notice.id.startsWith('admit:') || notice.id.startsWith('assign:')), []);
});
