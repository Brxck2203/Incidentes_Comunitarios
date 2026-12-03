import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStatisticsCsv,
  buildStatisticsReportModel,
  exportFileName,
} from './statisticsExport.js';
import { buildStatisticsPdfBytes } from './statisticsPdf.js';

const generatedAt = '2026-12-02T15:30:00.000Z';

function createStats(overrides = {}) {
  return {
    filters: { fromDate: '2026-11-01', toDate: '2026-11-30', category: 'Baches' },
    totals: {
      totalIncidents: 4,
      activeCount: 2,
      resolvedCount: 1,
      dismissedCount: 1,
      overallAverageHours: 12,
      overallAverageLabel: '12 h',
    },
    byStatus: [{ status: 'Atendido', count: 1, percentage: 25 }],
    byDepartment: [{
      department: 'Red Vial',
      resolvedCount: 1,
      measuredCount: 1,
      averageHours: 12,
      averageLabel: '12 h',
    }],
    resolvedByCategory: [{ category: 'Baches', resolvedCount: 1 }],
    exclusions: {
      consolidatedSecondariesSkipped: 2,
      excludedMissingDepartment: 1,
      excludedInvalidClosureDate: 0,
    },
    ...overrides,
  };
}

test('buildStatisticsReportModel conserva filtros, indicadores, tablas y notas de exclusión', () => {
  const model = buildStatisticsReportModel(createStats(), { generatedAt });
  assert.equal(model.generatedAt, generatedAt);
  assert.deepEqual(model.filters, {
    fromDate: '2026-11-01',
    toDate: '2026-11-30',
    category: 'Baches',
  });
  assert.equal(model.summary[0].value, 4);
  assert.deepEqual(model.byStatus[0], { status: 'Atendido', count: 1, percentage: 25 });
  assert.equal(model.byDepartment[0].averageLabel, '12 h');
  assert.equal(model.resolvedByCategory[0].resolvedCount, 1);
  assert.equal(model.exclusions[0].count, 2);
});

test('buildStatisticsCsv incluye BOM, usa RFC 4180 y neutraliza fórmulas en texto', () => {
  const model = buildStatisticsReportModel(createStats({
    filters: { fromDate: '', toDate: '', category: '=HYPERLINK("x")' },
    byStatus: [{ status: 'Estado, "especial"\nsegunda línea', count: 1, percentage: 100 }],
    byDepartment: [],
    resolvedByCategory: [],
  }), { generatedAt });
  const csv = buildStatisticsCsv(model);

  assert.equal(csv.charCodeAt(0), 0xFEFF);
  assert.ok(csv.includes('\r\n'));
  assert.ok(csv.includes('"Filtros","Fecha inicial","Todas",""'));
  assert.ok(csv.includes('"Filtros","Categoría","\'=HYPERLINK(""x"")",""'));
  assert.ok(csv.includes('"Estados","Estado, ""especial""\nsegunda línea","1","100%"'));
  assert.ok(csv.includes('"Exclusiones","Casos secundarios consolidados excluidos","2",""'));
});

test('exportFileName crea nombres acotados por formato, fecha y categoría normalizada', () => {
  assert.equal(
    exportFileName('csv', { category: 'Ramas/arbolado' }, generatedAt),
    'estadisticas-2026-12-02-ramas-arbolado.csv',
  );
  assert.equal(exportFileName('pdf', {}, generatedAt), 'estadisticas-2026-12-02.pdf');
  assert.throws(() => exportFileName('exe', {}, generatedAt), /PDF o CSV/);
  assert.throws(() => exportFileName('pdf', {}, 'no-es-fecha'), /fecha de generación/i);
});

test('buildStatisticsReportModel y buildStatisticsCsv aceptan estadísticas vacías', () => {
  const model = buildStatisticsReportModel(createStats({
    filters: { fromDate: '', toDate: '', category: '' },
    totals: {
      totalIncidents: 0,
      activeCount: 0,
      resolvedCount: 0,
      dismissedCount: 0,
      overallAverageHours: null,
      overallAverageLabel: 'Sin cierres',
    },
    byStatus: [],
    byDepartment: [],
    resolvedByCategory: [],
    exclusions: {},
  }), { generatedAt });
  assert.deepEqual(model.filters, { fromDate: 'Todas', toDate: 'Todas', category: 'Todas' });
  assert.match(buildStatisticsCsv(model), /"Resumen","Total de incidentes","0"/);
});

test('buildStatisticsPdfBytes genera un PDF que inicia con la firma PDF', () => {
  const model = buildStatisticsReportModel(createStats(), { generatedAt });
  const bytes = new Uint8Array(buildStatisticsPdfBytes(model));
  assert.equal(new TextDecoder().decode(bytes.slice(0, 4)), '%PDF');
});
