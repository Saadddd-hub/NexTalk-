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
export const MicOffIcon = () => (
  <svg {...base}>
    <path d="M9 5.5A3 3 0 0 1 15 6v5m-1.2 2.4A3 3 0 0 1 9 11V9M5 11a7 7 0 0 0 11 5.7M19 11a7 7 0 0 1-.5 2.6M12 18v3M4 3l16 18" />
  </svg>
);

export const BrandMark = () => (
  <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
    <rect width="28" height="28" rx="8" fill="var(--brand)" />
    <path d="M8 17v-6M12 20V8M16 17v-6M20 15v-2" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
