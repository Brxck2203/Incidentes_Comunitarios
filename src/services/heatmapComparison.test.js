import test from 'node:test';
import assert from 'node:assert/strict';
import { compareHeatmapPeriods } from './heatmapComparison.js';

const periodA = { fromDate: '2026-01-01', toDate: '2026-01-31' };
const periodB = { fromDate: '2026-02-01', toDate: '2026-02-28' };

function makeReport(ticket, date, position, category = 'Baches') {
  return {
    ticket,
    createdAt: `${date}T12:00:00.000Z`,
    status: 'Registrado / Recibido',
    category,
    position,
  };
}

function point(lat, lng) {
  return { lat, lng };
}

test('compareHeatmapPeriods clasifica disminución, aumento, zona nueva y sin reportes recientes', () => {
  const reports = [
    ...Array.from({ length: 3 }, (_, i) =>
      makeReport(`A-DOWN-${i}`, '2026-01-10', point(10.3241, -84.4311))),
    makeReport('B-DOWN', '2026-02-10', point(10.3241, -84.4311)),
    ...Array.from({ length: 2 }, (_, i) =>
      makeReport(`A-UP-${i}`, '2026-01-10', point(10.3401, -84.4401))),
    ...Array.from({ length: 4 }, (_, i) =>
      makeReport(`B-UP-${i}`, '2026-02-10', point(10.3401, -84.4401))),
    ...Array.from({ length: 2 }, (_, i) =>
      makeReport(`B-NEW-${i}`, '2026-02-10', point(10.3601, -84.4601))),
    makeReport('A-QUIET', '2026-01-10', point(10.3801, -84.4801)),
  ];

  const result = compareHeatmapPeriods(reports, { periodA, periodB });
  const trends = Object.fromEntries(result.cells.map((cell) => [cell.trend, cell]));

  assert.equal(trends.disminuyó.countA, 3);
  assert.equal(trends.disminuyó.countB, 1);
  assert.equal(trends.disminuyó.delta, -2);
  assert.equal(trends.disminuyó.changePercent, -66.67);
  assert.equal(trends.aumentó.delta, 2);
  assert.equal(trends.nueva.changePercent, null);
  assert.equal(trends['sin reportes recientes'].countB, 0);
  assert.equal(result.largestReductions[0].trend, 'disminuyó');
  assert.equal(result.overlapWarning, false);
});

test('compareHeatmapPeriods identifica periodos superpuestos sin rechazarlos y mantiene zonas sin cambio', () => {
  const report = makeReport('RC-SAME', '2026-01-15', point(10.3241, -84.4311));
  const result = compareHeatmapPeriods([report], {
    periodA,
    periodB: { fromDate: '2026-01-15', toDate: '2026-02-15' },
  });

  assert.equal(result.overlapWarning, true);
  assert.equal(result.totals.periodA, 1);
  assert.equal(result.totals.periodB, 1);
  assert.equal(result.cells[0].trend, 'sin cambio');
});

test('compareHeatmapPeriods valida ambos rangos, sus límites y la categoría oficial', () => {
  assert.throws(() => compareHeatmapPeriods([], { periodA, periodB: null }), /Periodo B/i);
  assert.throws(() => compareHeatmapPeriods([], {
    periodA: { fromDate: '2026-02-31', toDate: '2026-03-01' },
    periodB,
  }), /fechas válidas/i);
  assert.throws(() => compareHeatmapPeriods([], {
    periodA: { fromDate: '2026-02-10', toDate: '2026-02-01' },
    periodB,
  }), /no puede ser posterior/i);
  assert.throws(() => compareHeatmapPeriods([], {
    periodA,
    periodB,
    category: 'Inventada',
  }), /categoría válida/i);
});

test('compareHeatmapPeriods filtra por categoría y acepta periodos sin datos', () => {
  const reports = [
    makeReport('RC-1', '2026-01-10', point(10.3241, -84.4311), 'Baches'),
    makeReport('RC-2', '2026-02-10', point(10.3241, -84.4311), 'Basura clandestina'),
  ];
  const filtered = compareHeatmapPeriods(reports, { periodA, periodB, category: 'Baches' });
  assert.equal(filtered.totals.periodA, 1);
  assert.equal(filtered.totals.periodB, 0);
  assert.equal(filtered.cells[0].trend, 'sin reportes recientes');

  const empty = compareHeatmapPeriods([], { periodA, periodB });
  assert.deepEqual(empty.totals, { periodA: 0, periodB: 0, difference: 0 });
  assert.deepEqual(empty.cells, []);
});

test('compareHeatmapPeriods procesa 2500 reportes en menos de 250 ms', () => {
  const reports = Array.from({ length: 2500 }, (_, index) =>
    makeReport(
      `RC-BULK-${index}`,
      index % 2 === 0 ? '2026-01-10' : '2026-02-10',
      point(10.3 + (index % 10) * 0.004, -84.45 + (Math.floor(index / 10) % 10) * 0.004),
    ),
  );
  const warmupReports = reports.slice(0, 250);
  compareHeatmapPeriods(warmupReports, { periodA, periodB });
  compareHeatmapPeriods(warmupReports, { periodA, periodB });
  compareHeatmapPeriods(reports, { periodA, periodB });
  const measurements = [];
  let result;
  for (let run = 0; run < 3; run += 1) {
    const start = performance.now();
    result = compareHeatmapPeriods(reports, { periodA, periodB });
    measurements.push(performance.now() - start);
  }
  measurements.sort((a, b) => a - b);
  const medianMs = measurements[1];

  assert.equal(result.totals.periodA, 1250);
  assert.equal(result.totals.periodB, 1250);
  assert.ok(result.cells.length > 0);
  assert.ok(medianMs < 250, `Tiempo excesivo de comparación: ${medianMs.toFixed(2)} ms`);
});
