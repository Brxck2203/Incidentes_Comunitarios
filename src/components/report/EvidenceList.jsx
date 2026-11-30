import { useEffect, useRef } from 'react';
import { TrashIcon } from '../icons.jsx';

function DraftAudioItem({ blob, onRemove, disabled }) {
  const audioRef = useRef(null);

  useEffect(() => {
    const element = audioRef.current;
    if (!element || !blob) return undefined;
    const objectUrl = URL.createObjectURL(blob);
    element.src = objectUrl;
    return () => {
      element.removeAttribute('src');
      URL.revokeObjectURL(objectUrl);
    };
  }, [blob]);

  return (
    <div className="rp-evidence-audio">
      <audio
        ref={audioRef}
        controls
        className="rp-audio-control"
        aria-label="Escuchar nota de voz grabada"
      />
      {onRemove && (
        <button
          type="button"
          className="rp-btn rp-btn-danger-outline rp-remove-btn"
          disabled={disabled}
          onClick={onRemove}
          aria-label="Quitar nota de voz"
        >
          <TrashIcon size={32} />
          <span>Quitar</span>
        </button>
      )}
    </div>
  );
}

function DraftPhotoItem({ blob, index, total, onRemove, disabled }) {
  const imgRef = useRef(null);
  const linkRef = useRef(null);

  useEffect(() => {
    const imgElement = imgRef.current;
    const linkElement = linkRef.current;
    if (!imgElement || !blob) return undefined;
    const objectUrl = URL.createObjectURL(blob);
    imgElement.src = objectUrl;
    if (linkElement) linkElement.href = objectUrl;
    return () => {
      imgElement.removeAttribute('src');
      if (linkElement) linkElement.removeAttribute('href');
      URL.revokeObjectURL(objectUrl);
    };
  }, [blob]);

  return (
    <div className="rp-evidence-photo-card">
      <a
        ref={linkRef}
        target="_blank"
        rel="noreferrer"
        className="rp-photo-link"
        aria-label={`Ver foto ${index + 1} de ${total}`}
      >
        <img
          ref={imgRef}
          alt={`Foto ${index + 1} de ${total}`}
          className="rp-photo-thumb"
        />
      </a>
      {onRemove && (
        <button
          type="button"
          className="rp-btn rp-btn-danger-outline rp-remove-btn"
          disabled={disabled}
          onClick={onRemove}
          aria-label={`Quitar foto ${index + 1}`}
        >
          <TrashIcon size={32} />
          <span>Quitar</span>
        </button>
      )}
    </div>
  );
}

export default function EvidenceList({
  audio,
  photos = [],
  onRemoveAudio,
  onRemovePhoto,
  disabled = false,
}) {
  const hasAudio = Boolean(audio?.size);
  const hasPhotos = photos.length > 0;
  if (!hasAudio && !hasPhotos) return null;

  return (
    <div className="rp-evidence-list" role="region" aria-label="Evidencias listas para enviar">
      {hasAudio && (
        <DraftAudioItem
          blob={audio}
          onRemove={onRemoveAudio}
          disabled={disabled}
        />
      )}
      {hasPhotos && (
        <div className="rp-photo-grid">
          {photos.map((photo, index) => (
            <DraftPhotoItem
              key={`${photo.size}-${photo.type}-${index}`}
              blob={photo}
              index={index}
              total={photos.length}
              onRemove={onRemovePhoto ? () => onRemovePhoto(index) : undefined}
              disabled={disabled}
            />
          ))}
        </div>
      )}
    </div>
  );
}
