'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BIA, DAVI, ICONES, LIA, NINA, THEO } from './data';
import { Boneco, Ico, Pista, semMovimento, setas, telaEstreita, vars, type AbreLista } from './pecas';
import { Topo } from './Topo';

const TIPO = {
  Conversa: ['var(--paper)', ICONES.conversa], Feedback: ['var(--paper)', ICONES.conversa], Habilidade: ['var(--deck-skills)', ICONES.habilidade],
  Estudo: ['var(--deck-brain)', ICONES.estudo], Objetivo: ['var(--deck-jornada)', ICONES.objetivo], Projeto: ['var(--deck-agente)', ICONES.projeto],
} as const;
type Registro = [keyof typeof TIPO, string];
const GENTE: { nome: string; faz: string; quem: typeof LIA; giro: number; registros: Registro[] }[] = [
  { nome: 'Lia', faz: 'faz design', quem: LIA, giro: -7, registros: [['Conversa', 'Quer liderar um projeto'], ['Estudo', 'Livro: 6 de 10 capítulos'], ['Objetivo', 'Escrever o guia de mensagens']] },
  { nome: 'Davi', faz: 'faz design', quem: DAVI, giro: 5, registros: [['Habilidade', 'Facilitação: de 3 para 4'], ['Feedback', 'Seu fluxo ficou bem mais claro'], ['Objetivo', 'Conduzir 3 testes com usuários']] },
  { nome: 'Nina', faz: 'gerencia o time', quem: NINA, giro: -4, registros: [['Projeto', 'Pessoas desistem no envio do documento'], ['Conversa', 'Check-in com Davi na quinta'], ['Objetivo', 'Todo projeto com um teste']] },
  { nome: 'Theo', faz: 'faz design', quem: THEO, giro: 6, registros: [['Estudo', 'Curso de pesquisa: 4 de 6 aulas'], ['Habilidade', 'Pesquisa: de 2 para 3'], ['Feedback', 'Trouxe dados para a conversa']] },
  { nome: 'Bia', faz: 'faz mentoria', quem: BIA, giro: -5, registros: [['Objetivo', 'Preparar a Lia para liderar'], ['Conversa', 'Mentoria com Lia na terça'], ['Estudo', 'Indicou um livro de escrita']] },
];
type Medida = { W: number; H: number; m: boolean };

/** Posição de cada pessoa, das cartas e das linhas, a partir da largura disponível. */
function desenho({ W, H, m }: Medida, sel: number) {
  const k = Math.min(1, Math.max(0.72, W / 1216));
  const o = m ? (W < 350 ? 46 : 54) : 150 * k, S = m ? Math.min(142, W - 4 * o) : 224 * k;
  const cw = m ? Math.min(170, (W - 12) / 3) : 170, ch = m ? 118 : 128, topo = m ? 32 : 34;
  let x = (W - S - 4 * o) / 2;
  const cx = GENTE.map((_, i) => { if (!m) return W * (0.1 + 0.2 * i); const w = i === sel ? S : o, c = x + w / 2; x += w; return c; });
  const passo = m ? cw + 6 : 182, meio = m ? W / 2 : Math.min(W - passo - cw / 2 - 8, Math.max(passo + cw / 2 + 8, cx[sel]));
  const fios: string[] = [];
  const pessoas = GENTE.map((g, i) => {
    const on = i === sel, s = on ? S : o, yb = H - s;
    const cartas = g.registros.map((_, j) => {
      const tam = { width: cw, height: ch };
      if (on) {
        const lado = [0, -1, 1][j], fx = meio + lado * passo, fy = topo + (lado ? (m ? 6 : 20) : 0);
        fios.push(`M${cx[i] + lado * S * 0.2} ${yb + (lado ? S * 0.1 : 6)}Q${cx[i] + lado * S * 0.3 + (fx - cx[i]) * 0.12} ${fy + ch + 34} ${fx} ${fy + ch - 4}`);
        return { ...tam, transform: `translate(${fx - cw / 2}px,${fy}px) rotate(${lado * (m ? 2 : 5)}deg)`, opacity: 1, zIndex: 5 };
      }
      const e = 0.78, my = H - o - 34 - ch * e;
      if (!j && !m) fios.push(`M${cx[i]} ${H - o - 34}V${H - o + 4}`);
      return { ...tam, transform: `translate(${cx[i] - cw / 2}px,${my - (ch * (1 - e)) / 2}px) rotate(${g.giro}deg) scale(${j ? 0.5 : e})`, opacity: j || m ? 0 : 1, zIndex: 4 - j };
    });
    return { estilo: { width: S, height: S, transform: `translateX(${cx[i] - S / 2}px) scale(${s / S})` }, cartas };
  });
  return { pessoas, fios, centro: cx[sel] };
}

export function Abertura({ loggedIn, onLista }: { loggedIn: boolean; onLista: AbreLista }) {
  const [sel, setSel] = useState(2);
  const [medida, setMedida] = useState<Medida | null>(null); // só existe no navegador: o HTML do servidor usa as posições do CSS
  const [diz, setDiz] = useState('');
  const roda = useRef<HTMLDivElement>(null);
  const fios = useRef<SVGSVGElement>(null);
  const cracha = useRef<HTMLSpanElement>(null);
  const bts = useRef<(HTMLButtonElement | null)[]>([]);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

  useLayoutEffect(() => {
    const el = roda.current!;
    const mede = () => setMedida((a) => { const n = { W: el.clientWidth, H: el.clientHeight, m: telaEstreita() }; return a && a.W === n.W && a.H === n.H && a.m === n.m ? a : n; });
    mede();
    const ob = new ResizeObserver(mede); ob.observe(el);
    return () => ob.disconnect();
  }, []);
  useEffect(() => () => clearTimeout(espera.current), []);

  const d = medida && desenho(medida, sel);
  const centro = d?.centro ?? 0, W = medida?.W ?? 0;
  // o crachá acompanha a pessoa sem sair da área; a largura dele muda com o texto e quando a fonte carrega
  useLayoutEffect(() => {
    const el = cracha.current; if (!el) return;
    const coloca = () => { const w = el.offsetWidth; el.style.transform = `translateX(${Math.min(W - w, Math.max(0, centro - w / 2))}px)`; };
    coloca();
    const ob = new ResizeObserver(coloca); ob.observe(el);
    return () => ob.disconnect();
  }, [centro, W, sel]);
  useLayoutEffect(() => {
    if (!medida || semMovimento()) return;
    const a = fios.current?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], 420);
    return () => a?.cancel();
  }, [medida, sel]);

  const escolhe = (i: number) => { setSel(i); setDiz(`Registros de ${GENTE[i].nome}: ${GENTE[i].registros.map((r) => r.join(', ')).join('. ')}.`); };

  return (
    <section className="abertura claro" id="topo">
      <div className="largura">
        <Topo loggedIn={loggedIn} onLista={onLista} />
        <div className="promessa">
          <h1>Tudo o que seu time de design sabe, na mesma mesa.</h1>
          <div className="lado">
            <p className="corpo">A Coops junta as conversas, os objetivos e o contexto de cada projeto. Para quem gerencia, mentora ou faz design. Estamos abrindo aos poucos.</p>
            <div className="linha-btn"><button className="btn" type="button" onClick={(e) => onLista(e)}>Quero entrar na lista</button><a className="btn vazado" href="#dor">Ver como funciona</a></div>
          </div>
        </div>
        <div className="roda" ref={roda} role="group" aria-label="Pessoas do time e seus registros">
          <Pista>Escolha uma pessoa</Pista>
          <svg className="fios" ref={fios} aria-hidden="true">{d?.fios.map((p, i) => <path key={i} d={p} />)}</svg>
          {GENTE.map((g, i) => (
            <button key={g.nome} ref={(el) => { bts.current[i] = el; }} className="pessoa" type="button" aria-pressed={i === sel} aria-label={`${g.nome}, ${g.faz}`}
              style={vars({ '--i': i, '--lado': Math.sign(i - 2), ...d?.pessoas[i].estilo })}
              onClick={() => escolhe(i)}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse' && i !== sel) espera.current = setTimeout(() => escolhe(i), 90); }}
              onPointerLeave={() => clearTimeout(espera.current)}
              onKeyDown={(e) => { const n = setas(e, i, GENTE.length); if (n === undefined) return; e.preventDefault(); bts.current[n]?.focus({ preventScroll: true }); escolhe(n); }}>
              <Boneco quem={g.quem} />
            </button>
          ))}
          {d && GENTE.map((g, i) => g.registros.map(([tipo, texto], j) => (
            <div key={g.nome + j} className="registro carta" aria-hidden="true" style={{ background: TIPO[tipo][0], ...d.pessoas[i].cartas[j] }}>
              <span className="cab"><span className="k">{tipo}</span><Ico d={TIPO[tipo][1]} /></span><span className="t">{texto}</span>
            </div>
          )))}
          {d && <span className="cracha" ref={cracha} aria-hidden="true">{GENTE[sel].nome} {GENTE[sel].faz}</span>}
          <p className="so-leitor" aria-live="polite">{diz}</p>
        </div>
      </div>
    </section>
  );
}
