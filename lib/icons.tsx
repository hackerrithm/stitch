type Part = string | [string, string];

// Solid 24px icons. Every path is filled with currentColor, so icons follow the theme.
const ICONS: Record<string, Part[]> = {
  panel: ['M3 4h18v16H3z M10 6v12h9V6z'],
  image: ['M3 4h18v16H3z M8.5 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z M5 18l4.5-5 2.5 2.5L15 12l4 6z'],
  upload: ['M12 3l6 6h-4v6h-4V9H6z M4 18h16v3H4z'],
  up: ['M12 4l8 9h-5v7H9v-7H4z'],
  down: ['M12 20l-8-9h5V4h6v7h5z'],
  x: ['M6.4 4.9L12 10.5l5.6-5.6 1.5 1.5-5.6 5.6 5.6 5.6-1.5 1.5-5.6-5.6-5.6 5.6-1.5-1.5 5.6-5.6-5.6-5.6z'],
  trash: ['M9 3h6l1 2h4v2H4V5h4z M6 9h12l-1 12H7z'],
  share: ['M18 2a3.5 3.5 0 1 1-2.6 5.8L9.9 10.6a3.6 3.6 0 0 1 0 2.8l5.5 2.8A3.5 3.5 0 1 1 14.6 18l-5.5-2.8a3.5 3.5 0 1 1 0-6.4l5.5-2.8A3.5 3.5 0 0 1 18 2z'],
  copy: ['M8 3h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M3 7h2v12a2 2 0 0 0 2 2h10v2H7a4 4 0 0 1-4-4z'],
  download: ['M11 3h2v9l3.5-3.5 1.4 1.4L12 15.8 6.1 9.9l1.4-1.4L11 12z M4 18h16v3H4z'],
  stack: ['M5 4h14v7H5z M5 13h14v7H5z'],
  side: ['M4 5h7v14H4z M13 5h7v14h-7z'],
  gradient: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 5a7 7 0 0 1 0 14z'],
  solid: ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z'],
  octagons: ['M8.5 3h7L21 8.5v7L15.5 21h-7L3 15.5v-7z'],
  squares: ['M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z'],
  snow: ['M11 2h2v20h-2z', ['M11 2h2v20h-2z', 'rotate(60 12 12)'], ['M11 2h2v20h-2z', 'rotate(120 12 12)']],
  sparkles: ['M12 2c.8 5 2.5 8.7 10 10-7.5 1.3-9.2 5-10 10-.8-5-2.5-8.7-10-10 7.5-1.3 9.2-5 10-10z'],
  check: ['M9.5 16.2L5.3 12l-1.8 1.8 6 6L21 7.3 19.2 5.5z'],
  alert: ['M12 2L1 21h22z M11 9h2v6h-2z M11 16.5h2v2h-2z'],
  info: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M11 10h2v7h-2z M11 7h2v2h-2z'],
  none: ['M4 4h8v8H4z M12 12h8v8h-8z'],
};

export function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" fillRule="evenodd" aria-hidden="true" focusable="false">
      {ICONS[name].map((p, i) => (typeof p === 'string' ? <path key={i} d={p} /> : <path key={i} d={p[0]} transform={p[1]} />))}
    </svg>
  );
}

export function Logo() {
  return (
    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="var(--primary)" />
      <rect x="8" y="6" width="16" height="6" rx="1.5" fill="var(--on-primary)" />
      <rect x="8" y="20" width="16" height="6" rx="1.5" fill="var(--on-primary)" />
      <path d="M5 16h22" stroke="var(--on-primary)" strokeWidth="2" strokeDasharray="3 2.5" strokeLinecap="round" />
    </svg>
  );
}
