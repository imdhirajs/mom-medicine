// Duotone icons: a soft filled body (currentColor at low opacity) plus a crisp outline.

type P = { size?: number; className?: string };

const svg = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className,
  "aria-hidden": true,
});
const soft = { fill: "currentColor", fillOpacity: 0.18 } as const;

export const HomeIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z" {...soft} />
  </svg>
);
export const PhoneIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path
      d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"
      {...soft}
    />
  </svg>
);
export const CalendarIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="4" {...soft} />
    <path d="M8 3v4M16 3v4M3.5 10h17" />
  </svg>
);
export const GearIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <circle cx="12" cy="12" r="3.2" {...soft} />
    <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
  </svg>
);
export const PillIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M10.5 20.5a5 5 0 0 1-7-7l9-9a5 5 0 0 1 7 7z" {...soft} />
    <path d="M8.5 8.5l7 7" />
  </svg>
);
export const ArrowUpRight = ({ size = 16, className }: P) => (
  <svg {...svg(size, className)} strokeWidth={2.2}>
    <path d="M7 17L17 7M8.5 7H17v8.5" />
  </svg>
);
export const CheckIcon = ({ size = 14, className }: P) => (
  <svg {...svg(size, className)} strokeWidth={3}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
export const CrossIcon = ({ size = 14, className }: P) => (
  <svg {...svg(size, className)} strokeWidth={3}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
export const ClockIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <circle cx="12" cy="12" r="8.5" {...soft} />
    <path d="M12 7.5V12l3 2" />
  </svg>
);
export const ChatIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z" {...soft} />
    <path d="M8.5 9h7M8.5 12h4" />
  </svg>
);
export const AlertIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M12 4l9 15.5H3z" {...soft} />
    <path d="M12 10v4M12 17h.01" />
  </svg>
);
export const PlayIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <circle cx="12" cy="12" r="8.5" {...soft} />
    <path d="M10.5 9l4.5 3-4.5 3z" fill="currentColor" />
  </svg>
);
export const ShieldIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z" {...soft} />
    <path d="M8.8 12l2.4 2.4 4-4.4" />
  </svg>
);
export const SunriseIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M6.5 17a5.5 5.5 0 0 1 11 0z" {...soft} />
    <path d="M3 20h18M12 4v3M4.9 9.9l1.6 1.2M19.1 9.9l-1.6 1.2" />
  </svg>
);
export const SunIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <circle cx="12" cy="12" r="4" {...soft} />
    <path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
  </svg>
);
export const MoonIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M20 13.2A8.2 8.2 0 1 1 10.8 4a6.5 6.5 0 0 0 9.2 9.2z" {...soft} />
  </svg>
);

export const PauseIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor" />
    <rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor" />
  </svg>
);

export const VolumeIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M11 5L6 9H3v6h3l5 4V5z" {...soft} />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
  </svg>
);

export const CloseIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)} strokeWidth={2}>
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
);

export const SearchIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <circle cx="11" cy="11" r="7" {...soft} />
    <path d="M21 21l-4.35-4.35" />
  </svg>
);

export const FileTextIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" {...soft} />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);

export const RefreshIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M21.5 2v6h-6M2.5 22v-6h6" />
    <path d="M18.8 11.5a8 8 0 1 0-2.4 5.7L21.5 14" />
  </svg>
);

export const UserIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" {...soft} />
  </svg>
);

export const BellIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" {...soft} />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

export const DropIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" {...soft} />
  </svg>
);

export const FlameIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" {...soft} />
  </svg>
);

export const HeartPulseIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" {...soft} />
    <path d="M3.22 12H9.5l1.5-3 2 6.5 1.5-3.5h6.28" strokeWidth={2} />
  </svg>
);

export const VideoIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <rect x="2" y="4" width="14" height="16" rx="3" {...soft} />
    <polygon points="22 7 16 12 22 17 22 7" fill="currentColor" fillOpacity={0.2} />
  </svg>
);

export const ActivityIcon = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}>
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
);

export function TimeOfDayIcon({ hhmm, size, className }: { hhmm: string; size?: number; className?: string }) {
  const h = parseInt(hhmm.slice(0, 2), 10);
  if (h < 10) return <SunriseIcon size={size} className={className} />;
  if (h < 18) return <SunIcon size={size} className={className} />;
  return <MoonIcon size={size} className={className} />;
}


