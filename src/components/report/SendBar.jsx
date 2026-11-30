import { PinIcon, SendIcon } from '../icons.jsx';

export default function SendBar({
  visible = false,
  busy = false,
  recording = false,
  disabled = false,
  onSend,
}) {
  if (!visible) return null;

  return (
    <div className="rp-send-bar">
      <button
        type="button"
        className="rp-send-btn"
        disabled={busy || disabled}
        onClick={onSend}
        aria-label={
          busy
            ? 'Enviando reporte y obteniendo ubicación'
            : recording
              ? 'Detener grabación y enviar reporte'
              : 'Enviar reporte'
        }
      >
        {busy ? (
          <>
            <progress className="rp-spinner" aria-label="Enviando" />
            <PinIcon size={28} />
            <span aria-live="polite">Enviando ubicación…</span>
          </>
        ) : (
          <>
            <SendIcon size={32} />
            <span>Enviar</span>
          </>
        )}
      </button>
    </div>
  );
}
