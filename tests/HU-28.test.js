import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignReportCrew,
  closeTechnicalOrder,
  createReport,
  getReports,
  recordMunicipalDecision,
} from '../src/services/reportRepository.js';
import { computeMunicipalStatistics } from '../src/services/statisticsMetrics.js';
import {
  buildStatisticsCsv,
  buildStatisticsReportModel,
} from '../src/services/statisticsExport.js';
import { mockIndexedDB, original } from './helpers/mockIndexedDB.js';

test('HU-28: exporta las estadísticas filtradas calculadas desde reportes persistidos', async () => {
  mockIndexedDB([original], 2);
  const report = await createReport({
    reporterId: 'ciudadano-hu28',
    photos: [new Blob(['reporte'], { type: 'image/jpeg' })],
    position: { lat: 10.324, lng: -84.431 },
    category: 'Baches',
  });
  await recordMunicipalDecision(report.ticket, { action: 'admit', responsible: 'Gestor Municipal' });
  await assignReportCrew(report.ticket, {
    department: 'Red Vial',
    crew: 'Cuadrilla de bacheo',
    instructions: 'Reparar el pavimento.',
    deadline: '2099-12-31',
    responsible: 'Gestor Municipal',
  });
  await closeTechnicalOrder(report.ticket, {
    worker: 'Encargado de Cuadrilla',
    note: 'Bache reparado.',
    photos: [new Blob(['cierre'], { type: 'image/jpeg' })],
  });

  const stats = computeMunicipalStatistics(await getReports(), {
    fromDate: '2026-12-01',
    toDate: '2026-12-31',
    category: 'Baches',
  });
  const model = buildStatisticsReportModel(stats, { generatedAt: '2026-12-02T15:30:00.000Z' });
  const csv = buildStatisticsCsv(model);

  assert.equal(model.filters.category, 'Baches');
  assert.equal(model.summary.find((item) => item.label === 'Total de incidentes').value, 1);
  assert.equal(model.byDepartment.find((item) => item.department === 'Red Vial').resolvedCount, 1);
  assert.match(csv, /"Filtros","Categoría","Baches"/);
  assert.match(csv, /"Estados","Atendido","1"/);
});
