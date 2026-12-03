import { useState } from 'react';
import { Link } from 'react-router-dom';
import { requestPasswordReset } from '../services/citizenPasswordRecovery.js';
import '../components/PasswordRecoveryPages.css';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submitRequest(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await requestPasswordReset(email);
      setMessage(result.message);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'No se pudo procesar la solicitud de restablecimiento.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="password-recovery-page">
      <h1>Recuperar contraseña</h1>
      <p className="lead">
        Ingresa el correo asociado con tu cuenta ciudadana. La respuesta no confirma si existe una cuenta con ese correo.
      </p>
      {error && <p className="error-message" role="alert">{error}</p>}
      {message && <p className="success-message" role="status">{message}</p>}

      <form className="password-recovery-card" onSubmit={submitRequest}>
        <label htmlFor="recovery-email">
          Correo electrónico
          <input
            id="recovery-email"
            type="email"
            required
            maxLength={160}
            autoComplete="email"
            value={email}
            disabled={busy}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <button type="submit" disabled={busy}>
          {busy ? 'Procesando…' : 'Solicitar enlace temporal'}
        </button>
      </form>

      <div className="password-recovery-links">
        <Link to="/cuenta/correo-simulado">Abrir buzón simulado</Link>
        <Link to="/cuenta">Regresar a Mi cuenta</Link>
      </div>
    </section>
  );
}
