import { CameraIcon, MicIcon } from '../icons.jsx';

export default function CaptureActions({
  onVoiceClick,
  onPhotoClick,
  cameraInputRef,
  onCameraChange,
  disabled = false,
  photoDisabled = false,
  starting = false,
}) {
  return (
    <div className="rp-capture-grid" role="group" aria-label="Agregar evidencia">
      <button
        type="button"
        className="rp-capture-btn"
        disabled={disabled || starting}
        onClick={onVoiceClick}
        aria-label={starting ? 'Activando micrófono' : 'Grabar nota de voz'}
      >
        <span className="rp-capture-icon">
          <MicIcon size={40} />
        </span>
        <span className="rp-capture-label">{starting ? 'Activando…' : 'Voz'}</span>
      </button>

      <button
        type="button"
        className="rp-capture-btn"
        disabled={disabled || starting || photoDisabled}
        onClick={onPhotoClick}
        aria-label="Tomar o adjuntar foto"
      >
        <span className="rp-capture-icon">
          <CameraIcon size={40} />
        </span>
        <span className="rp-capture-label">Foto</span>
      </button>

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        capture="environment"
        className="rp-visually-hidden-input"
        disabled={disabled || starting || photoDisabled}
        onChange={onCameraChange}
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  );
}
