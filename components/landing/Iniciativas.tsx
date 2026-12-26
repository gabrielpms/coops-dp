'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { Pista, semMovimento, vars } from './pecas';

// A frase final é fixa por resposta: é uma demonstração, sem IA.
const PERGUNTAS = [
  { vaga: 'Quem é mais afetado?', q: 'Quem é mais afetado?', k: 'Mais afetado', cor: 'var(--deck-brain)', giro: '2deg', opcoes: [['Quem abre conta pelo celular', 'Quem abre conta pelo celular desiste no envio do documento.'], ['Quem troca de aparelho', 'Quem troca de aparelho desiste no envio do documento.']] },
  { vaga: 'Como saber que deu certo?', q: 'E como saber que deu certo?', k: 'Deu certo se', cor: 'var(--deck-skills)', giro: '-1.5deg', opcoes: [['Mais gente termina o envio', 'Deu certo se mais gente terminar o envio.'], ['Menos gente pede ajuda', 'Deu certo se menos gente pedir ajuda.']] },
];

function Estrela({ pula }: { pula: boolean }) {
  return (
    <svg className={`estrela${pula ? ' pula' : ''}`} viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6 60 38 94 50 60 62 50 94 40 62 6 50 40 38z" fill="var(--deck-agente)" stroke="var(--ink-900)" strokeWidth="3" strokeLinejoin="round" /><circle cx="44" cy="48" r="3.5" fill="var(--ink-900)" /><circle cx="56" cy="48" r="3.5" fill="var(--ink-900)" /><path d="M44 57c4 3 8 3 12 0" fill="none" stroke="var(--ink-900)" strokeWidth="3" strokeLinecap="round" /></svg>
  );
}

export function Iniciativas() {
  const [respostas, setRespostas] = useState<string[][]>([]);
  const passo = respostas.length, pergunta = PERGUNTAS[passo];
  const opcoes = useRef<HTMLDivElement>(null);
  const cartas = useRef<(HTMLDivElement | null)[]>([]);
  const de = useRef<DOMRect | null>(null); // de onde a resposta sai voando
  const teclado = useRef(false);

  useLayoutEffect(() => {
    if (teclado.current) { teclado.current = false; opcoes.current?.querySelector('button')?.focus({ preventScroll: true }); }
    const o = de.current, c = cartas.current[passo - 1]; de.current = null;
    if (!o || !c || semMovimento()) return;
    const a = c.parentElement!.getBoundingClientRect(), giro = `rotate(${PERGUNTAS[passo - 1].giro})`;
    c.animate([
      { transform: `translate(${o.left + o.width / 2 - a.left - a.width / 2}px,${o.top + o.height / 2 - a.top - a.height / 2}px) scale(.9,.4)`, opacity: 0.6, zIndex: 5 },
      { transform: giro, opacity: 1, zIndex: 5 },
    ], { duration: 560, easing: 'cubic-bezier(.34,1.3,.64,1)' });
  }, [passo]);

  const responde = (e: React.MouseEvent<HTMLButtonElement>, r: string[]) => { de.current = e.currentTarget.getBoundingClientRect(); teclado.current = e.detail === 0; setRespostas([...respostas, r]); };
  return (
    <section className="bloco lilas claro" id="iniciativas" aria-labelledby="t-ini">
      <div className="duas">
        <div className="texto">
          <h2 id="t-ini">O que falta saber antes de desenhar?</h2>
          <p className="corpo">Um pedido chega em uma frase. A Coops pergunta o que falta e reúne respostas, referências e telas. Quem faz design chega ao desenho sabendo o que resolver.</p>
          <p className="corpo" style={{ fontWeight: 700 }}>Cada projeto desses é uma iniciativa.</p>
          <p className="nota">Cada pessoa do time pode conectar o próprio Claude para analisar o material e receber um parecer.</p>
        </div>
        <div className="tampo conversa">
          <span className="etiqueta">Exemplo</span>
          <div className="vagas">
            <div className="vaga"><div className="carta" style={vars({ background: 'var(--paper)', '--r': '-2deg' })}><span className="k">O pedido</span><span className="t">Pessoas desistem no envio do documento</span></div></div>
            {PERGUNTAS.map((p, i) => (
              <div key={p.k} className={`vaga aberta${i === passo ? ' agora' : ''}${i < passo ? ' cheia' : ''}`}>
                <span className="k">Falta saber</span><span className="t">{p.vaga}</span>
                {i < passo && <div className="carta" ref={(el) => { cartas.current[i] = el; }} style={vars({ background: p.cor, '--r': p.giro })}><span className="k">{p.k}</span><span className="t">{respostas[i][0]}</span></div>}
              </div>
            ))}
          </div>
          <div className="zona">
            <div className="fala"><Estrela key={passo} pula={passo > 0} /><p className="balao" aria-live="polite">{pergunta ? pergunta.q : `${respostas.map((r) => r[1]).join(' ')} Agora dá para desenhar.`}</p></div>
            <div className="opcoes" ref={opcoes} role="group" aria-label="Respostas">
              {pergunta
                ? pergunta.opcoes.map((r) => <button key={r[0]} type="button" className="opcao" onClick={(e) => responde(e, r)}>{r[0]}</button>)
                : <button key="de-novo" type="button" className="opcao" onClick={(e) => { teclado.current = e.detail === 0; setRespostas([]); }}>Responder de novo</button>}
            </div>
            {pergunta && <Pista>Escolha uma resposta</Pista>}
          </div>
        </div>
      </div>
    </section>
  );
}
