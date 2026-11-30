function BaseSvg({ size = 32, className = '', children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function MicIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="22" />
      <line x1="8" y1="22" x2="16" y2="22" />
    </BaseSvg>
  );
}

export function CameraIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </BaseSvg>
  );
}

export function SendIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22l-4-9-9-4 20-7z" />
    </BaseSvg>
  );
}

export function PlayIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="currentColor" />
    </BaseSvg>
  );
}

export function TrashIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </BaseSvg>
  );
}

export function PinIcon({ size = 24, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </BaseSvg>
  );
}

export function AlertIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </BaseSvg>
  );
}

export function RetryIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <polyline points="1 4 1 10 7 10" />
      <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
    </BaseSvg>
  );
}

export function EyeIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
      <circle cx="12" cy="12" r="3" />
    </BaseSvg>
  );
}

export function CloseIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </BaseSvg>
  );
}

export function CheckCircleIcon({ size = 56, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="8 12.5 11 15.5 16.5 9.5" />
    </BaseSvg>
  );
}

export function CopyIcon({ size = 28, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </BaseSvg>
  );
}

export function CheckIcon({ size = 28, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <polyline points="20 6 9 17 4 12" />
    </BaseSvg>
  );
}

export function PlusIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </BaseSvg>
  );
}

export function PotholeIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <path d="M3 16h4l2 3 3-2 3 2 2-3h4" />
      <path d="M6 7l-3 9" />
      <path d="M18 7l3 9" />
      <line x1="12" y1="6" x2="12" y2="11" />
    </BaseSvg>
  );
}

export function TrashBagIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <path d="M9 4h6l-1 3h-4L9 4z" />
      <path d="M7 7h10l3 9a4 4 0 0 1-3.8 5H7.8A4 4 0 0 1 4 16l3-9z" />
    </BaseSvg>
  );
}

export function TreeIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <polygon points="12 3 5 12 9 12 6 17 18 17 15 12 19 12 12 3" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </BaseSvg>
  );
}

export function SidewalkIcon({ size = 32, className = '' }) {
  return (
    <BaseSvg size={size} className={className}>
      <polygon points="5 5 19 5 22 19 2 19 5 5" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="12" y1="5" x2="12" y2="19" />
    </BaseSvg>
  );
}
