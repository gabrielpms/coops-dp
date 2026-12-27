'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { emLinha, Registro, semMovimento, vars, type Diz } from './pecas';

const FOLHAS: { r: string; y: string; classe: string; antes: string; frente: ReactNode; tipo: string; t: string }[] = [
  { r: '-3deg', y: '10px', classe: 'msg', antes: 'Mensagem de Nina: Seu fluxo ficou bem mais claro! Depois te conto os detalhes.', tipo: 'Feedback, 14 de março', t: 'Seu fluxo ficou\nbem mais claro',
    frente: <><b>Nina</b><span className="balao">Seu fluxo ficou bem mais claro! Depois te conto os detalhes</span><span className="balao eu">Opa, conta sim!</span></> },
  { r: '2deg', y: '-10px', classe: 'plan', antes: 'Planilha de metas, versão 7: Davi, conduzir 3 testes.', tipo: 'Objetivo, 2º trimestre', t: 'Conduzir 3 testes\ncom usuários',
    frente: <><b>metas_time_v7_FINAL</b><table role="presentation"><tbody><tr><td>Lia</td><td>guia</td></tr><tr><td>Davi</td><td className="cel">conduzir 3 testes</td></tr><tr><td>Theo</td><td>curso</td></tr><tr><td>?</td><td /></tr></tbody></table></> },
  { r: '-1.5deg', y: '14px', classe: 'cad', antes: 'Caderno: foto do documento no final. Por quê? Ver com a Bia, que mudou de time.', tipo: 'Decisão, 2 de abril', t: 'Pedir a foto do\ndocumento no final',
    frente: <><s>foto no começo</s><br />foto do doc. no final<br /><i>por quê? ver com a Bia<svg viewBox="0 0 200 44" preserveAspectRatio="none" aria-hidden="true"><path vectorEffect="non-scaling-stroke" d="M20 26C10 8 60 3 110 4s88 8 82 22-70 16-120 14S2 34 12 18" /></svg></i><br />(ela mudou de time)</> },
];
const NENHUMA = [false, false, false];

export function Dor({ diz }: { diz: Diz }) {
  const [viradas, setViradas] = useState(NENHUMA);
  const [livre, setLivre] = useState<number | null>(null); // as cartas juntas: quanto cada uma anda; null = espalhadas
  const [espia, setEspia] = useState(false);
  const agora = useRef(viradas), vez = useRef(0);
  const papeis = useRef<HTMLDivElement>(null);
  const n = viradas.filter(Boolean).length, todas = n === 3, junto = todas && livre !== null;

  const muda = (v: boolean[]) => { agora.current = v; setViradas(v); if (v.includes(false)) setLivre(null); };

  // com as três viradas, as cartas se sobrepõem até sobrar só o texto de cada uma
  useEffect(() => {
    if (!todas) return;
    const mede = () => {
      const p = papeis.current, f = p?.querySelector<HTMLElement>('.folha');
      if (p && f) setLivre(innerWidth <= 980 ? f.offsetHeight + 20 - 128 : (p.clientWidth - f.offsetWidth) / 2 - Math.max(214, f.offsetWidth * 0.78));
    };
    const t = setTimeout(() => { mede(); diz('As três cartas formaram o deck do Davi.'); addEventListener('resize', mede); }, semMovimento() ? 0 : 650);
    return () => { clearTimeout(t); removeEventListener('resize', mede); };
  }, [todas, diz]);

  // na primeira vez que os papéis aparecem, um deles mostra que vira
  useEffect(() => {
    const ob = new IntersectionObserver((e) => { if (e[0].isIntersecting) { if (agora.current === NENHUMA) setEspia(true); ob.disconnect(); } }, { threshold: 0.6 });
    ob.observe(papeis.current!);
    return () => ob.disconnect();
  }, []);

  const vira = (i: number) => { vez.current++; setEspia(false); muda(agora.current.map((x, j) => (j === i ? !x : x))); };
  const viraTodas = async () => {
    const para = agora.current.includes(false), esta = ++vez.current;
    setEspia(false);
    if (!para) setLivre(null);
    for (let i = 0; i < 3; i++) {
      if (esta !== vez.current) return;
      if (agora.current[i] === para) continue;
      muda(agora.current.map((x, j) => (j === i ? para : x)));
      if (!semMovimento()) await new Promise((f) => setTimeout(f, 130));
    }
  };

  return (
    <section className="bloco tinta" id="dor" aria-labelledby="t-dor"><div className="largura">
      <h2 id="t-dor">Onde foi parar aquela conversa?</h2>
      <p className="apoio">O feedback ficou numa mensagem. O objetivo, numa planilha. O motivo da decisão, com alguém que mudou de time.</p>
      <div ref={papeis} className={`papeis${junto ? ' junto' : ''}`}>
        {FOLHAS.map((f, i) => (
          <button key={f.classe} className={`folha${i === 0 && espia ? ' espia' : ''}`} type="button" aria-pressed={viradas[i]} aria-label={viradas[i] ? `Carta do Davi. ${f.tipo}: ${emLinha(f.t)}` : f.antes} onClick={() => vira(i)}
            style={vars({ '--r': f.r, '--y': f.y, '--jx': `${(1 - i) * (livre ?? 0)}px`, '--jy': `${(1 - i) * (livre ?? 0)}px` })}>
            <span className="vira"><span className={`face ${f.classe}`}>{f.frente}</span><span className="face verso"><Registro nome="Davi" tipo={f.tipo} txt={f.t} /></span></span>
          </button>
        ))}
      </div>
      <p className="licao"><span>Na Coops, cada informação vira uma <mark className={n ? 'vale' : undefined}>carta</mark>. </span><span>Cartas do mesmo assunto formam um <mark className={junto ? 'vale' : undefined}>deck</mark>.</span></p>
      <button className="btn claro" type="button" onClick={viraTodas}><span>{todas ? 'Espalhar de novo' : 'Virar os papéis'}</span></button>
    </div></section>
  );
}
