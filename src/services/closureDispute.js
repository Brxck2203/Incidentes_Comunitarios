import {
  ARCHIVED_CLOSURE_STATUS,
  ATTENDED_STATUS,
  extractClosureCertificate,
  isAuthorizedCitizen,
} from './closureConfirmation.js';
import { isSecondaryReport } from './municipalDecisions.js';
import { addAudit } from './reportAudit.js';
import { notifyReportChange } from './reportNotifications.js';

const MIN_OBSERVATION_LENGTH = 10;
const MAX_OBSERVATION_LENGTH = 500;

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('El navegador no permite guardar reportes.'));
      return;
    }
    const request = indexedDB.open('reporte-ciudadano', 2);
    request.onupgradeneeded = () => {
      const database = request.result;
      const store = database.objectStoreNames.contains('reports')
        ? request.transaction.objectStore('reports')
        : database.createObjectStore('reports', { keyPath: 'ticket' });
      if (!store.indexNames.contains('category')) {
        store.createIndex('category', 'category', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('No se pudo abrir el almacenamiento.'));
    request.onblocked = () => reject(new Error('Cierra otras pestañas de la aplicación e inténtalo de nuevo.'));
  });
}

function resolveNow(value) {
  const at = value ?? new Date().toISOString();
  if (typeof at !== 'string' || !Number.isFinite(Date.parse(at))) {
    throw new Error('La fecha de la inconformidad no es válida.');
  }
  return at;
}

function hasClosureRecord(report) {
  return [report?.technicalClosure, report?.closure, report?.closureCertificate]
    .some((closure) => closure && typeof closure === 'object');
}

export function isDisputeOpen(report) {
  return report?.closureDispute?.status === 'open';
}

function applyClosureDisputeForAuthorizedCitizen(report, input = {}, authorizationReport = report) {
  if (!report || typeof report.ticket !== 'string' || !report.ticket.trim()) {
    throw new Error('El reporte no existe para ese ticket.');
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Los datos de la inconformidad no son válidos.');
  }
  if (isSecondaryReport(report)) {
    throw new Error('La inconformidad se registra sobre el expediente maestro.');
  }
  const status = typeof report.status === 'string' ? report.status.trim().toLocaleLowerCase() : '';
  if (status !== ATTENDED_STATUS.toLocaleLowerCase()
      || !hasClosureRecord(report)) {
    throw new Error('Solo se puede reportar inconformidad sobre un expediente atendido con cierre técnico.');
  }
  if (!isAuthorizedCitizen(authorizationReport, input.reporterId)) {
    throw new Error('Solo la persona reportante o quienes confirmaron el incidente pueden reportar inconformidad.');
  }
  if (report.closureArchived
      || report.solutionConfirmedAt
      || status === ARCHIVED_CLOSURE_STATUS.toLocaleLowerCase()) {
    throw new Error('No se puede reportar inconformidad sobre un expediente archivado.');
  }
  if (isDisputeOpen(report)) {
    throw new Error('Ya existe una inconformidad abierta para este expediente.');
  }

  const observation = typeof input.observation === 'string' ? input.observation.trim() : '';
  if (observation.length < MIN_OBSERVATION_LENGTH || observation.length > MAX_OBSERVATION_LENGTH) {
    throw new Error(`La observación debe tener entre ${MIN_OBSERVATION_LENGTH} y ${MAX_OBSERVATION_LENGTH} caracteres.`);
  }

  const at = resolveNow(input.now);
  const certificate = extractClosureCertificate(report, { now: at });
  if (certificate?.isConfirmedByCitizen) {
    throw new Error('No se puede reportar inconformidad sobre un expediente archivado.');
  }
  if (certificate?.windowExpired) {
    throw new Error(`El plazo de ${certificate.confirmationWindowHours} horas para reportar inconformidad ya expiró.`);
  }

  const closureDispute = {
    at,
    observation,
    reporterId: input.reporterId,
    status: 'open',
    reviewedAt: null,
    reviewedBy: null,
  };
  const nextReport = {
    ...report,
    closureDispute,
    updatedAt: at,
    receptionEvent: 'Inconformidad ciudadana por persistencia del incidente',
    history: [
      ...(Array.isArray(report.history) ? report.history : []),
      { at, type: 'closure-dispute', action: 'Inconformidad ciudadana por persistencia del incidente.' },
    ],
  };

  return addAudit(report, nextReport, {
    action: 'Inconformidad ciudadana por persistencia del incidente',
    actor: input.reporterId,
    role: 'ciudadano',
    at,
  });
}

export function applyClosureDispute(report, input = {}) {
  return applyClosureDisputeForAuthorizedCitizen(report, input);
}

export function markDisputeReviewed(report, input = {}) {
  if (!report || typeof report.ticket !== 'string' || !report.ticket.trim()) {
    throw new Error('El reporte no existe para ese ticket.');
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Los datos de revisión no son válidos.');
  }
  if (isSecondaryReport(report)) {
    throw new Error('La revisión de la inconformidad se registra sobre el expediente maestro.');
  }
  if (!isDisputeOpen(report)) {
    throw new Error('El expediente no tiene una inconformidad abierta para revisar.');
  }
  const reviewer = typeof input.reviewer === 'string' ? input.reviewer.trim() : '';
  if (!reviewer || reviewer.length > 120) {
    throw new Error('Indica una persona revisora válida, de hasta 120 caracteres.');
  }
  const role = input.role;
  if (role !== 'gestor' && role !== 'administrador') {
    throw new Error('El perfil no está autorizado para revisar inconformidades.');
  }
  const at = resolveNow(input.now);
  const closureDispute = {
    ...report.closureDispute,
    status: 'reviewed',
    reviewedAt: at,
    reviewedBy: reviewer,
  };
  const nextReport = {
    ...report,
    closureDispute,
    updatedAt: at,
    receptionEvent: 'Inconformidad revisada por la Municipalidad',
    history: [
      ...(Array.isArray(report.history) ? report.history : []),
      { at, type: 'closure-dispute-reviewed', action: 'Inconformidad ciudadana marcada como revisada.' },
    ],
  };
  return addAudit(report, nextReport, {
    action: 'Inconformidad ciudadana marcada como revisada',
    actor: reviewer,
    role,
    at,
  });
}

async function updateClosureDispute(ticket, updateReport) {
  if (typeof ticket !== 'string' || !ticket.trim() || ticket.length > 128) {
    throw new Error('El ticket del reporte no es válido.');
  }
  const database = await openDatabase();
  const updatedReport = await new Promise((resolve, reject) => {
    let tx;
    try {
      tx = database.transaction('reports', 'readwrite');
    } catch {
      database.close();
      reject(new Error('No se pudo iniciar la actualización de la inconformidad.'));
      return;
    }

    let result = null;
    let failure = null;
    let settled = false;
    tx.oncomplete = () => {
      database.close();
      settled = true;
      resolve(result);
    };
    tx.onabort = () => {
      database.close();
      if (settled) return;
      settled = true;
      reject(failure || new Error('No se pudo guardar la inconformidad.'));
    };
    tx.onerror = () => {};

    const abort = (error) => {
      failure = error instanceof Error ? error : new Error(String(error));
      try {
        tx.abort();
      } catch {
        database.close();
        if (!settled) {
          settled = true;
          reject(failure);
        }
      }
    };

    const save = (report, authorizationReport = report) => {
      try {
        const updated = updateReport(report, authorizationReport);
        const write = tx.objectStore('reports').put(updated);
        write.onsuccess = () => { result = updated; };
        write.onerror = () => abort(new Error('No se pudo guardar la inconformidad.'));
      } catch (error) {
        abort(error);
      }
    };

    try {
      const store = tx.objectStore('reports');
      const request = store.get(ticket.trim());
      request.onsuccess = () => {
        const report = request.result;
        if (!report) {
          abort(new Error('El reporte solicitado no existe.'));
          return;
        }
        try {
          if (!isSecondaryReport(report)) {
            save(report);
            return;
          }
          const masterTicket = report.masterTicket || report.consolidation?.masterTicket;
          if (typeof masterTicket !== 'string' || !masterTicket.trim()) {
            throw new Error('No se pudo determinar el expediente maestro.');
          }
          const masterRequest = store.get(masterTicket.trim());
          masterRequest.onsuccess = () => {
            if (!masterRequest.result) {
              abort(new Error('El expediente maestro no está disponible.'));
              return;
            }
            save(masterRequest.result, report);
          };
          masterRequest.onerror = () => abort(new Error('No se pudo leer el expediente maestro.'));
        } catch (error) {
          abort(error);
        }
      };
      request.onerror = () => abort(new Error('No se pudo leer el reporte solicitado.'));
    } catch (error) {
      abort(error);
    }
  });

  notifyReportChange({ type: 'updated', ticket: updatedReport.ticket });
  return updatedReport;
}

export function reportClosureDissatisfaction(ticket, input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return Promise.reject(new Error('Los datos de la inconformidad no son válidos.'));
  }
  return updateClosureDispute(ticket, (report, authorizationReport) => {
    if (!isAuthorizedCitizen(authorizationReport, input.reporterId)) {
      throw new Error('Solo la persona reportante o quienes confirmaron este incidente pueden reportar inconformidad.');
    }
    return applyClosureDisputeForAuthorizedCitizen(report, input, authorizationReport);
  });
}

export function markClosureDisputeReviewed(ticket, input = {}) {
  return updateClosureDispute(ticket, (report) => markDisputeReviewed(report, input));
}
