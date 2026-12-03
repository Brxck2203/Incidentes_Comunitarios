import { categories } from './reportRepository.js';
import { buildIncidentHeatmap } from './incidentHeatmap.js';

function parsePeriod(period, label) {
  if (!period || typeof period !== 'object') {
    throw new Error(`Define las fechas de inicio y fin del ${label}.`);
  }
  const { fromDate, toDate } = period;
  const isValidDate = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  };
  if (!isValidDate(fromDate) || !isValidDate(toDate)) {
    throw new Error(`El ${label} requiere fechas válidas de inicio y fin.`);
  }
  const start = Date.parse(`${fromDate}T00:00:00.000Z`);
  const end = Date.parse(`${toDate}T23:59:59.999Z`);
  if (start > end) {
    throw new Error(`La fecha inicial del ${label} no puede ser posterior a la fecha final.`);
  }
  return { fromDate, toDate, start, end };
}

function resolveTrend(countA, countB) {
  if (countA === 0 && countB > 0) return 'nueva';
  if (countB === 0 && countA > 0) return 'sin reportes recientes';
  if (countB < countA) return 'disminuyó';
  if (countB > countA) return 'aumentó';
  return 'sin cambio';
}

function compareCells(id, cellA, cellB, effectiveMax) {
  const countA = cellA?.count || 0;
  const countB = cellB?.count || 0;
  const delta = countB - countA;
  const maxCount = Math.max(countA, countB);
  return {
    id,
    bounds: cellB?.bounds || cellA.bounds,
    center: cellB?.center || cellA.center,
    countA,
    countB,
    delta,
    changePercent: countA === 0 ? null : Number(((delta / countA) * 100).toFixed(2)),
    trend: resolveTrend(countA, countB),
    intensityRatio: Number((maxCount / effectiveMax).toFixed(4)),
  };
}

export function compareHeatmapPeriods(
  reports,
  { category = '', periodA, periodB, gridStepDegrees } = {},
) {
  const normalizedCategory = typeof category === 'string' ? category.trim() : null;
  if (normalizedCategory === null
    || (normalizedCategory && !categories.includes(normalizedCategory))) {
    throw new Error('Selecciona una categoría válida para comparar el mapa de calor.');
  }

  const parsedA = parsePeriod(periodA, 'Periodo A');
  const parsedB = parsePeriod(periodB, 'Periodo B');
  if (!Array.isArray(reports)) {
    throw new Error('La colección de reportes para el mapa de calor no es válida.');
  }
  const reportsA = [];
  const reportsB = [];
  const seenTickets = new Set();
  for (const report of reports) {
    if (!report || typeof report !== 'object') continue;
    const ticket = typeof report.ticket === 'string' ? report.ticket.trim() : '';
    if (!ticket || seenTickets.has(ticket)) continue;
    seenTickets.add(ticket);

    const timestamp = Date.parse(report.createdAt || report.capturedAt || '');
    if (!Number.isFinite(timestamp)) continue;
    if (timestamp >= parsedA.start && timestamp <= parsedA.end) reportsA.push(report);
    if (timestamp >= parsedB.start && timestamp <= parsedB.end) reportsB.push(report);
  }

  const heatmapA = buildIncidentHeatmap(reportsA, {
    category: normalizedCategory,
    gridStepDegrees,
  });
  const heatmapB = buildIncidentHeatmap(reportsB, {
    category: normalizedCategory,
    gridStepDegrees,
  });
  const cellsA = new Map(heatmapA.cells.map((cell) => [cell.id, cell]));
  const cellsB = new Map(heatmapB.cells.map((cell) => [cell.id, cell]));
  const effectiveMax = Math.max(heatmapA.maxCellCount, heatmapB.maxCellCount, 4);
  const cells = [];
  for (const [id, cellA] of cellsA) {
    cells.push(compareCells(id, cellA, cellsB.get(id), effectiveMax));
  }
  for (const [id, cellB] of cellsB) {
    if (!cellsA.has(id)) cells.push(compareCells(id, null, cellB, effectiveMax));
  }
  cells.sort((a, b) =>
    Math.abs(b.delta) - Math.abs(a.delta)
      || Math.max(b.countA, b.countB) - Math.max(a.countA, a.countB)
      || a.id.localeCompare(b.id),
  );
  const largestReductions = cells.filter((cell) => cell.delta < 0);

  return {
    category: normalizedCategory,
    periodA: { fromDate: parsedA.fromDate, toDate: parsedA.toDate },
    periodB: { fromDate: parsedB.fromDate, toDate: parsedB.toDate },
    overlapWarning: parsedA.start <= parsedB.end && parsedB.start <= parsedA.end,
    totals: {
      periodA: heatmapA.mappedReportsCount,
      periodB: heatmapB.mappedReportsCount,
      difference: heatmapB.mappedReportsCount - heatmapA.mappedReportsCount,
    },
    cells,
    topChanges: cells,
    largestReductions,
    maxCellCount: effectiveMax,
  };
}
