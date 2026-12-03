import { useState } from 'react';
import { Link } from 'react-router-dom';
import { readSimulatedMailbox } from '../services/citizenPasswordRecovery.js';
import '../components/PasswordRecoveryPages.css';

function readMailboxState() {
  try {
    return { messages: readSimulatedMailbox(), error: '' };
  } catch (failure) {
    return {
      messages: [],
      error: failure instanceof Error
        ? failure.message
        : 'No se pudo consultar el buzón simulado.',
    };
  }
}

function formatDateTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'No disponible' : date.toLocaleString('es-CR');
}

export default function SimulatedMailboxPage() {
  const [mailbox, setMailbox] = useState(readMailboxState);

  return (
    <section className="password-recovery-page">
      <h1>Buzón simulado de correo</h1>
      <p className="password-recovery-warning" role="note">
        Este buzón es una simulación local del prototipo. No se envía ningún correo real; los enlaces se guardan en este navegador y no son seguros.
      </p>
      <div className="password-recovery-actions">
        <button type="button" className="secondary" onClick={() => setMailbox(readMailboxState())}>
          Actualizar buzón
        </button>
        <Link to="/cuenta/recuperar">Solicitar otro enlace</Link>
        <Link to="/cuenta">Regresar a Mi cuenta</Link>
      </div>

      {mailbox.error && <p className="error-message" role="alert">{mailbox.error}</p>}
      {!mailbox.error && mailbox.messages.length === 0 && (
        <p role="status">No hay mensajes en el buzón simulado de este navegador.</p>
      )}
      {mailbox.messages.length > 0 && (
        <ul className="simulated-mailbox-list">
          {mailbox.messages.map((message) => (
            <li className="simulated-mailbox-message" key={message.id}>
              <p><strong>Para:</strong> {message.recipient}</p>
              <p><strong>Asunto:</strong> {message.subject}</p>
              <p><strong>Recibido:</strong> {formatDateTime(message.createdAt)}</p>
              <Link to={message.link}>Abrir enlace temporal de restablecimiento</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
