'use client';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { useCena, type Vivo } from '../avatar/AvatarVivo';
import { THEO } from './data';
import { anima, Cara, type Diz } from './pecas';

/** O exemplo é fixo, sem IA. */
const PERGUNTAS: [q: string, opcoes: string[]][] = [
  ['Quem é mais afetado?', ['Quem abre conta pelo celular', 'Quem troca de aparelho']],
  ['Como saber que deu certo?', ['Mais gente termina o envio', 'Menos gente pede ajuda']],
];
const useAntesDePintar = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function Iniciativas({ diz }: { diz: Diz }) {
  const [resp, setResp] = useState<string[]>([]);
  const [mira, setMira] = useState<Element | null>(null); // a opção com o mouse em cima
  const [oi, setOi] = useState(false);
  const secao = useRef<HTMLElement>(null), ficha = useRef<HTMLDivElement>(null), theo = useRef<Vivo>(null);
  const depois = useRef<{ de?: DOMRect; tecla: boolean } | null>(null), relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cena = useCena(secao);
  const n = resp.length, pronto = n === PERGUNTAS.length;
  useEffect(() => () => clearTimeout(relogio.current), []);

  // a resposta voa do botão para a linha dela; pelo teclado, o foco segue para o próximo botão
  useAntesDePintar(() => {
    const d = depois.current; depois.current = null;
    if (!d) return;
    const a = [...ficha.current!.querySelectorAll('.a')].at(-1), r = a?.getBoundingClientRect();
    if (d.de && r) anima(a, [{ transform: `translate(${d.de.left - r.left}px,${d.de.top - r.top}px)` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if (d.tecla) ficha.current!.querySelector<HTMLElement>('.opcao,.fim button')?.focus({ preventScroll: true });
  }, [n]);

  const responde = (e: MouseEvent<HTMLElement>, o: string) => {
    depois.current = { de: e.currentTarget.getBoundingClientRect(), tecla: e.detail === 0 };
    setResp([...resp, o]); setMira(null); setOi(true);
    theo.current?.impulso(-26, 20);
    clearTimeout(relogio.current); relogio.current = setTimeout(() => setOi(false), 620);
    diz(n + 1 === PERGUNTAS.length ? 'Agora dá para desenhar.' : PERGUNTAS[n + 1][0]);
  };

  return (
    <section className="bloco tinta" id="iniciativas" aria-labelledby="t-iniciativas" ref={secao}><div className="largura lados">
      <div className="texto">
        <h2 id="t-iniciativas">O que falta saber antes de desenhar?</h2>
        <p className="apoio"><span>Um pedido chega em uma frase. A Coops pergunta o que falta e reúne respostas, referências e telas. </span><span>Cada projeto desses é uma iniciativa.</span></p>
        <p className="miudo">Cada pessoa do time pode conectar o próprio Claude para analisar o material e receber um parecer.</p>
      </div>
      <div className="pedido">
        <Cara ref={theo} p={THEO} cena={cena} reacao={oi ? 'Conversa' : pronto ? 'Habilidade' : n ? 'Objetivo' : null} foco={mira ? () => mira : null} />
        <div className="ficha" ref={ficha}>
          <div className="topo5"><span className="cab"><span className="nome">O pedido</span><span>de exemplo</span></span><p className="grande">{'Pessoas\u00a0desistem no\u00a0envio do\u00a0documento'}</p></div>
          {PERGUNTAS.map(([q, opcoes], i) => (
            <div key={q} className={`linha${i < n ? ' pronta' : i > n ? ' fechada' : ''}`}>
              <p className="q">{q}</p>
              {i < n && <p className="a"><span>{resp[i]}</span></p>}
              {i === n && (
                <div className={`opcoes${n ? ' entra' : ''}`} role="group" aria-label={q}>
                  {opcoes.map((o) => <button key={o} className="opcao" type="button" onClick={(e) => responde(e, o)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setMira(e.currentTarget); }} onPointerLeave={() => setMira(null)}><span>{o}</span></button>)}
                </div>
              )}
            </div>
          ))}
          {pronto
            ? <div className="fim entra"><p className="grande">Agora dá para desenhar.</p><button className="btn sec" type="button" onClick={(e) => { depois.current = { tecla: e.detail === 0 }; setResp([]); }}>Refazer</button></div>
            : <p className="fim">{n ? 'Falta 1 resposta' : 'Faltam 2 respostas'} para começar a desenhar.</p>}
        </div>
      </div>
    </div></section>
  );
}
