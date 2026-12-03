function normalizeText(value, fallback = '') {
  return typeof value === 'string' ? value.trim() || fallback : fallback;
}

function formatFilter(value) {
  return value || 'Todas';
}

function validateDate(value) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) throw new Error('La fecha de generación del reporte no es válida.');
  return new Date(timestamp).toISOString();
}

export function buildStatisticsReportModel(stats, { generatedAt = new Date().toISOString() } = {}) {
  if (!stats || typeof stats !== 'object' || !stats.totals) {
    throw new Error('No hay estadísticas válidas para exportar.');
  }
  const generated = validateDate(generatedAt);
  const filters = stats.filters || {};
  const totals = stats.totals;

  return {
    title: 'Reporte de estadísticas municipales',
    generatedAt: generated,
    filters: {
      fromDate: formatFilter(normalizeText(filters.fromDate)),
      toDate: formatFilter(normalizeText(filters.toDate)),
      category: formatFilter(normalizeText(filters.category)),
    },
    summary: [
      { label: 'Total de incidentes', value: Number(totals.totalIncidents) || 0 },
      { label: 'En proceso', value: Number(totals.activeCount) || 0 },
      { label: 'Atendidos o resueltos', value: Number(totals.resolvedCount) || 0 },
      { label: 'Desestimados', value: Number(totals.dismissedCount) || 0 },
      {
        label: 'Tiempo promedio general',
        value: normalizeText(totals.overallAverageLabel, 'Sin cierres'),
      },
    ],
    byStatus: (Array.isArray(stats.byStatus) ? stats.byStatus : []).map((item) => ({
      status: normalizeText(item.status, 'Sin estado'),
      count: Number(item.count) || 0,
      percentage: Number(item.percentage) || 0,
    })),
    byDepartment: (Array.isArray(stats.byDepartment) ? stats.byDepartment : []).map((item) => ({
      department: normalizeText(item.department, 'Sin dependencia'),
      resolvedCount: Number(item.resolvedCount) || 0,
      measuredCount: Number(item.measuredCount) || 0,
      averageHours: Number.isFinite(item.averageHours) ? item.averageHours : null,
      averageLabel: normalizeText(item.averageLabel, 'Sin cierres'),
    })),
    resolvedByCategory: (Array.isArray(stats.resolvedByCategory) ? stats.resolvedByCategory : []).map((item) => ({
      category: normalizeText(item.category, 'Sin clasificar'),
      resolvedCount: Number(item.resolvedCount) || 0,
    })),
    exclusions: [
      {
        label: 'Casos secundarios consolidados excluidos',
        count: Number(stats.exclusions?.consolidatedSecondariesSkipped) || 0,
      },
      {
        label: 'Casos sin dependencia excluidos del promedio',
        count: Number(stats.exclusions?.excludedMissingDepartment) || 0,
      },
      {
        label: 'Casos sin fecha de cierre válida excluidos del promedio',
        count: Number(stats.exclusions?.excludedInvalidClosureDate) || 0,
      },
    ],
  };
}

function safeTextCell(value) {
  const text = String(value ?? '');
  return /^[\t\r\n ]*[=+\-@]/.test(text) ? `'${text}` : text;
}

function csvCell(value) {
  const text = typeof value === 'string' ? safeTextCell(value) : String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

export function buildStatisticsCsv(model) {
  if (!model || typeof model !== 'object' || !model.filters || !Array.isArray(model.summary)) {
    throw new Error('El modelo de estadísticas no es válido para exportar CSV.');
  }
  const rows = [
    ['Reporte', model.title, '', ''],
    ['Generación', model.generatedAt, '', ''],
    ['Filtros', 'Fecha inicial', model.filters.fromDate, ''],
    ['Filtros', 'Fecha final', model.filters.toDate, ''],
    ['Filtros', 'Categoría', model.filters.category, ''],
    ['Resumen', 'Indicador', 'Valor', ''],
    ...model.summary.map((item) => ['Resumen', item.label, item.value, '']),
    ['Estados', 'Estado', 'Casos', 'Porcentaje'],
    ...(model.byStatus || []).map((item) => ['Estados', item.status, item.count, `${item.percentage}%`]),
    ['Dependencias', 'Dependencia', 'Casos resueltos', 'Promedio de resolución'],
    ...(model.byDepartment || []).map((item) => [
      'Dependencias',
      item.department,
      item.resolvedCount,
      item.averageLabel,
    ]),
    ['Categorías resueltas', 'Categoría', 'Casos resueltos', ''],
    ...(model.resolvedByCategory || []).map((item) => [
      'Categorías resueltas',
      item.category,
      item.resolvedCount,
      '',
    ]),
    ['Exclusiones', 'Motivo', 'Casos', ''],
    ...(model.exclusions || []).map((item) => ['Exclusiones', item.label, item.count, '']),
  ];
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
}

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function exportFileName(kind, filters = {}, now = new Date().toISOString()) {
  if (kind !== 'csv' && kind !== 'pdf') {
    throw new Error('El formato de exportación debe ser PDF o CSV.');
  }
  const date = validateDate(now).slice(0, 10);
  const category = slugify(filters && typeof filters === 'object' ? filters.category : '');
  return `estadisticas-${date}${category ? `-${category}` : ''}.${kind}`;
}
