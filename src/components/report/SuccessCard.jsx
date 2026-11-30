import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { triggerUxFeedback } from '../../services/uxFeedback.js';
import { CheckCircleIcon, CheckIcon, CopyIcon, EyeIcon, PlusIcon } from '../icons.jsx';

function legacyCopyText(text) {
  if (typeof document === 'undefined') return false;
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus?.({ preventScroll: true });
  }
}

export default function SuccessCard({ ticket, onViewReport }) {
  const [copyState, setCopyState] = useState('idle');
  const [liveMessage, setLiveMessage] = useState('');
  const lastMessageRef = useRef('');
  const timerRef = useRef(null);

  useEffect(() => () => {
    clearTimeout(timerRef.current);
  }, []);

  async function handleCopy() {
    if (!ticket) return;
    clearTimeout(timerRef.current);
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(ticket);
        copied = true;
      } else {
        copied = legacyCopyText(ticket);
      }
    } catch {
      copied = legacyCopyText(ticket);
    }

    if (copied) triggerUxFeedback('action');
    setCopyState(copied ? 'copied' : 'fallback');
    let nextAnnouncement = copied ? 'Código copiado' : 'Selecciona y copia el código';
    if (nextAnnouncement === lastMessageRef.current) nextAnnouncement += '\u00A0';
    lastMessageRef.current = nextAnnouncement;
    setLiveMessage(nextAnnouncement);

    timerRef.current = setTimeout(() => {
      setCopyState('idle');
      setLiveMessage('');
    }, 3000);
  }

  return (
    <section className="rp-success-card" role="status" aria-live="polite">
      <div className="rp-success-check" aria-hidden="true">
        <CheckCircleIcon size={64} />
      </div>
      <h2 className="rp-success-title">¡Enviado!</h2>
      <p className="rp-success-subtitle">Guarda tu código de seguimiento</p>

      <div className="rp-ticket-card">
        <div className="rp-ticket-text">
          <span className="rp-ticket-caption">Código</span>
          <strong className="rp-ticket-code">{ticket}</strong>
        </div>
        <button
          type="button"
          className="rp-copy-btn"
          data-copied={copyState === 'copied' ? '' : undefined}
          onClick={() => { void handleCopy(); }}
          aria-label={`Copiar código de seguimiento ${ticket}`}
          title="Copiar código"
        >
          {copyState === 'copied' ? <CheckIcon size={28} /> : <CopyIcon size={28} />}
        </button>
      </div>

      <p
        className={`rp-copy-feedback ${liveMessage ? 'rp-copy-feedback-visible' : ''}`}
        role="status"
        aria-live="polite"
      >
        {liveMessage}
      </p>

      <div className="rp-success-actions">
        <button
          type="button"
          className="rp-btn rp-btn-secondary"
          onClick={onViewReport}
          aria-label="Ver mi reporte"
        >
          <EyeIcon size={32} />
          <span>Ver mi reporte</span>
        </button>

        <Link
          className="rp-btn rp-btn-primary"
          to="/"
          aria-label="Crear nuevo reporte"
        >
          <PlusIcon size={32} />
          <span>Nuevo reporte</span>
        </Link>
      </div>
    </section>
  );
}
