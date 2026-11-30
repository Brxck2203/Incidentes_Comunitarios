import { MicIcon, PlayIcon, TrashIcon } from '../icons.jsx';

const RING_RADIUS = 56;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function RecordingPanel({
  seconds,
  maxSeconds = 60,
  onListen,
  onDiscard,
  disabled = false,
}) {
  const elapsed = Math.max(0, Math.min(maxSeconds, maxSeconds - seconds));
  const fraction = elapsed / maxSeconds;
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - fraction);

  function handleListen() {
    try {
      navigator.vibrate?.(20);
    } catch {
      // Dispositivos sin vibración continúan normalmente.
    }
    onListen();
  }

  return (
    <div className="rp-recording-panel" aria-label="Grabando nota de voz">
      <div className="rp-recording-badge" aria-live="polite">
        <span className="rp-recording-dot" aria-hidden="true" />
        <MicIcon size={20} />
        <span>Grabando</span>
      </div>

      <div
        className="rp-recording-ring-wrap"
        role="progressbar"
        aria-label={`Grabando nota de voz, quedan ${seconds} segundos`}
        aria-valuemin={0}
        aria-valuemax={maxSeconds}
        aria-valuenow={elapsed}
      >
        <svg className="rp-recording-ring" width="140" height="140" viewBox="0 0 140 140" aria-hidden="true">
          <circle
            className="rp-recording-ring-track"
            cx="70"
            cy="70"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="10"
          />
          <circle
            className="rp-recording-ring-progress"
            cx="70"
            cy="70"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="10"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <div className="rp-recording-countdown">
          <strong>{seconds} s</strong>
        </div>
      </div>

      <div className="rp-recording-actions">
        <button
          type="button"
          className="rp-btn rp-btn-secondary"
          disabled={disabled}
          onClick={handleListen}
          aria-label="Detener grabación y escuchar nota de voz"
        >
          <PlayIcon size={32} />
          <span>Escuchar</span>
        </button>

        <button
          type="button"
          className="rp-btn rp-btn-danger-outline"
          disabled={disabled}
          onClick={onDiscard}
          aria-label="Quitar grabación de voz"
        >
          <TrashIcon size={32} />
          <span>Quitar</span>
        </button>
      </div>
    </div>
  );
}
