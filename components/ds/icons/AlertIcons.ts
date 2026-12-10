import type { AlertIcon } from '@/lib/alerts/rules';
/** Ícones do DS · grid 64 · contorno preto 2px. Novos seguem a mesma grade. */
export const ALERT_ICONS: Record<AlertIcon, string> = {
  plug: '<path d="M6 32h10M16 22h8a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-8z"/><path d="M36 22h8a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-8zM36 27h-6M36 37h-6M48 32h10"/>',
  cal: '<rect x="10" y="14" width="44" height="40" rx="6"/><path d="M10 26h44M22 8v10M42 8v10M26 38l6 6 8-10"/>',
  sync: '<path d="M50 26A19 19 0 0 0 16 20l-4 6"/><path d="M12 14v12h12"/><path d="M14 38a19 19 0 0 0 34 6l4-6"/><path d="M52 50V38H40"/>',
  gauge: '<path d="M10 44a22 22 0 1 1 44 0"/><path d="M32 44l12-14"/><circle cx="32" cy="44" r="3"/><path d="M16 44h4M44 44h4"/>',
  people: '<circle cx="24" cy="24" r="8"/><path d="M10 50a14 14 0 0 1 28 0"/><circle cx="44" cy="22" r="6"/><path d="M40 36a12 12 0 0 1 16 12"/>',
  info: '<circle cx="32" cy="32" r="22"/><path d="M32 29v14M32 21v1"/>',
  warn: '<path d="M32 10 56 52H8z"/><path d="M32 26v12M32 45v1"/>',
  stop: '<path d="M22 8h20l14 14v20L42 56H22L8 42V22z"/><path d="M24 24l16 16M40 24 24 40"/>',
};
