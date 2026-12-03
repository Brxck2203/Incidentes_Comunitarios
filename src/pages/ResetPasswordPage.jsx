import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  INVALID_RESET_TOKEN_ERROR,
  resetPasswordWithToken,
} from '../services/citizenPasswordRecovery.js';
import { MIN_PASSWORD_LENGTH } from '../services/citizenAuth.js';
import '../components/PasswordRecoveryPages.css';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [completed, setCompleted] = useState(false);
  const linkIsIncomplete = !email || !token;

  async function submitReset(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await resetPasswordWithToken({
        email,
        token,
        newPassword,
        confirmPassword,
      });
      setMessage(result.message);
      setCompleted(true);
      setNewPassword('');
      setConfirmPassword('');
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : INVALID_RESET_TOKEN_ERROR,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="password-recovery-page">
      <h1>Definir nueva contraseña</h1>
      <p className="lead">
        Elige una contraseña de entre {MIN_PASSWORD_LENGTH} y 128 caracteres para tu cuenta ciudadana.
      </p>
      {linkIsIncomplete && (
        <p className="error-message" role="alert">{INVALID_RESET_TOKEN_ERROR}</p>
      )}
      {error && <p className="error-message" role="alert">{error}</p>}
      {message && <p className="success-message" role="status">{message}</p>}

      {!completed && (
        <form className="password-recovery-card" onSubmit={submitReset}>
          <label htmlFor="reset-new-password">
            Nueva contraseña
            <input
              id="reset-new-password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={128}
              autoComplete="new-password"
              value={newPassword}
              disabled={busy || linkIsIncomplete}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </label>
          <label htmlFor="reset-confirm-password">
            Confirmar nueva contraseña
            <input
              id="reset-confirm-password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={128}
              autoComplete="new-password"
              value={confirmPassword}
              disabled={busy || linkIsIncomplete}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </label>
          <button type="submit" disabled={busy || linkIsIncomplete}>
            {busy ? 'Guardando…' : 'Guardar nueva contraseña'}
          </button>
        </form>
      )}

      {completed ? (
        <Link className="button-link" to="/cuenta">Iniciar sesión</Link>
      ) : (
        <Link to="/cuenta">Regresar a Mi cuenta</Link>
      )}
    </section>
  );
}
