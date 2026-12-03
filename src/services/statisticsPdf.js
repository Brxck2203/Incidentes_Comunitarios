import { jsPDF } from 'jspdf';

function addSection(doc, title, rows, y) {
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, y);
  y += 7;
  doc.setFont('helvetica', 'normal');

  for (const row of rows) {
    const lines = doc.splitTextToSize(row, 180);
    for (const line of lines) {
      if (y > 282) {
        doc.addPage();
        y = 16;
      }
      doc.text(line, 14, y);
      y += 6;
    }
  }
  return y + 4;
}

export function buildStatisticsPdfBytes(model) {
  if (!model || typeof model !== 'object' || !model.filters || !Array.isArray(model.summary)) {
    throw new Error('El modelo de estadísticas no es válido para exportar PDF.');
  }
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = 18;
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(model.title, 14, y);
  y += 9;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  y = addSection(doc, 'Generación y filtros', [
    `Generado: ${model.generatedAt}`,
    `Fecha inicial: ${model.filters.fromDate}`,
    `Fecha final: ${model.filters.toDate}`,
    `Categoría: ${model.filters.category}`,
  ], y);
  y = addSection(doc, 'Resumen', (model.summary || []).map((item) => `${item.label}: ${item.value}`), y);
  y = addSection(doc, 'Incidentes por estado', (model.byStatus || []).map(
    (item) => `${item.status}: ${item.count} (${item.percentage}%)`,
  ), y);
  y = addSection(doc, 'Desempeño por dependencia', (model.byDepartment || []).map(
    (item) => `${item.department}: ${item.resolvedCount} casos resueltos; promedio ${item.averageLabel}`,
  ), y);
  y = addSection(doc, 'Casos resueltos por categoría', (model.resolvedByCategory || []).map(
    (item) => `${item.category}: ${item.resolvedCount}`,
  ), y);
  addSection(doc, 'Notas de exclusión', (model.exclusions || []).map(
    (item) => `${item.label}: ${item.count}`,
  ), y);
  return doc.output('arraybuffer');
}
