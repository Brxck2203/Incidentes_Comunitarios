import { AlertIcon, RetryIcon } from '../icons.jsx';

function simplifyErrorMessage(rawMessage) {
  if (!rawMessage) return '';
  const text = String(rawMessage);
  const lower = text.toLocaleLowerCase();

  if (lower.includes('ubicación') && (lower.includes('denegad') || lower.includes('permiso'))) {
    return 'Activa el permiso de ubicación para enviar.';
  }
  if (lower.includes('ubicación') && (lower.includes('no se pudo obtener') || lower.includes('gps'))) {
    return 'No pudimos obtener tu ubicación. Intenta al aire libre.';
  }
  if (lower.includes('geolocalización')) {
    return 'Tu navegador no tiene GPS disponible.';
  }
  if (lower.includes('micrófono') && (lower.includes('permita') || lower.includes('denegad') || lower.includes('acceso'))) {
    return 'Permite usar el micrófono o toma una foto.';
  }
  if (lower.includes('grabación de voz requiere') || lower.includes('formato de audio')) {
    return 'Este navegador no graba voz. Usa Foto.';
  }
  if (lower.includes('no generó audio')) {
    return 'No se grabó sonido. Intenta grabar otra vez.';
  }
  return text;
}

export default function ErrorBanner({
  message,
  canRetry = false,
  onRetry,
  busy = false,
}) {
  const friendlyMessage = simplifyErrorMessage(message);
  if (!friendlyMessage) return null;

  return (
    <div className="rp-error-banner" role="alert">
      <div className="rp-error-row">
        <span className="rp-error-icon">
          <AlertIcon size={36} />
        </span>
        <p className="rp-error-text">{friendlyMessage}</p>
      </div>
      {canRetry && onRetry && (
        <button
          type="button"
          className="rp-btn rp-btn-secondary rp-retry-btn"
          disabled={busy}
          onClick={onRetry}
          aria-label="Reintentar envío del reporte"
        >
          <RetryIcon size={32} />
          <span>Reintentar</span>
        </button>
      )}
    </div>
  );
}
