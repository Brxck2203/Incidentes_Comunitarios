import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Evidence from '../components/Evidence.jsx';
import LocationMap from '../components/LocationMap.jsx';
import { evaluateActionAccess, getActiveAccessSession, subscribeToAccessSession } from '../services/accessControl.js';
import { hasValidCoordinates } from '../services/municipalConsole.js';
import { getReports, startAttention } from '../services/reportRepository.js';
import { subscribeToReportChanges } from '../services/reportNotifications.js';
import { selectCrewWorkOrders, sortCrewWorkOrders } from '../services/crewWorkOrders.js';
import './CrewInboxPage.css';

function formatDeadline(value) {
  if (!value) return 'Sin fecha límite';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? 'Fecha límite no disponible' : date.toLocaleDateString('es-CR');
}

function formatDistance(meters) {
  if (!Number.isFinite(meters)) return 'Distancia no disponible';
  if (meters < 1000) return `Aproximadamente ${Math.round(meters / 10) * 10} m`;
  return `Aproximadamente ${(meters / 1000).toFixed(1)} km`;
}

function getDirectionsUrl(position) {
  return `https://www.openstreetmap.org/directions?to=${encodeURIComponent(`${position.lat},${position.lng}`)}`;
}

export default function CrewInboxPage() {
  const [sessionState, setSessionState] = useState(() => getActiveAccessSession());
  const session = sessionState.session;
  const canStartAttention = evaluateActionAccess('crew-start-attention', session);
  const [reports, setReports] = useState([]);
  const [origin, setOrigin] = useState(null);
  const [locationNotice, setLocationNotice] = useState('');
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [savingTicket, setSavingTicket] = useState('');
  const refreshSequence = useRef(0);

  const orders = useMemo(
    () => sortCrewWorkOrders(selectCrewWorkOrders(reports, session), origin),
    [reports, session, origin],
  );

  useEffect(() => subscribeToAccessSession(() => {
    setSessionState(getActiveAccessSession());
  }), []);

  useEffect(() => {
    let active = true;
    async function refresh() {
      const requestSequence = ++refreshSequence.current;
      try {
        const result = await getReports();
        if (active && requestSequence === refreshSequence.current) {
          setReports(result);
          setError('');
        }
      } catch (failure) {
        if (active && requestSequence === refreshSequence.current) {
          setError(failure instanceof Error ? failure.message : String(failure));
        }
      } finally {
        if (active && requestSequence === refreshSequence.current) setLoading(false);
      }
    }

    void refresh();
    window.addEventListener('focus', refresh);
    const unsubscribe = subscribeToReportChanges(refresh);
    return () => {
      active = false;
      refreshSequence.current += 1;
      window.removeEventListener('focus', refresh);
      unsubscribe();
    };
  }, []);

  function requestLocation() {
    setLocationNotice('');
    if (!navigator.geolocation) {
      setOrigin(null);
      setLocationNotice('Este navegador no admite geolocalización. Las órdenes se ordenan por fecha límite.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const nextPosition = { lat: coords.latitude, lng: coords.longitude };
        if (!hasValidCoordinates(nextPosition)) {
          setOrigin(null);
          setLocationNotice('No se pudo validar tu ubicación. Las órdenes se ordenan por fecha límite.');
        } else {
          setOrigin(nextPosition);
          setLocationNotice('Órdenes ordenadas por prioridad y cercanía aproximada.');
        }
        setLocating(false);
      },
      () => {
        setOrigin(null);
        setLocationNotice('No se obtuvo tu ubicación. Las órdenes se ordenan por fecha límite y antigüedad.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }

  async function handleStartAttention(order) {
    if (savingTicket || !canStartAttention || order.status !== 'Asignado') return;
    if (!window.confirm(`¿Iniciar la atención de la orden ${order.ticket}?`)) return;
    setSavingTicket(order.ticket);
    setError('');
    setMessage('');
    try {
      const updated = await startAttention(order.ticket, {
        worker: session.fullName || session.roleLabel || 'Encargado de Cuadrilla',
      });
      setReports((current) => current.map((report) => report.ticket === updated.ticket ? updated : report));
      setMessage(`Se inició la atención de la orden ${updated.ticket}.`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setSavingTicket('');
    }
  }

  return <section className="crew-inbox">
    <h1>Bandeja de cuadrilla</h1>
    <p>
      {session?.crew
        ? `Órdenes asignadas a ${session.crew}${session.department ? ` · ${session.department}` : ''}.`
        : 'Órdenes de trabajo asignadas y en atención.'}
    </p>
    <div className="crew-inbox-location-actions">
      <button type="button" className="secondary" onClick={requestLocation} disabled={locating}>
        {locating ? 'Obteniendo ubicación…' : 'Ordenar por cercanía'}
      </button>
      {origin && <button type="button" className="secondary" onClick={() => {
        setOrigin(null);
        setLocationNotice('Se quitó la ubicación. Las órdenes se ordenan por fecha límite y antigüedad.');
      }}>
        Quitar mi ubicación
      </button>}
    </div>
    {locationNotice && <p role="status">{locationNotice}</p>}
    {loading && <p role="status">Cargando órdenes…</p>}
    {error && <p className="error-message" role="alert">{error}</p>}
    {message && <p className="success-message" role="status">{message}</p>}
    {!loading && !error && !orders.length && <p role="status">No hay órdenes asignadas pendientes o en atención para este perfil.</p>}
    <div className="crew-work-order-list">
      {orders.map((order) => {
        const positionIsValid = hasValidCoordinates(order.position);
        return <article className="crew-work-order" key={order.ticket}>
          <header>
            <h2>{order.ticket}</h2>
            <span className={`crew-work-order-status status-${order.status === 'Asignado' ? 'assigned' : 'attention'}`}>
              {order.status}
            </span>
          </header>
          <dl>
            <div><dt>Categoría</dt><dd>{order.category || 'Sin clasificar'}</dd></div>
            <div><dt>Severidad</dt><dd>{order.severity || 'Sin evaluar'}</dd></div>
            <div><dt>Fecha límite</dt><dd>{formatDeadline(order.assignment?.deadline)}</dd></div>
            <div><dt>Dependencia y cuadrilla</dt><dd>{order.assignment?.department || 'Sin dependencia'} · {order.assignment?.crew || order.assignment?.crewName || 'Sin cuadrilla'}</dd></div>
            {positionIsValid && <div>
              <dt>Ubicación exacta</dt>
              <dd>{order.position.lat.toFixed(5)}, {order.position.lng.toFixed(5)}</dd>
            </div>}
            {origin && <div><dt>Distancia aproximada</dt><dd>{formatDistance(order.distanceMeters)}</dd></div>}
          </dl>
          {positionIsValid ? <>
            <LocationMap position={order.position} />
            <a href={getDirectionsUrl(order.position)} target="_blank" rel="noopener noreferrer">
              Cómo llegar con OpenStreetMap
            </a>
          </> : <p role="status">Esta orden no tiene coordenadas válidas para mostrar en el mapa.</p>}
          <section aria-label={`Evidencia original del ticket ${order.ticket}`}>
            <h3>Evidencia original del ciudadano</h3>
            <Evidence audio={order.audio} photos={order.photos || []} />
          </section>
          <div className="crew-work-order-actions">
            {order.status === 'Asignado' && canStartAttention && <button type="button"
              disabled={Boolean(savingTicket)}
              onClick={() => { void handleStartAttention(order); }}>
              {savingTicket === order.ticket ? 'Iniciando atención…' : 'Iniciar atención'}
            </button>}
            <Link className="button-link" to={`/recepcion/${encodeURIComponent(order.ticket)}`}>
              Abrir orden y cerrar
            </Link>
          </div>
        </article>;
      })}
    </div>
  </section>;
}
