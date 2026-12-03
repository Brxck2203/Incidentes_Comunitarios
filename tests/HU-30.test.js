import test from 'node:test';
import assert from 'node:assert/strict';
import { createReport, getReports } from '../src/services/reportRepository.js';
import { compareHeatmapPeriods } from '../src/services/heatmapComparison.js';
import { mockIndexedDB } from './helpers/mockIndexedDB.js';

test('HU-30: compara los reportes georreferenciados guardados entre dos periodos', async () => {
  mockIndexedDB([], 2);
  await createReport({
    photos: [new Blob(['evidencia'], { type: 'image/jpeg' })],
    position: { lat: 10.3241, lng: -84.4311 },
    category: 'Baches',
  });
  await createReport({
    photos: [new Blob(['evidencia'], { type: 'image/jpeg' })],
    position: { lat: 10.3242, lng: -84.4312 },
    category: 'Baches',
  });

  const reports = await getReports();
  const result = compareHeatmapPeriods(reports, {
    periodA: { fromDate: '1900-01-01', toDate: '1900-01-01' },
    periodB: { fromDate: '1900-01-02', toDate: '9999-12-31' },
    category: 'Baches',
  });

  assert.equal(result.totals.periodA, 0);
  assert.equal(result.totals.periodB, 2);
  assert.equal(result.cells.length, 1);
  assert.equal(result.cells[0].trend, 'nueva');
});
