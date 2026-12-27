'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ECO_ICONS } from '../ds/icons/EcosystemIcons';
import type { EcoDeckId } from '@/lib/ecosystem';
import { acende, anima, setas, vars } from './pecas';

type Deck = { id: EcoDeckId; nome: string; en?: boolean; um: string; cor: string; t: string; d: string; /** hoje e alvo, em % da régua */ regua?: [number, number]; dados?: [string, string][] };
// Nomes, cores e campos do Ecossistema da plataforma. O produto e os números são exemplo.
const DECKS: Deck[] = [
  { id: 'visao', nome: 'Visão do produto', um: 'Visão', cor: 'lilac-300', t: 'A conta que a pessoa abre e entende sozinha', d: 'Quem nunca teve conta consegue abrir, receber e pagar sem pedir ajuda.' },
  { id: 'desafios', nome: 'Desafios do momento', um: 'Desafio', cor: 'deck-jornada', t: 'Pessoas\u00a0desistem no\u00a0envio do\u00a0documento', d: 'A foto é pedida logo no começo. Quem não está com o documento por perto para ali e não volta.', dados: [['Tipo', 'Problema'], ['Impacto', 'Alto']] },
  { id: 'apostas', nome: 'Apostas', um: 'Aposta', cor: 'deck-brain', t: 'Pedir a foto do documento no final', d: 'Se a foto for o último passo, mais gente termina de abrir a conta.', dados: [['Status', 'Validando'], ['Confiança', 'Média']] },
  { id: 'features', nome: 'Key features', en: true, um: 'Recurso', cor: 'deck-skills', t: 'Salvar e continuar depois', d: 'Quem precisa parar no meio do cadastro volta de onde estava, sem preencher tudo de novo.', dados: [['Status', 'Em uso'], ['Adoção', '38% usam']] },
  { id: 'dims', nome: 'Dimensões estratégicas', um: 'Dimensão', cor: 'deck-saude', t: 'Simplicidade', d: 'Quem abre a primeira conta desiste quando não entende o próximo passo.', regua: [60, 100], dados: [['Hoje', '3 de 5'], ['Alvo', '5 de 5']] },
  { id: 'indicadores', nome: 'Indicadores', um: 'Indicador', cor: 'deck-alavancas', t: 'Contas abertas até o fim', d: 'De cada 100 pessoas que começam o cadastro, quantas terminam.', regua: [52, 70], dados: [['Hoje', '52%'], ['Meta do ciclo', '70%']] },
  { id: 'experimentos', nome: 'Experimentos', um: 'Experimento', cor: 'deck-agente', t: 'Foto no começo ou no final', d: 'Metade das pessoas vê a foto por último. O resultado sai em duas semanas.', dados: [['Status', 'Rodando'], ['Métrica', 'Contas abertas até o fim']] },
  { id: 'insights', nome: 'Insights', en: true, um: 'Insight', cor: 'paper', t: 'Muita gente começa o cadastro sem o documento por perto', d: 'Em 10 entrevistas, 7 pessoas estavam na rua ou no trabalho.', dados: [['Fonte', 'Pesquisa']] },
];
const tinta = (c: string) => vars({ ...acende(`var(--${c})`), '--f-cor1': `url(#f-${c}-1)`, '--f-cor2': `url(#f-${c}-2)`, '--cor1': `color-mix(in srgb,var(--${c}) 78%,var(--ink-900))`, '--cor2': `color-mix(in srgb,var(--${c}) 52%,var(--ink-900))` });
const useAntesDePintar = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** O ícone do deck na plataforma, parado: na landing quem se mexe é a carta. */
const Icone = ({ deck }: { deck: EcoDeckId }) => <svg className="ico" viewBox="0 0 64 64" aria-hidden="true"><path d={ECO_ICONS[deck].map(([, d]) => d).join('')} /></svg>;

export function Ecossistema() {
  const [sel, setSel] = useState(1);
  const mostrado = useRef(sel), voo = useRef<(Animation | undefined)[]>([]);
  const mesa = useRef<HTMLDivElement>(null), botoes = useRef<(HTMLButtonElement | null)[]>([]);

  // a carta voa do deck escolhido; em cliques seguidos, o voo anterior acaba na hora e o novo parte do deck certo
  useAntesDePintar(() => {
    if (mostrado.current === sel) return;
    mostrado.current = sel;
    voo.current.forEach((a) => a?.cancel());
    const cartas = mesa.current!.querySelectorAll<HTMLElement>('.larga'), carta = cartas[sel], de = botoes.current[sel]!.getBoundingClientRect(), f = carta.getBoundingClientRect();
    const x = de.left + de.width / 2 - f.left - f.width / 2, y = de.top + de.height / 2 - f.top - f.height / 2;
    voo.current = [
      anima(carta, [{ transform: `translate(${x}px,${y}px) scale(${de.width / f.width},${de.height / f.height})`, opacity: 0.4 }, { opacity: 1, offset: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 440, easing: 'cubic-bezier(.2,.8,.2,1)' }),
      ...[...carta.children].map((c) => anima(c, [{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], { duration: 480 })),
      ...[...mesa.current!.querySelectorAll('.aberta>i')].map((c) => anima(c, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(40px)', opacity: 0, offset: 0.55 }, { transform: 'none', opacity: 1 }], { duration: 720, easing: 'cubic-bezier(.34,1.3,.64,1)' })),
    ];
    // no voo, a carta passa por cima dos decks: o clique neles não pode cair nela
    cartas.forEach((c) => { c.style.pointerEvents = ''; });
    if (voo.current[0]) { carta.style.pointerEvents = 'none'; voo.current[0].onfinish = () => { carta.style.pointerEvents = ''; }; }
  }, [sel]);

  return (
    <section className="bloco tinta" id="ecossistema" aria-labelledby="t-eco"><div className="largura">
      <h2 id="t-eco">Para onde esse produto está indo?</h2>
      <p className="apoio"><span>O Ecossistema reúne o que o time sabe de cada produto. </span><span>Quem chega entende sem precisar perguntar.</span></p>
      <div className="prod"><h3>Conta digital</h3><p>Produto de exemplo, em crescimento</p></div>
      <div className="mesa" ref={mesa}>
        <div className="decks" role="tablist" aria-label="Decks da Conta digital">
          {DECKS.map((d, i) => (
            <button key={d.id} ref={(el) => { botoes.current[i] = el; }} className="deck" type="button" role="tab" id={`deck-${d.id}`} aria-controls={`painel-${d.id}`} aria-selected={i === sel} tabIndex={i === sel ? 0 : -1} style={tinta(d.cor)}
              onClick={() => setSel(i)} onKeyDown={(e) => { const n = setas(e, i, DECKS.length, 2); if (n === undefined) return; e.preventDefault(); botoes.current[n]?.focus({ preventScroll: true }); setSel(n); }}>
              <Icone deck={d.id} /><span lang={d.en ? 'en' : undefined}>{d.nome}</span>
            </button>
          ))}
        </div>
        <div className="aberta" style={tinta(DECKS[sel].cor)}><i /><i />
          {DECKS.map((d, i) => (
            <div key={d.id} className="larga" role="tabpanel" tabIndex={0} id={`painel-${d.id}`} aria-labelledby={`deck-${d.id}`} hidden={i !== sel} style={tinta(d.cor)}>
              <p className="cab"><Icone deck={d.id} /><span className="nome">{d.um}</span></p>
              <p className="t">{d.t}</p><p className="d">{d.d}</p>
              {d.regua && <span className="regua" style={vars({ '--hoje': `${d.regua[0]}%`, '--meta': `${d.regua[1]}%` })} />}
              {d.dados && <dl>{d.dados.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
            </div>
          ))}
        </div>
      </div>
    </div></section>
  );
}
