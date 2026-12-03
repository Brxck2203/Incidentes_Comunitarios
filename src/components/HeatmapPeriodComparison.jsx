import { useState } from 'react';
import { compareHeatmapPeriods } from '../services/heatmapComparison.js';

function formatDifference(value) {
  const amount = Math.abs(value);
  if (value < 0) return `${amount} reportes menos`;
  if (value > 0) return `${amount} reportes más`;
  return 'la misma cantidad de reportes';
}

function formatPercent(value) {
  return value === null ? 'No aplica' : `${value}%`;
}

export default function HeatmapPeriodComparison({
  reports,
  category,
  comparison,
  onComparisonChange,
}) {
  const [periodA, setPeriodA] = useState({ fromDate: '', toDate: '' });
  const [periodB, setPeriodB] = useState({ fromDate: '', toDate: '' });
  const [error, setError] = useState('');

  function updatePeriod(setPeriod, field, value) {
    setPeriod((current) => ({ ...current, [field]: value }));
    onComparisonChange(null);
    setError('');
  }

  function comparePeriods(event) {
    event.preventDefault();
    setError('');
    try {
      const result = compareHeatmapPeriods(reports, { category, periodA, periodB });
      onComparisonChange(result);
    } catch (failure) {
      onComparisonChange(null);
      setError(
        failure instanceof Error
          ? failure.message
          : 'No se pudieron comparar los periodos seleccionados.',
      );
    }
  }

  function clearComparison() {
    onComparisonChange(null);
    setError('');
    setPeriodA({ fromDate: '', toDate: '' });
    setPeriodB({ fromDate: '', toDate: '' });
  }

  return (
    <section className="heatmap-comparison" aria-labelledby="heatmap-comparison-title">
      <h3 id="heatmap-comparison-title">Comparar concentración entre periodos</h3>
      <form className="heatmap-comparison-form" onSubmit={comparePeriods}>
        {[['A', 'Antes', periodA, setPeriodA], ['B', 'Después', periodB, setPeriodB]].map(
          ([key, label, period, setPeriod]) => (
            <fieldset className="heatmap-period-fields" key={key}>
              <legend>Periodo {key} — {label}</legend>
              <label htmlFor={`heatmap-period-${key.toLowerCase()}-from`}>
                Fecha inicial
                <input
                  id={`heatmap-period-${key.toLowerCase()}-from`}
                  type="date"
                  required
                  value={period.fromDate}
                  max={period.toDate || undefined}
                  onChange={(event) => updatePeriod(setPeriod, 'fromDate', event.target.value)}
                />
              </label>
              <label htmlFor={`heatmap-period-${key.toLowerCase()}-to`}>
                Fecha final
                <input
                  id={`heatmap-period-${key.toLowerCase()}-to`}
                  type="date"
                  required
                  min={period.fromDate || undefined}
                  value={period.toDate}
                  onChange={(event) => updatePeriod(setPeriod, 'toDate', event.target.value)}
                />
              </label>
            </fieldset>
          ),
        )}
        <div className="heatmap-comparison-actions">
          <button type="submit">Comparar periodos</button>
          {comparison && (
            <button type="button" className="secondary" onClick={clearComparison}>
              Quitar comparación
            </button>
          )}
        </div>
      </form>

      {error && <p className="error-message" role="alert">{error}</p>}
      {comparison && (
        <div className="heatmap-comparison-results">
          <p className="heatmap-summary" role="status">
            En el periodo B hubo {formatDifference(comparison.totals.difference)} que en A
            {' '}({comparison.totals.periodA} en A y {comparison.totals.periodB} en B).
          </p>
          {comparison.overlapWarning && (
            <p className="heatmap-overlap-warning" role="status">
              Los periodos se traslapan; la comparación incluye los reportes que coinciden con cada rango.
            </p>
          )}
          {comparison.largestReductions.length > 0 && (
            <div className="heatmap-reductions">
              <h4>Zonas con mayor reducción</h4>
              <ul>
                {comparison.largestReductions.slice(0, 3).map((cell) => (
                  <li key={cell.id}>
                    Zona {cell.id}: {Math.abs(cell.delta)} reportes menos
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="heatmap-comparison-table-wrap">
            <table className="heatmap-comparison-table">
              <caption>Hasta 10 zonas con mayor cambio entre periodos</caption>
              <thead>
                <tr>
                  <th scope="col">Zona de cuadrícula</th>
                  <th scope="col">Periodo A</th>
                  <th scope="col">Periodo B</th>
                  <th scope="col">Cambio</th>
                  <th scope="col">Variación</th>
                  <th scope="col">Tendencia</th>
                </tr>
              </thead>
              <tbody>
                {comparison.topChanges.slice(0, 10).map((cell) => (
                  <tr key={cell.id}>
                    <th scope="row">{cell.id}</th>
                    <td>{cell.countA}</td>
                    <td>{cell.countB}</td>
                    <td>{cell.delta > 0 ? '+' : ''}{cell.delta}</td>
                    <td>{formatPercent(cell.changePercent)}</td>
                    <td>{cell.trend}</td>
                  </tr>
                ))}
                {comparison.topChanges.length === 0 && (
                  <tr>
                    <td colSpan="6">No hay zonas con reportes georreferenciados en estos periodos.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
