/** Ícones pequenos dos sinais da carta em Time: o coração da saúde e o balão do check-in. */
const p = { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { marginRight: 6, verticalAlign: '-2px' } } as const;
export const SIGNAL_ICONS = {
  SAUDE: <svg {...p}><path d="M12 20.5S3 15 3 9a4.5 4.5 0 0 1 9-1.5 4.5 4.5 0 0 1 9 1.5c0 6-9 11.5-9 11.5z" /></svg>,
  CHECKIN: <svg {...p}><path d="M4 5h16v11h-9l-4 4v-4H4z" /></svg>,
};
