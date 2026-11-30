import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAudioRecorder from '../hooks/useAudioRecorder.js';
import { createReport, findPotentialDuplicates, getCurrentReporterId, validatePhotos } from '../services/reportRepository.js';
import DuplicateWarning from '../components/DuplicateWarning.jsx';
import { getCurrentPosition } from '../services/geolocation.js';
import {
  DEFAULT_MAX_PHOTOS_PER_REPORT,
  isCombinedEvidenceEnabled,
  uiCopy,
} from '../constants/uiCopy.js';
import { triggerUxFeedback } from '../services/uxFeedback.js';
import { PinIcon } from '../components/icons.jsx';
import CaptureActions from '../components/report/CaptureActions.jsx';
import CategoryPicker from '../components/report/CategoryPicker.jsx';
import RecordingPanel from '../components/report/RecordingPanel.jsx';
import EvidenceList from '../components/report/EvidenceList.jsx';
import ErrorBanner from '../components/report/ErrorBanner.jsx';
import SendBar from '../components/report/SendBar.jsx';

function getTimestamp() {
  return new Date().toISOString();
}

const EMPTY_DRAFT = { mode: null, audio: null, photos: [], capturedAt: null };

function hasEvidence(draft) {
  return Boolean(draft.audio?.size || draft.photos.length);
}

export default function HomePage() {
  const combinedEnabled = isCombinedEvidenceEnabled();
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [category, setCategory] = useState('');
  const [pendingReport, setPendingReport] = useState(null);
  const [error, setError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const draftRef = useRef(EMPTY_DRAFT);
  const publishing = useRef(false);
  const active = useRef(true);
  const cameraInputRef = useRef(null);
  const [reporterId] = useState(() => { try { return getCurrentReporterId(); } catch { return null; } });
  const navigate = useNavigate();

  function updateDraft(nextDraft) {
    draftRef.current = nextDraft;
    setDraft(nextDraft);
  }

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  async function persistReport(payload) {
    const report = await createReport(payload);
    triggerUxFeedback('success');
    if (active.current) navigate(`/reportes/${report.ticket}`, { state: { created: true } });
  }

  async function continuePending() {
    if (publishing.current || !pendingReport) return;
    publishing.current = true; setBusy(true); setError(''); setStatusNotice('');
    try { await persistReport(pendingReport); if (active.current) setPendingReport(null); }
    catch (failure) { if (active.current) setError(failure.message); }
    finally { publishing.current = false; if (active.current) setBusy(false); }
  }

  async function publishReport(options = {}) {
    if (publishing.current || !active.current || pendingReport) return;
    publishing.current = true;
    setBusy(true);
    setError('');
    setStatusNotice('');
    const currentDraft = draftRef.current;
    const snapshot = {
      ...currentDraft,
      audio: currentDraft.audio,
      photos: [...currentDraft.photos],
      capturedAt: currentDraft.capturedAt || getTimestamp(),
    };
    if (!currentDraft.capturedAt) updateDraft(snapshot);
    const hasAudioOverride = Object.prototype.hasOwnProperty.call(options, 'audioBlob');
    try {
      let audio = hasAudioOverride ? options.audioBlob : snapshot.audio;
      if (!hasAudioOverride && voice.recording) {
        audio = await voice.stop(options.stopReason || 'send');
      }
      if (!active.current) return;
      if (audio?.size) {
        snapshot.audio = audio;
        if (draftRef.current.capturedAt === snapshot.capturedAt) {
          updateDraft({ ...draftRef.current, audio });
        }
      }
      if (!audio?.size && !snapshot.photos.length) {
        setError(snapshot.mode === 'voice'
          ? uiCopy.home.emptyVoiceError
          : uiCopy.home.missingEvidenceError);
        return;
      }
      const position = await getCurrentPosition();
      if (!active.current) return;
      const payload = {
        audio,
        photos: snapshot.photos,
        position,
        capturedAt: snapshot.capturedAt,
        reporterId,
        category,
      };
      const matches = category ? await findPotentialDuplicates(position, category) : [];
      if (!active.current) return;
      if (matches.length) {
        setPendingReport({ ...payload, matches });
        return;
      }
      await persistReport(payload);
    } catch (failure) {
      if (active.current) setError(failure.message);
    } finally {
      publishing.current = false;
      if (active.current) setBusy(false);
    }
  }

  const voice = useAudioRecorder({
    onTimeout: (recordedBlob) => {
      if (!active.current) return;
      if (recordedBlob?.size) {
        updateDraft({
          ...draftRef.current,
          mode: draftRef.current.photos.length ? 'combined' : 'voice',
          audio: recordedBlob,
          capturedAt: draftRef.current.capturedAt || getTimestamp(),
        });
        setStatusNotice('Nota lista (60 s).');
      } else {
        setError(uiCopy.home.emptyVoiceError);
      }
    },
  });

  async function handleCameraCapture(event) {
    const input = event.currentTarget;
    try {
      if (!active.current || publishing.current) return;
      const files = input.files;
      if (!files?.length) return;
      if (voice.recording || voice.starting) {
        setError(uiCopy.home.stopBeforePhotoError);
        return;
      }
      if (combinedEnabled) {
        const currentPhotos = draftRef.current.photos || [];
        const remainingSlots = DEFAULT_MAX_PHOTOS_PER_REPORT - currentPhotos.length;
        if (remainingSlots <= 0) {
          setStatusNotice(`Máximo ${DEFAULT_MAX_PHOTOS_PER_REPORT} fotos.`);
          return;
        }
        const incoming = Array.from(files).slice(0, remainingSlots);
        const validNewPhotos = [];
        let firstFailure = null;
        for (const candidate of incoming) {
          try {
            const checked = validatePhotos([candidate]);
            validNewPhotos.push(...checked);
          } catch (fileError) {
            if (!firstFailure) {
              firstFailure = {
                name: candidate?.name || 'archivo',
                reason: fileError.message,
              };
            }
          }
        }
        if (validNewPhotos.length > 0) {
          const nextPhotos = [...currentPhotos, ...validNewPhotos];
          updateDraft({
            mode: draftRef.current.audio?.size ? 'combined' : 'photo',
            audio: draftRef.current.audio,
            photos: nextPhotos,
            capturedAt: draftRef.current.capturedAt || getTimestamp(),
          });
          setStatusNotice(
            nextPhotos.length >= DEFAULT_MAX_PHOTOS_PER_REPORT
              ? `Máximo ${DEFAULT_MAX_PHOTOS_PER_REPORT} fotos.`
              : '',
          );
          if (firstFailure) {
            setError(firstFailure.reason);
            return;
          }
          setError('');
          triggerUxFeedback('action');
        } else if (firstFailure) {
          setError(firstFailure.reason);
        }
        return;
      }

      const selected = validatePhotos(files);
      if (selected.length) {
        if (hasEvidence(draftRef.current)
          && !window.confirm(uiCopy.home.replacePhotoConfirm)) return;
        updateDraft({ mode: 'photo', audio: null, photos: selected, capturedAt: getTimestamp() });
        setError('');
        setStatusNotice('');
        triggerUxFeedback('action');
      }
    } catch (failure) {
      if (active.current) setError(failure.message);
    } finally {
      input.value = '';
    }
  }

  function openCamera() {
    if (!active.current || publishing.current || busy || voice.starting || voice.recording || pendingReport) return;
    if (combinedEnabled && draftRef.current.photos.length >= DEFAULT_MAX_PHOTOS_PER_REPORT) {
      setStatusNotice(`Máximo ${DEFAULT_MAX_PHOTOS_PER_REPORT} fotos.`);
      return;
    }
    cameraInputRef.current?.click();
  }

  async function handleMicClick() {
    if (publishing.current || busy || voice.starting || pendingReport) return;
    if (voice.recording) {
      await stopForReview();
      return;
    }
    if (combinedEnabled) {
      if (draftRef.current.audio?.size && !window.confirm('¿Reemplazar tu nota de voz actual?')) return;
      updateDraft({
        mode: draftRef.current.photos.length ? 'combined' : 'voice',
        audio: null,
        photos: [...draftRef.current.photos],
        capturedAt: draftRef.current.capturedAt || getTimestamp(),
      });
    } else {
      if (hasEvidence(draftRef.current)
        && !window.confirm('¿Reemplazar la evidencia actual por una nota de voz?')) return;
      updateDraft({ mode: 'voice', audio: null, photos: [], capturedAt: getTimestamp() });
    }
    setError('');
    setStatusNotice('');
    triggerUxFeedback('record');
    await voice.start();
  }

  async function stopForReview() {
    try {
      const audio = await voice.stop('review');
      if (audio?.size && !publishing.current) {
        updateDraft({
          ...draftRef.current,
          mode: draftRef.current.photos.length ? 'combined' : 'voice',
          audio,
        });
      }
    } catch (failure) {
      if (active.current) setError(failure.message);
    }
  }

  function removeDraftAudio() {
    if (busy || publishing.current) return;
    voice.discard();
    updateDraft({
      ...draftRef.current,
      mode: draftRef.current.photos.length ? 'photo' : null,
      audio: null,
    });
    setStatusNotice('');
  }

  function removeDraftPhoto(indexToRemove) {
    if (busy || publishing.current) return;
    const nextPhotos = draftRef.current.photos.filter((_, index) => index !== indexToRemove);
    updateDraft({
      ...draftRef.current,
      mode: draftRef.current.audio?.size ? 'voice' : (nextPhotos.length ? 'photo' : null),
      photos: nextPhotos,
    });
    setStatusNotice('');
  }

  const activeError = error || voice.error;
  const evidenceReady = hasEvidence(draft);
  const showSendBar = !pendingReport && (evidenceReady || voice.recording || busy);
  const maxPhotosReached = combinedEnabled && draft.photos.length >= DEFAULT_MAX_PHOTOS_PER_REPORT;

  return (
    <section
      className={`rp-report-shell ${showSendBar ? 'rp-has-sendbar' : ''}`}
      aria-labelledby="capture-title"
    >
      <div className="rp-card">
        <div className="rp-header-row">
          <h1 id="capture-title" className="rp-title">¿Qué pasa?</h1>
          <span className="rp-location-pill" aria-label="La ubicación se obtiene automáticamente al enviar">
            <PinIcon size={18} />
            <span>Ubicación automática</span>
          </span>
        </div>

        {pendingReport ? (
          <DuplicateWarning
            matches={pendingReport.matches}
            busy={busy}
            onContinue={() => { void continuePending(); }}
            onCancel={() => { setPendingReport(null); setError(''); }}
          />
        ) : (
          <>
            {voice.recording ? (
              <RecordingPanel
                seconds={voice.seconds}
                onListen={() => { void stopForReview(); }}
                onDiscard={removeDraftAudio}
                disabled={busy}
              />
            ) : (
              <CaptureActions
                onVoiceClick={() => { void handleMicClick(); }}
                onPhotoClick={openCamera}
                cameraInputRef={cameraInputRef}
                onCameraChange={(event) => { void handleCameraCapture(event); }}
                disabled={busy}
                photoDisabled={maxPhotosReached}
                starting={voice.starting}
              />
            )}

            <EvidenceList
              audio={combinedEnabled ? draft.audio : (draft.mode === 'voice' ? draft.audio : null)}
              photos={combinedEnabled ? draft.photos : (draft.mode === 'photo' ? draft.photos : [])}
              onRemoveAudio={!voice.recording && draft.audio?.size ? removeDraftAudio : undefined}
              onRemovePhoto={!voice.recording && draft.photos.length ? removeDraftPhoto : undefined}
              disabled={busy}
            />

            {statusNotice && !voice.recording && !activeError && (
              <p className="rp-status-pill" role="status" aria-live="polite">{statusNotice}</p>
            )}

            <CategoryPicker
              value={category}
              onChange={setCategory}
              disabled={busy}
            />
          </>
        )}

        <ErrorBanner
          message={activeError}
          canRetry={evidenceReady && !voice.recording}
          onRetry={() => {
            if (pendingReport) void continuePending();
            else void publishReport();
          }}
          busy={busy}
        />

        <SendBar
          visible={showSendBar}
          busy={busy}
          recording={voice.recording}
          disabled={voice.starting}
          onSend={() => { void publishReport({ stopReason: 'send' }); }}
        />
      </div>
    </section>
  );
}
