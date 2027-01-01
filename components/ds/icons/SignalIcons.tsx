/** Ícones pequenos: saúde e check-in (sinais da carta em Time), power up, estudo e promoção (com eles, o ano da pessoa). */
const p = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
export const SIGNAL_ICONS = {
  SAUDE: <svg {...p}><path d="M12 20.5S3 15 3 9a4.5 4.5 0 0 1 9-1.5 4.5 4.5 0 0 1 9 1.5c0 6-9 11.5-9 11.5z" /></svg>,
  CHECKIN: <svg {...p}><path d="M3 5h18v11h-10l-4 4v-4H3z" /></svg>,
  POWERUP: <svg {...p}><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>,
  ESTUDO: <svg {...p}><path d="M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14" /></svg>,
  PROMOCAO: <svg {...p} strokeWidth={2.4}><path d="M3 20h6v-5.5h6V9h6V3.5" /></svg>,
};
