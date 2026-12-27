const traco = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

/** Lua: troca para a versão escura. */
export const Lua = ({ size = 24 }: { size?: number }) => (
  <svg className="lua" width={size} height={size} {...traco}><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" /></svg>
);

/** Sol: troca para a versão clara. */
export const Sol = ({ size = 24 }: { size?: number }) => (
  <svg className="sol" width={size} height={size} {...traco}><circle cx="12" cy="12" r="4" /><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1" /></svg>
);
