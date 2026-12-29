const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';

/** O teclado está em outra janela aberta por cima desta (ex.: os avisos): quem responde é ela. */
export const inAnotherDialog = (root: HTMLElement) => { const d = document.activeElement?.closest('[role="dialog"]'); return !!d && d !== root && !root.contains(d); };

/** Tab não sai da janela: do último elemento volta ao primeiro. O que está escondido ou `inert` não conta. */
export function trapTab(e: KeyboardEvent, root: HTMLElement | null) {
  if (e.key !== 'Tab' || !root || inAnotherDialog(root)) return;
  const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.closest('[inert]') && el.tabIndex >= 0 && el.getClientRects().length > 0);
  if (!items.length) { e.preventDefault(); return; }
  const at = document.activeElement;
  const outside = !at || at === root || !root.contains(at);
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey ? outside || at === first : at === last || (outside && at !== root)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
}
