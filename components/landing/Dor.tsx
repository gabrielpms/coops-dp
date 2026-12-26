'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Dedo, semMovimento, vars } from './pecas';

type Folha = { giro: Record<`--${string}`, string>; papel: string; carta: string; tipo: string; frente: ReactNode; cor: string; k: string; t: string; p: string };
const FOLHAS: Folha[] = [
  {
    giro: { '--r': '-5deg', '--rm': '-1.5deg', '--jx': '92px', '--jy': '8px', '--jr': '-7deg', '--mx': '-3px', '--my': '22px', '--mr': '-2.5deg' },
    papel: 'Mensagem de Nina: Seu fluxo ficou bem mais claro! Depois te conto os detalhes.', carta: 'Carta de feedback, 14 de março: Seu fluxo ficou bem mais claro. De Nina para Davi.',
    tipo: 'msg', frente: <><span className="de">Nina</span><span className="balao-msg">Seu fluxo ficou bem mais claro! Depois te conto os detalhes<small>14 mar, 18:42</small></span><span className="balao-msg eu">Opa, conta sim!<small>18:50</small></span></>,
    cor: 'var(--lilac-300)', k: 'Feedback · 14 mar', t: 'Seu fluxo ficou bem mais claro', p: 'De Nina para Davi',
  },
  {
    giro: { '--r': '3deg', '--rm': '1deg', '--jx': '0px', '--jy': '-6px', '--jr': '0deg', '--mx': '2px', '--my': '0px', '--mr': '1deg' },
    papel: 'Planilha de metas, versão 7: Davi, conduzir 3 testes.', carta: 'Carta de objetivo: Conduzir 3 testes com usuários. 1 de 3 feito.',
    tipo: 'plan', frente: <><span className="arq">metas_time_v7_FINAL.xlsx</span><table role="presentation"><tbody><tr className="m"><td>1</td><td>quem</td><td>meta</td></tr><tr><td>2</td><td>Lia</td><td>guia</td></tr><tr><td>3</td><td>Davi</td><td className="cel">conduzir 3 testes</td></tr><tr className="m"><td>4</td><td>Theo</td><td>curso</td></tr><tr className="m"><td>5</td><td>?</td><td /></tr></tbody></table></>,
    cor: 'var(--deck-jornada)', k: 'Objetivo · 2º trimestre', t: 'Conduzir 3 testes com usuários', p: '1 de 3 feito',
  },
  {
    giro: { '--r': '-2deg', '--rm': '-1deg', '--jx': '-92px', '--jy': '8px', '--jr': '7deg', '--mx': '-2px', '--my': '-22px', '--mr': '2.5deg' },
    papel: 'Caderno: foto do documento no final, perguntar o porquê para a Bia.', carta: 'Carta de decisão, 2 de abril: Pedir a foto do documento no final. Porque no começo muita gente parava.',
    tipo: 'cad', frente: <><span className="m">reunião de quarta<br /><s>foto no começo</s><br /></span>foto do doc. no final<br />por quê? ver com a Bia<br />(ela mudou de time)<svg viewBox="0 0 200 44" preserveAspectRatio="none" aria-hidden="true"><path d="M20 26C10 8 60 3 110 4s88 8 82 22-70 16-120 14S2 34 12 18" /></svg></>,
    cor: 'var(--deck-skills)', k: 'Decisão · 2 abr', t: 'Pedir a foto do documento no final', p: 'No começo, muita gente parava',
  },
];

export function Dor() {
  const [viradas, setViradas] = useState([false, false, false]);
  const [junto, setJunto] = useState(false);
  const [emFila, setEmFila] = useState(false); // "Virar todos" vira um papel de cada vez
  const [espia, setEspia] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const n = viradas.filter(Boolean).length;

  // com os três virados, as cartas se juntam em um deck
  useEffect(() => {
    if (n < 3) { setJunto(false); return; }
    const t = setTimeout(() => setJunto(true), semMovimento() ? 0 : 650);
    return () => clearTimeout(t);
  }, [n]);
  useEffect(() => {
    if (!emFila) return;
    const t = setTimeout(() => setEmFila(false), 1000);
    return () => clearTimeout(t);
  }, [emFila]);
  // o primeiro papel acena uma vez, quando o bloco aparece
  useEffect(() => {
    const ob = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setEspia(true); ob.disconnect(); } }, { threshold: 0.6 });
    ob.observe(caixa.current!);
    return () => ob.disconnect();
  }, []);

  return (
    <section className="bloco escuro" id="dor" aria-labelledby="t-dor">
      <div className="cabeca">
        <h2 id="t-dor">Onde foi parar aquela conversa?</h2>
        <p className="corpo">O feedback ficou numa mensagem. O objetivo, numa planilha. O motivo da decisão, com alguém que mudou de time.</p>
      </div>
      <div className="tampo">
        <div className={`papeis${junto ? ' junto' : ''}`} ref={caixa}>
          {FOLHAS.map((f, i) => (
            <button key={f.tipo} className="folha" type="button" aria-pressed={viradas[i]} aria-label={viradas[i] ? f.carta : f.papel} style={vars(f.giro)} onClick={() => setViradas((v) => v.map((x, j) => (j === i ? !x : x)))}>
              <span className={`giro${i === 0 && espia ? ' espia' : ''}`} style={emFila ? { transitionDelay: `${i * 90}ms` } : undefined}>
                <span className={`face frente ${f.tipo}`}>{f.frente}</span>
                <span className="face verso carta" style={{ background: f.cor }}><span className="k">{f.k}</span><span className="t">{f.t}</span><span className="p">{f.p}</span></span>
              </span>
            </button>
          ))}
        </div>
        <div className="pe-mesa">
          <span className="pista" style={{ color: 'var(--lilac-200)' }}>{n < 3 && <Dedo />}<span aria-live="polite">{['Vire um papel', 'Faltam dois', 'Falta um', 'Deck do Davi, com 3 cartas'][n]}</span></span>
          <button className="btn lilas" type="button" onClick={() => { setEmFila(true); setViradas([n < 3, n < 3, n < 3]); }}>{n === 3 ? 'Espalhar de novo' : 'Virar todos'}</button>
        </div>
      </div>
      <p className="nome-dado">Na Coops, cada informação vira uma <mark>carta</mark>. Cartas do mesmo assunto formam um <mark>deck</mark>.</p>
    </section>
  );
}
