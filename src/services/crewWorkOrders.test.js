import test from 'node:test';
import assert from 'node:assert/strict';
import {
  selectCrewWorkOrders,
  sortCrewWorkOrders,
  validateStartAttention,
} from './crewWorkOrders.js';

function createOrder(overrides = {}) {
  return {
    ticket: 'RC-1701',
    category: 'Baches',
    status: 'Asignado',
    severity: 'Moderado',
    confirmations: [],
    position: { lat: 10, lng: -84 },
    createdAt: '2026-12-01T10:00:00.000Z',
    assignment: {
      crew: 'Cuadrilla de bacheo',
      department: 'Red Vial',
      deadline: '2026-12-10',
    },
    history: [],
    ...overrides,
  };
}

test('selectCrewWorkOrders filtra por cuadrilla y dependencia y excluye secundarios o estados no operativos', () => {
  const orders = [
    createOrder(),
    createOrder({ ticket: 'RC-1702', status: 'Atendido' }),
    createOrder({ ticket: 'RC-1703', masterTicket: 'RC-1600' }),
    createOrder({ ticket: 'RC-1705', status: 'En atención' }),
    createOrder({
      ticket: 'RC-1704',
      assignment: { crew: 'Cuadrilla de poda', department: 'Parques y Ornato', deadline: '2026-12-10' },
    }),
  ];

  assert.deepEqual(selectCrewWorkOrders(orders, {
    role: 'cuadrilla',
    crew: 'Cuadrilla de bacheo',
    department: 'Red Vial',
  }).map((order) => order.ticket), ['RC-1701', 'RC-1705']);
  assert.equal(selectCrewWorkOrders(orders, {
    role: 'cuadrilla',
    crew: '',
    department: 'Red Vial',
  }).length, 0);
  assert.deepEqual(selectCrewWorkOrders(orders, { role: 'gestor' }).map((order) => order.ticket), [
    'RC-1701',
    'RC-1705',
    'RC-1704',
  ]);
  assert.deepEqual(selectCrewWorkOrders(orders, { role: 'ciudadano' }), []);
});

test('sortCrewWorkOrders prioriza gravedad, cercanía y luego vencimiento y antigüedad', () => {
  const orders = [
    createOrder({ ticket: 'RC-1710', severity: 'Leve', position: { lat: 10, lng: -84 } }),
    createOrder({ ticket: 'RC-1711', severity: 'Crítico', position: { lat: 10.1, lng: -84 } }),
    createOrder({ ticket: 'RC-1712', severity: 'Crítico', position: { lat: 10.001, lng: -84 } }),
  ];

  assert.deepEqual(sortCrewWorkOrders(orders, { lat: 10, lng: -84 }).map((order) => order.ticket), [
    'RC-1712',
    'RC-1711',
    'RC-1710',
  ]);
  assert.ok(sortCrewWorkOrders(orders, { lat: 10, lng: -84 })[0].distanceMeters < 200);

  const noOrigin = sortCrewWorkOrders([
    createOrder({ ticket: 'RC-1713', assignment: { deadline: '2026-12-11' }, createdAt: '2026-12-01T10:00:00.000Z' }),
    createOrder({ ticket: 'RC-1714', assignment: { deadline: '2026-12-09' }, createdAt: '2026-12-02T10:00:00.000Z' }),
    createOrder({ ticket: 'RC-1715', assignment: { deadline: '2026-12-09' }, createdAt: '2026-11-30T10:00:00.000Z' }),
  ]);
  assert.deepEqual(noOrigin.map((order) => order.ticket), ['RC-1715', 'RC-1714', 'RC-1713']);
  assert.equal(noOrigin[0].distanceMeters, null);
});

test('validateStartAttention cambia a En atención y valida asignación, estado y encargado', () => {
  const report = createOrder();
  const started = validateStartAttention(report, {
    worker: ' Encargado de cuadrilla ',
    at: '2026-12-03T11:00:00.000Z',
  });

  assert.equal(started.status, 'En atención');
  assert.equal(started.history.at(-1).previousStatus, 'Asignado');
  assert.equal(started.history.at(-1).newStatus, 'En atención');
  assert.equal(started.history.at(-1).worker, 'Encargado de cuadrilla');
  assert.equal(started.receptionEvent, 'Atención de la orden iniciada');
  assert.throws(() => validateStartAttention({ ...report, status: 'Admitido a trámite' }, { worker: 'A' }), /Solo se puede iniciar/i);
  assert.throws(() => validateStartAttention({ ...report, assignment: null }, { worker: 'A' }), /asignación de cuadrilla/i);
  assert.throws(() => validateStartAttention({ ...report, masterTicket: 'RC-1600' }, { worker: 'A' }), /expediente maestro/i);
  assert.throws(() => validateStartAttention(report, { worker: ' ' }), /Indica el encargado/i);
  assert.throws(() => validateStartAttention(report, { worker: 'x'.repeat(121) }), /máximo 120/i);
  assert.throws(() => validateStartAttention(report, { worker: 'Encargado', at: 'no-es-fecha' }), /fecha de inicio/i);
});
