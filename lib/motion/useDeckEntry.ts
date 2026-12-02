'use client';
import { useCallback, useLayoutEffect, useRef } from 'react';
import { afterPaint, captureOrigin, markNew, playCardEnter, type BannerEls, type Snap } from './deckMotion';

type Pending = { snap: Snap; known: Set<string>; at: number; banner?: () => BannerEls; onLand?: () => void; started: boolean };

/**
 * Entrada de carta nova num grid (decks do squad, Time). Uso:
 *   const { gridRef, capture } = useDeckEntry(ids);   // ids = data-card-id das cartas renderizadas, na ordem
 *   <div ref={gridRef}> {cards com data-card-id} </div>
 *   onSaved: capture(() => banner) ANTES de fechar a sheet; depois refresh().
 * Quando um id novo aparece em `ids`, a carta é escondida já no layout (sem piscar), voa da carta de resumo
 * da sheet e pousa com amassado, traços, anel menta e selo NOVA.
 */
export function useDeckEntry(ids: string[], knownIds?: string[]) {
  // `knownIds`: todas as cartas que já existem, mesmo as que o filtro atual esconde (para o filtro poder mudar junto com a criação)
  const gridRef = useRef<HTMLDivElement>(null);
  const pending = useRef<Pending | null>(null);

  const capture = useCallback((banner?: () => BannerEls, onLand?: () => void) => {
    pending.current = {
      snap: captureOrigin({ sheetCard: document.querySelector('[data-deck-summary]'), grid: gridRef.current }),
      known: new Set(knownIds ?? ids), at: Date.now(), banner, onLand, started: false,
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join('|'), (knownIds ?? []).join('|')]);

  const key = ids.join('|');
  useLayoutEffect(() => {
    const p = pending.current;
    if (!p || p.started) return;
    if (Date.now() - p.at > 20000) { pending.current = null; return; }
    const fresh = ids.filter((id) => !p.known.has(id));
    if (!fresh.length) return;
    p.started = true;
    const grid = gridRef.current;
    // esconde antes da pintura: a carta nova não pode aparecer parada e depois "pular" para o voo
    fresh.forEach((id) => grid?.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"]`)?.style.setProperty('visibility', 'hidden'));
    afterPaint().then(() => {
      pending.current = null;
      void playCardEnter(p.snap, { grid: gridRef.current, newId: fresh[0], banner: p.banner, onLand: p.onLand });
      fresh.slice(1).forEach((id) => {
        const el = gridRef.current?.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"]`);
        if (el) { el.style.visibility = ''; markNew(el); }
      });
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { gridRef, capture };
}
