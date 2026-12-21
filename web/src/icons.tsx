// Authored inline SVG, one stroke weight (1.75) and a 24px grid, so every icon matches.
const base = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const PhoneIcon = () => (
  <svg {...base}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </svg>
);
export const PhoneOffIcon = () => (
  <svg {...base}>
    <path d="M4 15c4.5-3.5 11.5-3.5 16 0v3a1 1 0 0 1-1 1h-3l-1-3a10 10 0 0 0-6 0l-1 3H5a1 1 0 0 1-1-1z" />
  </svg>
);
export const MicIcon = () => (
  <svg {...base}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);
export const SendIcon = () => (
  <svg {...base}>
    <path d="M4 12 20 4l-4 16-4-6z" />
    <path d="m12 14 8-10" />
  </svg>
);
export const RefreshIcon = () => (
  <svg {...base}>
    <path d="M20 11a8 8 0 0 0-14.5-4M4 13a8 8 0 0 0 14.5 4M4 4v4h4M20 20v-4h-4" />
  </svg>
);
export const LockIcon = () => (
  <svg {...base}>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);
export const LogoutIcon = () => (
  <svg {...base}>
    <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9" />
  </svg>
);

export const BrandMark = () => (
  <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
    <rect width="28" height="28" rx="8" fill="var(--brand)" />
    <path d="M8 17v-6M12 20V8M16 17v-6M20 15v-2" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
