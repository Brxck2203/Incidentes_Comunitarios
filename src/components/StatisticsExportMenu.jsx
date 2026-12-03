import { useState } from 'react';
import {
  buildStatisticsCsv,
  buildStatisticsReportModel,
  exportFileName,
} from '../services/statisticsExport.js';
import './StatisticsExportMenu.css';

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  let link;
  try {
    link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
  } finally {
    link?.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export default function StatisticsExportMenu({ stats, disabled = false }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function exportReport(kind) {
    if (busy || disabled || !stats) return;
    setBusy(kind);
    setError('');
    try {
      const generatedAt = new Date().toISOString();
      const model = buildStatisticsReportModel(stats, { generatedAt });
      const filename = exportFileName(kind, stats.filters, generatedAt);
      let blob;
      if (kind === 'csv') {
        blob = new Blob([buildStatisticsCsv(model)], { type: 'text/csv;charset=utf-8;' });
      } else {
        const { buildStatisticsPdfBytes } = await import('../services/statisticsPdf.js');
        blob = new Blob([buildStatisticsPdfBytes(model)], { type: 'application/pdf' });
      }
      downloadBlob(blob, filename);
      setOpen(false);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setBusy('');
    }
  }

  return <div className="statistics-export-menu">
    <button type="button" disabled={disabled || Boolean(busy)}
      aria-expanded={open} aria-controls="statistics-export-options"
      onClick={() => { setOpen((current) => !current); setError(''); }}>
      {busy ? 'Preparando exportación…' : 'Exportar reporte'}
    </button>
    {open && <div id="statistics-export-options" className="statistics-export-options"
      role="group" aria-label="Formato de exportación">
      <button type="button" disabled={disabled || Boolean(busy)} onClick={() => { void exportReport('pdf'); }}>
        {busy === 'pdf' ? 'Generando PDF…' : 'Exportar PDF'}
      </button>
      <button type="button" disabled={disabled || Boolean(busy)} onClick={() => { void exportReport('csv'); }}>
        {busy === 'csv' ? 'Generando CSV…' : 'Exportar CSV'}
      </button>
    </div>}
    {error && <p className="error-message" role="alert">{error}</p>}
  </div>;
}
