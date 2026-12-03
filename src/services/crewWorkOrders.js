import { calculateDistanceMeters } from './duplicateDetection.js';
import { hasValidCoordinates } from './municipalConsole.js';
import { isSecondaryReport } from './municipalDecisions.js';
import { priorityInfo } from './reportPriority.js';
import { ASSIGNED_STATUS } from './crewReassignment.js';

const ATTENTION_STATUS = 'En atención';
const eligibleStatuses = new Set([
  ASSIGNED_STATUS.toLocaleLowerCase(),
  ATTENTION_STATUS.toLocaleLowerCase(),
]);

function normalizeText(value) {
  return typeof value === 'string' ? value.trim().toLocaleLowerCase() : '';
}

function dateValue(value) {
  const parsed = Date.parse(value || '');
  return Number.isFinite(parsed) ? parsed : Number.POSITIVE_INFINITY;
}

export function selectCrewWorkOrders(reports, session) {
  if (!Array.isArray(reports) || !session || typeof session !== 'object') return [];
  const isMunicipalViewer = session.role === 'gestor' || session.role === 'administrador';
  if (!isMunicipalViewer && session.role !== 'cuadrilla') return [];
  const crew = normalizeText(session.crew);
  const department = normalizeText(session.department);
  if (session.role === 'cuadrilla' && !crew) return [];

  return reports.filter((report) => {
    if (!report || isSecondaryReport(report) || !report.assignment) return false;
    if (!eligibleStatuses.has(normalizeText(report.status))) return false;
    if (isMunicipalViewer) return true;
    const assignedCrew = normalizeText(report.assignment.crew || report.assignment.crewName);
    const assignedDepartment = normalizeText(report.assignment.department);
    return assignedCrew === crew && (!department || assignedDepartment === department);
  });
}

export function sortCrewWorkOrders(orders, origin = null) {
  if (!Array.isArray(orders)) return [];
  const useDistance = hasValidCoordinates(origin);
  const prepared = orders.filter(Boolean).map((report) => {
    const priority = priorityInfo(report);
    return {
      report,
      priority,
      distanceMeters: useDistance
        ? calculateDistanceMeters(origin, report.position)
        : null,
      deadline: dateValue(report.assignment?.deadline),
      createdAt: dateValue(report.createdAt),
    };
  });

  prepared.sort((a, b) => {
    if (a.priority.level !== b.priority.level) return b.priority.level - a.priority.level;
    if (a.priority.supporters !== b.priority.supporters) {
      return b.priority.supporters - a.priority.supporters;
    }
    if (useDistance && a.distanceMeters !== b.distanceMeters) {
      return a.distanceMeters - b.distanceMeters;
    }
    return a.deadline - b.deadline || a.createdAt - b.createdAt;
  });

  return prepared.map(({ report, distanceMeters }) => ({
    ...report,
    distanceMeters,
  }));
}

export function validateStartAttention(report, input = {}) {
  if (!report || typeof report.ticket !== 'string' || !report.ticket.trim()) {
    throw new Error('El reporte no existe para ese ticket.');
  }
  if (isSecondaryReport(report)) {
    throw new Error('El inicio de atención se registra desde el expediente maestro.');
  }
  if (normalizeText(report.status) !== ASSIGNED_STATUS.toLocaleLowerCase()) {
    throw new Error('Solo se puede iniciar la atención de una orden asignada.');
  }
  if (!report.assignment || typeof report.assignment !== 'object') {
    throw new Error('La orden no tiene una asignación de cuadrilla válida.');
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Los datos de inicio de atención no son válidos.');
  }
  const worker = typeof input.worker === 'string' ? input.worker.trim() : '';
  if (!worker || worker.length > 120) {
    throw new Error('Indica el encargado de cuadrilla (máximo 120 caracteres).');
  }
  const at = input.at ?? new Date().toISOString();
  if (typeof at !== 'string' || !Number.isFinite(Date.parse(at))) {
    throw new Error('La fecha de inicio de atención no es válida.');
  }

  const nextStatus = ATTENTION_STATUS;
  return {
    ...report,
    status: nextStatus,
    updatedAt: at,
    receptionEvent: 'Atención de la orden iniciada',
    history: [
      ...(Array.isArray(report.history) ? report.history : []),
      {
        at,
        type: 'crew-start-attention',
        worker,
        role: 'Cuadrilla',
        previousStatus: report.status,
        newStatus: nextStatus,
        action: `Atención iniciada por ${worker}.`,
      },
    ],
  };
}
