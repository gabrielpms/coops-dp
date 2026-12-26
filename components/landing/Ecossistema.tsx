'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { ECO_ICONS } from '../ds/icons/EcosystemIcons';
import type { EcoDeckId } from '@/lib/ecosystem';
import { Pista, semMovimento, setas, vars } from './pecas';

type Deck = { icone: EcoDeckId; nome: string; en?: boolean; um: string; cor: string; t: string; r: string; d: string; dados?: [string, string][]; nota?: [number, number]; valor?: [number, number] };
// Nomes, cores e campos do design aprovado do Ecossistema (telas 22, 22b e 22c). O produto e os números são exemplo.
const DECKS: Deck[] = [
  { icone: 'visao', nome: 'Visão do produto', um: 'Visão', cor: 'lilac-300', t: 'A conta que a pessoa abre e entende sozinha', r: 'Em detalhe', d: 'Quem nunca teve conta consegue abrir, receber e pagar sem pedir ajuda.', dados: [['Tipo', 'Visão']] },
  { icone: 'desafios', nome: 'Desafios do momento', um: 'Desafio', cor: 'deck-jornada', t: 'Pessoas desistem no envio do documento', r: 'O que está acontecendo', d: 'A foto é pedida logo no começo. Quem não está com o documento por perto para ali e não volta.', dados: [['Tipo', 'Problema'], ['Impacto', 'Alto']] },
  { icone: 'apostas', nome: 'Apostas', um: 'Aposta', cor: 'deck-brain', t: 'Pedir a foto do documento no final', r: 'Hipótese', d: 'Se a foto for o último passo, então mais gente termina de abrir a conta.', dados: [['Status', 'Validando'], ['Confiança', 'Média']] },
  { icone: 'features', nome: 'Key features', en: true, um: 'Recurso', cor: 'deck-skills', t: 'Salvar e continuar depois', r: 'O que resolve', d: 'Quem precisa parar no meio do cadastro volta de onde estava, sem preencher tudo de novo.', dados: [['Status', 'Em uso'], ['Adoção', '38% usam']] },
  { icone: 'dims', nome: 'Dimensões estratégicas', um: 'Dimensão', cor: 'deck-saude', t: 'Simplicidade', r: 'Por que importa', d: 'Quem abre a primeira conta desiste quando não entende o próximo passo.', nota: [3, 5] },
  { icone: 'indicadores', nome: 'Indicadores', um: 'Indicador', cor: 'deck-alavancas', t: 'Contas abertas até o fim', r: 'Como é calculado', d: 'De cada 100 pessoas que começam o cadastro, quantas terminam.', valor: [52, 70], dados: [['Frequência', 'Semanal']] },
  { icone: 'experimentos', nome: 'Experimentos', um: 'Experimento', cor: 'deck-agente', t: 'Foto no começo ou no final', r: 'Hipótese e resultado', d: 'Metade das pessoas vê a foto por último. O resultado sai em duas semanas.', dados: [['Status', 'Rodando'], ['Métrica', 'Contas abertas até o fim']] },
  { icone: 'insights', nome: 'Insights', um: 'Insight', cor: 'paper', t: 'Muita gente começa o cadastro sem o documento por perto', r: 'Evidência', d: 'Em 10 entrevistas, 7 pessoas estavam na rua ou no trabalho.', dados: [['Fonte', 'Pesquisa']] },
];
const tinta = (c: string) => vars({ '--cor': `var(--${c})`, '--cor1': `color-mix(in srgb,var(--${c}) 82%,var(--ink-900))`, '--cor2': `color-mix(in srgb,var(--${c}) 62%,var(--ink-900))` });

/** O ícone do deck na plataforma, parado: na landing quem se mexe é a pilha. */
function IconeDeck({ deck }: { deck: EcoDeckId }) {
  return (
    <svg className="ico" viewBox="0 0 64 64" aria-hidden="true">
      {ECO_ICONS[deck].map(([c, d]) => <path key={d} d={d} className={c === 'eco-radar' ? 'chapa' : undefined} />)}
    </svg>
  );
}

function Placar({ valor, nota }: Pick<Deck, 'valor' | 'nota'>) {
  if (valor) return (
    <div className="placar">
      <div className="dois"><span><span className="rot">Valor de hoje</span><strong>{valor[0]}%</strong></span><span><span className="rot">Meta do ciclo</span><strong>{valor[1]}%</strong></span></div>
      <span className="barra" style={vars({ '--hoje': `${valor[0]}%`, '--meta': `${valor[1]}%` })} aria-hidden="true" />
    </div>
  );
  if (nota) return (
    <div className="placar">
      <div className="notas5" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <em key={n} className={n <= nota[0] ? 'hoje' : n <= nota[1] ? 'alvo' : undefined}>{n}</em>)}</div>
      <div className="leg"><span>Hoje: {nota[0]} de 5</span><span>Alvo: {nota[1]} de 5</span></div>
    </div>
  );
  return null;
}

export function Ecossistema() {
  const [sel, setSel] = useState(1);
  const mesa = useRef<HTMLDivElement>(null);
  const foco = useRef<HTMLDivElement>(null);
  const bts = useRef<(HTMLButtonElement | null)[]>([]);
  const voa = useRef(false);

  const abre = (i: number) => { if (i === sel) return; voa.current = true; setSel(i); };
  // A pilha sai do lugar, cresce até o foco e só então as cartas de trás se abrem.
  // No CSS, .em-foco não recebe cliques: ela passa por cima dos outros decks enquanto voa.
  useLayoutEffect(() => {
    const el = foco.current, b = bts.current[sel];
    if (!voa.current || !el || !b) return;
    voa.current = false;
    if (semMovimento()) return;
    const atras = [...el.querySelectorAll<HTMLElement>(':scope>i')];
    [el, ...atras].forEach((x) => x.getAnimations().forEach((a) => a.cancel()));
    const a = b.getBoundingClientRect(), f = el.getBoundingClientRect();
    el.animate([{ transform: `translate(${a.left + a.width / 2 - f.left - f.width / 2}px,${a.top + a.height / 2 - f.top - f.height / 2}px) scale(${a.width / f.width},${a.height / f.height}) rotate(-4deg)`, opacity: 0.5 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: 'cubic-bezier(.22,1,.36,1)' });
    atras.forEach((x) => x.animate([{ transform: 'none' }, { transform: 'none', offset: 0.45 }, {}], { duration: 820, easing: 'cubic-bezier(.34,1.4,.64,1)' }));
  }, [sel]);

  const tecla = (e: React.KeyboardEvent, i: number) => {
    // a mesa tem linhas e colunas: para cima e para baixo trocam de linha
    const n = setas(e, i, DECKS.length, getComputedStyle(mesa.current!).gridTemplateColumns.split(' ').length);
    if (n === undefined) return;
    e.preventDefault(); bts.current[n]?.focus({ preventScroll: true }); abre(n);
  };
  return (
    <section className="bloco escuro" id="ecossistema" aria-labelledby="t-eco">
      <div className="cabeca">
        <h2 id="t-eco">Para onde esse produto está indo?</h2>
        <p className="corpo">O Ecossistema reúne cada produto num lugar só: a visão, os desafios, as apostas, os indicadores e o que o time já aprendeu. Quem chega entende sem precisar perguntar.</p>
      </div>
      <div className="tampo eco">
        <div className="prod">
          <div className="quem-e"><span className="sel" aria-hidden="true">C</span><div><h3>Conta digital <span className="etiqueta">Exemplo</span></h3><p>A primeira conta, no celular.</p></div></div>
          <ol className="momentos" aria-label="Momento do produto"><li>Descoberta</li><li>Construção</li><li aria-current="step">Crescimento</li><li>Maturidade</li></ol>
        </div>
        <div className="eco-mesa">
          <div className="lado-decks">
            <div className="decks" ref={mesa} role="tablist" aria-label="Decks da Conta digital">
              {DECKS.map((d, i) => (
                <button key={d.icone} ref={(el) => { bts.current[i] = el; }} type="button" className="pilha" id={`deck-${d.icone}`} role="tab" aria-controls={`carta-${d.icone}`} aria-selected={i === sel} tabIndex={i === sel ? 0 : -1} style={tinta(d.cor)} onClick={() => abre(i)} onKeyDown={(e) => tecla(e, i)}>
                  <i /><i /><span className="topo-deck" /><IconeDeck deck={d.icone} /><b lang={d.en ? 'en' : undefined}>{d.nome}</b>
                </button>
              ))}
            </div>
            <Pista>Abra um deck</Pista>
          </div>
          <div className="em-foco" ref={foco} style={tinta(DECKS[sel].cor)}><i aria-hidden="true" /><i aria-hidden="true" />
            {DECKS.map((d, i) => (
              <div key={d.icone} className="carta" id={`carta-${d.icone}`} role="tabpanel" aria-labelledby={`deck-${d.icone}`} tabIndex={0} hidden={i !== sel} style={tinta(d.cor)}>
                <div className="cab"><IconeDeck deck={d.icone} /><span className="k">{d.um}</span></div>
                <p className="t">{d.t}</p>
                <div className="conta"><span className="rot">{d.r}</span><p>{d.d}</p></div>
                <Placar valor={d.valor} nota={d.nota} />
                {d.dados && <dl className="dados">{d.dados.map(([k, v]) => <div key={k}><dt className="rot">{k}</dt><dd>{v}</dd></div>)}</dl>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
