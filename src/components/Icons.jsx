function SvgIcon({ size = 16, className, children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function BrandMark({ size = 28, className }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="6"
        fill="var(--surface, #f8fafc)"
        stroke="var(--border, #cbd5e1)"
        strokeWidth="1.5"
      />
      <rect x="5" y="6.5" width="12" height="3.5" rx="1.25" fill="#1f5a8a" />
      <rect x="9" y="12.25" width="14" height="3.5" rx="1.25" fill="#256b4f" />
      <rect x="5" y="18" width="9" height="3.5" rx="1.25" fill="#a84e0d" />
    </svg>
  );
}

export function SunIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" />
    </SvgIcon>
  );
}

export function MoonIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M13.5 9.6A5.5 5.5 0 0 1 6.4 2.5a5.5 5.5 0 1 0 7.1 7.1Z" />
    </SvgIcon>
  );
}

export function PlusIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M8 3.25v9.5M3.25 8h9.5" />
    </SvgIcon>
  );
}

export function TrashIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M2.5 4.5h11M6 4.5V3a.75.75 0 0 1 .75-.75h2.5A.75.75 0 0 1 10 3v1.5M4 4.5l.6 8.3a1 1 0 0 0 1 .95h4.8a1 1 0 0 0 1-.95l.6-8.3M6.75 7.25v4M9.25 7.25v4" />
    </SvgIcon>
  );
}

export function ShuffleIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M2.5 4.5h2.3l6.4 7h2.3M2.5 11.5h2.3l2.1-2.3M9.1 6.8l2.1-2.3h2.3" />
      <path d="M11.8 2.8 13.5 4.5l-1.7 1.7M11.8 9.8l1.7 1.7-1.7 1.7" />
    </SvgIcon>
  );
}

export function RotateCcwIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M2.75 3.25v3.5h3.5" />
      <path d="M3.4 10a5 5 0 1 0 .9-5.1L2.75 6.75" />
    </SvgIcon>
  );
}

export function PlayIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M4.5 3.25 12.5 8l-8 4.75V3.25Z" />
    </SvgIcon>
  );
}

export function PauseIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M5.5 3.25v9.5M10.5 3.25v9.5" />
    </SvgIcon>
  );
}

export function StepBackIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M4 3.5v9M12.25 3.75 6 8l6.25 4.25v-8.5Z" />
    </SvgIcon>
  );
}

export function StepForwardIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M12 3.5v9M3.75 3.75 10 8l-6.25 4.25v-8.5Z" />
    </SvgIcon>
  );
}

export function DownloadIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M8 2.5v7.5M5 7.25 8 10.25l3-3M2.75 12.75h10.5" />
    </SvgIcon>
  );
}

export function ImageIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <rect x="2.25" y="3" width="11.5" height="10" rx="1.5" />
      <circle cx="5.75" cy="6.25" r="1" />
      <path d="m2.75 11 3.25-3 2.5 2.25 2-1.75 2.75 2.5" />
    </SvgIcon>
  );
}

export function BarChartIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M2.5 13h11M4.75 13V8.25M8 13V3.5M11.25 13V6.25" />
    </SvgIcon>
  );
}

export function CpuIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <rect x="4" y="4" width="8" height="8" rx="1.25" />
      <rect x="6.5" y="6.5" width="3" height="3" rx="0.5" />
      <path d="M6 2v2M10 2v2M6 12v2M10 12v2M2 6h2M2 10h2M12 6h2M12 10h2" />
    </SvgIcon>
  );
}

export function InfoIcon({ size = 16, className }) {
  return (
    <SvgIcon size={size} className={className}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 7.5v3.5M8 5.25h.01" />
    </SvgIcon>
  );
}
