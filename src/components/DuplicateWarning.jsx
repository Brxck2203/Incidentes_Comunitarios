import { Link } from 'react-router-dom';
import { AlertIcon, CloseIcon, EyeIcon, SendIcon } from './icons.jsx';

export default function DuplicateWarning({
  matches,
  onContinue,
  onCancel,
  busy = false,
  continueLabel = 'Enviar igual',
}) {
  if (!matches?.length) return null;

  return (
    <div className="rp-duplicate-card" role="alert" aria-live="polite">
      <div className="rp-duplicate-header">
        <span className="rp-duplicate-alert-icon">
          <AlertIcon size={36} />
        </span>
        <h2 className="rp-duplicate-title">Ya hay un reporte cerca</h2>
      </div>

      <ul className="rp-duplicate-list">
        {matches.map((match) => (
          <li key={match.ticket} className="rp-duplicate-item">
            <div className="rp-duplicate-chips">
              <span className="rp-chip rp-chip-ticket">{match.ticket}</span>
              <span className="rp-chip rp-chip-status">{match.status}</span>
              <span className="rp-chip rp-chip-distance">{Math.round(match.distanceMeters)} m</span>
            </div>
            <Link
              className="rp-btn rp-btn-secondary rp-duplicate-view-btn"
              to={`/reportes/${match.ticket}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Ver reporte cercano ${match.ticket} en nueva pestaña`}
            >
              <EyeIcon size={32} />
              <span>Ver</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="rp-duplicate-actions">
        <button
          type="button"
          className="rp-btn rp-btn-primary"
          disabled={busy}
          onClick={onContinue}
          aria-label={continueLabel}
        >
          <SendIcon size={32} />
          <span>{continueLabel}</span>
        </button>

        {onCancel && (
          <button
            type="button"
            className="rp-btn rp-btn-secondary"
            disabled={busy}
            onClick={onCancel}
            aria-label="Cancelar envío"
          >
            <CloseIcon size={32} />
            <span>Cancelar</span>
          </button>
        )}
      </div>
    </div>
  );
}
