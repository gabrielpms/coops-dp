'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { RadioPills } from '@/components/ds/RadioPills';
import { label } from '@/components/ds/tokens';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import { Err } from '../wizard/parts';
import type { EcoChoice } from '@/lib/ecosystem';

/** A mesma mensagem da API, para o rascunho com um produto que já foi removido. */
export const PRODUCT_GONE = 'Esse produto não está mais no Ecossistema. Escolha outro ou siga sem produto.';
export const choiceOf = (products: EcoChoice[], id: string | null | undefined) => products.find((p) => p.id === id) ?? null;
/** Ao editar e finalizar, o produto que já estava ligado volta a valer, e a mensagem diz qual é. */
export const goneText = (linked: EcoChoice | null) => (linked ? `Esse produto não está mais no Ecossistema. Continua valendo ${linked.name}.` : PRODUCT_GONE);
/** O rascunho guarda um produto que não existe mais. */
export const isGone = (products: EcoChoice[], id: string | null | undefined) => !!id && !choiceOf(products, id);

/** Ao criar e editar: avisa que há o que ler na pergunta do problema. */
export const learnedPhrase = (p: EcoChoice | null) => (p?.learnings.length ? `${p.name} já tem ${p.learnings.length} ${p.learnings.length === 1 ? 'aprendizado' : 'aprendizados'}. Veja na próxima pergunta.` : '');
/** Ao finalizar: para onde o aprendizado vai. */
export function destinyPhrase(p: EcoChoice | null, note: string, cancelled: boolean) {
  const written = !!note.trim();
  if (!p) return written ? 'Sem produto, o aprendizado fica só na mesa desta iniciativa.' : 'Com um produto, o aprendizado chega a quem começar a próxima.';
  if (!written) return `Sem aprendizado escrito, nada aparece em ${p.name}.`;
  if (!p.insights) return `O deck Insights está desligado em ${p.name}. O aprendizado aparece só para quem começar uma iniciativa nesse produto.`;
  return `${cancelled ? 'Mesmo cancelada, o' : 'O'} aprendizado vira uma carta em Insights de ${p.name}, para todo o time.`;
}
/** O mesmo destino, no resumo do encerramento. */
export const destinyShort = (p: EcoChoice | null) => (!p ? 'Só na mesa desta iniciativa' : p.insights ? `Insights de ${p.name}` : `Para quem começar uma iniciativa em ${p.name}`);

/** "De qual produto?": a mesma escolha ao criar, editar e finalizar; só a frase muda. Não aparece em projeto sem produtos. */
export function ProductField({ products, value, first, phrase, error, onPick }: {
  products: EcoChoice[]; value: string | null; /** o produto já ligado, que vem primeiro */ first?: string | null; phrase: string;
  /** o produto escolhido foi removido: a mensagem entra no lugar da frase, e o foco vai para a opção marcada */ error: string | null; onPick: (id: string | null) => void;
}) {
  const id = useId(), box = useRef<HTMLDivElement>(null), alert = useRef<HTMLSpanElement>(null);
  const [shown] = useState(products.length > 0 || !!error); // o último produto foi removido com o deck aberto: a escolha continua ali
  useEffect(() => {
    if (!error) return;
    // no quadro seguinte: ao abrir, a folha ainda põe o foco nela mesma
    const t = requestAnimationFrame(() => { box.current?.querySelector<HTMLElement>('[role=radio][aria-checked=true]')?.focus({ preventScroll: true }); alert.current?.scrollIntoView({ block: 'nearest' }); });
    return () => cancelAnimationFrame(t);
  }, [error]);
  if (!shown && !products.length) return null;
  const options = [...products.filter((p) => p.id === first), ...products.filter((p) => p.id !== first)].map((p) => [p.id, p.name] as const);
  return (
    <div ref={box} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', overflowWrap: 'anywhere' }}>
      <div>
        <span style={{ ...label(), display: 'block', lineHeight: 1.4 }}>DE QUAL PRODUTO? · OPCIONAL</span>
        <span id={`${id}-frase`} role="status" style={{ display: 'block', marginTop: phrase && !error ? 'var(--sp-12)' : 0, fontSize: 'var(--fs-14)', lineHeight: 1.45, fontWeight: 600 }}>{error ? '' : phrase}</span>
        <span ref={alert} id={`${id}-erro`} style={{ display: 'block', marginTop: error ? 'var(--sp-12)' : 0, scrollMargin: 'var(--sp-56)' }}><Err show={!!error}>{error}</Err></span>
      </div>
      <RadioPills aria="De qual produto do Ecossistema?" describedBy={`${id}-${error ? 'erro' : 'frase'}`} options={[...options, ['', 'Sem produto']]} value={choiceOf(products, value)?.id ?? ''} onChange={(v) => onPick(v || null)} />
    </div>
  );
}

/** "Produto: Nimbo Conta" em link, na mesa e no "Confere se entendi?". */
export const ProductLine = ({ projectId, product }: { projectId: string; product: EcoChoice }) => (
  // o link tem 44 px de altura; a margem devolve à linha a altura do texto
  <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0 var(--sp-4)', margin: '-10px 0', fontSize: 'var(--fs-14)', lineHeight: 1.4, overflowWrap: 'anywhere' }}>
    <b>Produto:</b><CoopsLink href={`/p/${projectId}/ecossistema/${product.id}`} style={{ display: 'inline-flex', alignItems: 'center', minWidth: 0, minHeight: 44, color: 'var(--ink-900)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 }}>{product.name}</CoopsLink>
  </span>
);
