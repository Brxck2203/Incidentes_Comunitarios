import { useState } from 'react';
import { markClosureDisputeReviewed } from '../services/closureDispute.js';
import './ClosureDispute.css';

function formatDateTime(value) {
  if (!value) return 'No disponible';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'No disponible' : date.toLocaleString('es-CR');
}

export default function ClosureDisputeReviewPanel({ ticket, dispute, reviewer, reviewerRole, onReviewed }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  if (!dispute) return null;

  async function handleMarkReviewed() {
    if (busy || dispute.status !== 'open') return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const updated = await markClosureDisputeReviewed(ticket, { reviewer, role: reviewerRole });
      onReviewed?.(updated);
      setMessage('La inconformidad quedó marcada como revisada.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setBusy(false);
    }
  }

  return <section className="closure-dispute-review" aria-labelledby={`closure-dispute-title-${ticket}`}>
    <h2 id={`closure-dispute-title-${ticket}`}>Inconformidad por persistencia del incidente</h2>
    <p><strong>Estado:</strong> {dispute.status === 'open' ? 'Abierta' : 'Revisada'}</p>
    <p><strong>Reportada:</strong> {formatDateTime(dispute.at)}</p>
    <p className="preserve-lines"><strong>Observación:</strong> {dispute.observation}</p>
    {dispute.status === 'reviewed' && dispute.reviewedAt
      && <p><strong>Revisada el:</strong> {formatDateTime(dispute.reviewedAt)}</p>}
    {error && <p className="error-message" role="alert">{error}</p>}
    {message && <p className="success-message" role="status">{message}</p>}
    {dispute.status === 'open' && <button type="button" disabled={busy} onClick={() => { void handleMarkReviewed(); }}>
      {busy ? 'Marcando como revisada…' : 'Marcar como revisada'}
    </button>}
  </section>;
}
