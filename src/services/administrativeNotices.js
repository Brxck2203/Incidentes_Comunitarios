import { municipalDecisionStatuses } from './municipalDecisions.js';
import { ASSIGNED_STATUS } from './crewReassignment.js';

function isAuthorizedViewer(report, viewerId) {
  return Boolean(
    report
    && typeof viewerId === 'string'
    && viewerId
    && (
      report.reporterId === viewerId
      || (Array.isArray(report.confirmations)
        && report.confirmations.some((confirmation) => confirmation?.reporterId === viewerId))
    ),
  );
}

function getAssignmentEvents(report, tracking, useMasterHistory) {
  const history = useMasterHistory
    ? tracking?.masterProgressHistory
    : report.history;
  const events = new Map();
  const addEvent = (type, at) => {
    if (typeof at !== 'string' || !at) return;
    events.set(`${type}:${at}`, { type, at });
  };

  if (!useMasterHistory) {
    addEvent('assigned', report.assignment?.at || report.assignment?.assignedAt);
    addEvent('reassigned', report.assignment?.reassignedAt);
  }

  for (const entry of Array.isArray(history) ? history : []) {
    const action = typeof entry?.action === 'string' ? entry.action.toLocaleLowerCase() : '';
    const isReassignment = entry?.type === 'crew-reassignment' || action.includes('reasignad');
    const isAssignment = action.includes('asignad') || entry?.newStatus === ASSIGNED_STATUS;
    if (isReassignment) addEvent('reassigned', entry.at);
    else if (isAssignment) addEvent('assigned', entry.at);
  }

  return [...events.values()];
}

function createNotice({ id, at, ticket, title, message, targetTicket = ticket }) {
  return {
    id,
    at,
    ticket,
    title,
    message,
    url: `/reportes/${encodeURIComponent(targetTicket)}`,
  };
}

/**
 * Derives in-platform notices from stored decisions and assignment history.
 * Email is not available in this browser-only prototype.
 */
export function administrativeNotices(report, viewerId, tracking = null) {
  if (!report?.ticket || !isAuthorizedViewer(report, viewerId)) return [];

  const notices = [];
  const decision = tracking?.isConsolidatedSecondary
    ? tracking.masterUnavailable ? null : tracking.effectiveDecision
    : report.municipalDecision;
  const secondary = Boolean(tracking?.isConsolidatedSecondary);
  const targetTicket = secondary ? tracking.masterTicket : report.ticket;

  if (decision?.action === 'admit' && decision.at && targetTicket) {
    notices.push(createNotice({
      id: `admit:${targetTicket}:${decision.at}`,
      at: decision.at,
      ticket: targetTicket,
      title: 'Reporte admitido a trámite',
      message: `El ticket ${targetTicket} fue admitido a trámite. Estado: ${municipalDecisionStatuses.admitted}.`,
    }));
  }

  if (!secondary || !tracking?.masterUnavailable) {
    for (const event of getAssignmentEvents(report, tracking, secondary)) {
      if (!targetTicket) continue;
      const reassigned = event.type === 'reassigned';
      notices.push(createNotice({
        id: `${reassigned ? 'reassign' : 'assign'}:${targetTicket}:${event.at}`,
        at: event.at,
        ticket: targetTicket,
        title: reassigned ? 'Cuadrilla reasignada' : 'Cuadrilla asignada',
        message: reassigned
          ? `La cuadrilla del ticket ${targetTicket} fue reasignada. Estado: ${ASSIGNED_STATUS}.`
          : `El ticket ${targetTicket} fue asignado a una cuadrilla. Estado: ${ASSIGNED_STATUS}.`,
      }));
    }
  }

  if (report.municipalDecision?.action === 'dismiss') {
    const decisionRecord = report.municipalDecision;
    notices.push(createNotice({
      id: `dismiss:${report.ticket}:${decisionRecord.at}`,
      at: decisionRecord.at,
      ticket: report.ticket,
      title: 'Reporte desestimado',
      message: `Causal: ${decisionRecord.cause}. ${decisionRecord.justification}`,
    }));
  }

  const masterTicket = report.masterTicket || report.consolidation?.masterTicket;
  if (masterTicket && report.consolidation?.role === 'secondary') {
    notices.push(createNotice({
      id: `merge:${report.ticket}:${masterTicket}`,
      at: report.consolidation.consolidatedAt || report.updatedAt,
      ticket: report.ticket,
      title: 'Reporte unido a expediente maestro',
      message: `Tu ticket ${report.ticket} ahora se atiende mediante ${masterTicket}.`,
      targetTicket: masterTicket,
    }));
  }

  return notices.sort((a, b) => String(b.at ?? '').localeCompare(String(a.at ?? '')));
}
