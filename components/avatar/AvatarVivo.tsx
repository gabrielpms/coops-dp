'use client';
import { useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type Ref, type RefObject } from 'react';
import type { AvatarConfig } from './avatarSvg';
import { desenhoVivo, tracoDe, type Expressao, type Reacao } from './expressoes';
import { acorda, impulso, liga, semMovimento, type Cena, type Rosto } from './vida';

export type { Cena, Expressao, Reacao };
/** O que quem usa o avatar pode pedir a ele. `el` serve de foco para outra pessoa. */
export type Vivo = { el: HTMLElement | null; impulso: (sobe: number, giro: number) => void };

/** Uma cena: as pessoas dentro de `area` seguem o mouse ali e só se mexem quando `visivel` (ou a própria área) está na tela. */
export function useCena(area: RefObject<HTMLElement | null>, visivel: RefObject<HTMLElement | null> = area): Cena {
  const [cena] = useState<Cena>(() => ({ rato: null, naTela: false }));
  useEffect(() => {
    const el = area.current, alvo = visivel.current;
    if (!el || !alvo) return;
    const ob = new IntersectionObserver((e) => { cena.naTela = e[e.length - 1].isIntersecting; if (cena.naTela) acorda(); });
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !semMovimento()) { cena.rato = [e.clientX, e.clientY]; acorda(); } };
    const sai = () => { cena.rato = null; acorda(); };
    ob.observe(alvo); el.addEventListener('pointermove', move); el.addEventListener('pointerleave', sai);
    return () => { ob.disconnect(); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', sai); cena.naTela = false; cena.rato = null; };
  }, [area, visivel, cena]);
  return cena;
}

const useAntesDePintar = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * O avatar do produto com expressão: pisca, segue o mouse, olha para alguém e reage. Só decorativo (aria-hidden): o nome vem do texto ao lado.
 * O fundo e o tamanho são de quem usa. `jeito` é a expressão em repouso; `reacao`, a do momento; `foco`, para onde olhar.
 */
export function AvatarVivo({ quem, jeito, cena, reacao = null, foco, mouseAntes = false, className, style, ref }: {
  quem: AvatarConfig; jeito: Expressao; cena: Cena; reacao?: Reacao | null; foco?: (() => Element | null | undefined) | null; mouseAntes?: boolean;
  className?: string; style?: CSSProperties; ref?: Ref<Vivo>;
}) {
  const caixa = useRef<HTMLSpanElement>(null), rosto = useRef<Rosto | null>(null), id = useId();
  const chave = JSON.stringify([quem, jeito]);
  // o mesmo objeto enquanto a pessoa não muda: um novo faria o React redesenhar por cima da animação
  const desenho = useMemo(() => ({ __html: desenhoVivo(quem, jeito, `vivo${id}`) }), [chave, id]);

  useAntesDePintar(() => {
    const [r, desliga] = liga(caixa.current!, { cena, traco: tracoDe(quem), jeito, reacao, foco: foco ?? null, mouseAntes });
    rosto.current = r;
    return () => { desliga(); rosto.current = null; };
  }, [desenho, cena]);
  useAntesDePintar(() => { if (rosto.current) { Object.assign(rosto.current, { reacao, foco: foco ?? null, mouseAntes }); acorda(); } });
  useImperativeHandle(ref, () => ({ get el() { return caixa.current; }, impulso: (s: number, g: number) => impulso(rosto.current, s, g) }), []);

  return <span ref={caixa} className={className} style={style} aria-hidden="true" dangerouslySetInnerHTML={desenho} />;
}
