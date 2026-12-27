'use client';
import { useEffect, useRef, useState } from 'react';
import { useCena, type Reacao, type Vivo } from '../avatar/AvatarVivo';
import { MEIO, TIME } from './data';
import { acende, Cara, emLinha, semMovimento, setas, vars, type AbreLista, type Diz } from './pecas';
import { Topo } from './Topo';

type Registros = [tipo: Reacao, texto: string][];
/** De cada pessoa: giro da carta escolhida (graus), onde a carta fica na tela estreita (0% à esquerda, 100% à direita) e os registros. */
const FILA: { giro: number; p: number; r: Registros }[] = [
  { giro: -2, p: 0, r: [['Conversa', 'Quer liderar\num projeto'], ['Estudo', '6 de 10 capítulos\ndo livro'], ['Objetivo', 'Escrever o guia\nde mensagens']] },
  { giro: 1.5, p: 12, r: [['Habilidade', 'Facilitação:\nde 3 para 4'], ['Feedback', 'Seu fluxo ficou\nbem mais claro'], ['Objetivo', 'Conduzir 3 testes\ncom usuários']] },
  { giro: -1, p: 50, r: [['Conversa', 'Check-in com Davi\nna quinta'], ['Projeto', 'Refazer o envio\ndo documento'], ['Objetivo', 'Todo projeto\ncom um teste']] },
  { giro: 2, p: 88, r: [['Estudo', 'Curso de pesquisa:\n4 de 6 aulas'], ['Habilidade', 'Pesquisa:\nde 2 para 3'], ['Feedback', 'Trouxe dados\npara a conversa']] },
  { giro: -1.5, p: 100, r: [['Objetivo', 'Preparar a Lia\npara liderar'], ['Conversa', 'Mentoria com Lia\nna terça'], ['Estudo', 'Indicou um livro\nde escrita']] },
];
const RITMO = 1200;

/** `sel` = pessoa escolhida (-1 = ninguém); `k` = registro da vez; `escrito` = o que a carta mostra (muda no meio da troca); `ola` = ainda sorrindo. */
const REPOUSO = { sel: -1, k: 0, escrito: 0, trocando: false, ola: false };

export function Abertura({ loggedIn, onLista, diz }: { loggedIn: boolean; onLista: AbreLista; diz: Diz }) {
  const [st, setSt] = useState({ ...REPOUSO, usou: false });
  const [parada, setParada] = useState(MEIO); // quem recebe o Tab
  const vivo = useRef(st); // o que os relógios leem
  const secao = useRef<HTMLElement>(null);
  const time = useRef<HTMLDivElement>(null);
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);
  const rostos = useRef<(Vivo | null)[]>([]);
  const t = useRef<Record<'anda' | 'meio' | 'ola' | 'entra' | 'sai', ReturnType<typeof setTimeout> | undefined>>({ anda: undefined, meio: undefined, ola: undefined, entra: undefined, sai: undefined });
  const ponteiro = useRef('mouse');
  const cena = useCena(secao, time);

  const muda = (p: Partial<typeof st>) => { vivo.current = { ...vivo.current, ...p }; setSt(vivo.current); };

  const troca = () => { // o texto sai, o registro muda, o texto entra; a carta não muda de tamanho
    const { sel, k: antes } = vivo.current, k = (antes + 1) % FILA[sel].r.length;
    clearTimeout(t.current.meio); clearTimeout(t.current.ola);
    if (semMovimento()) return muda({ k, escrito: k, ola: false });
    muda({ k, trocando: true, ola: false });
    rostos.current[sel]?.impulso(-10, 0);
    t.current.meio = setTimeout(() => muda({ escrito: k, trocando: false }), 180);
  };
  /** Infinity com o mouse em cima; 1 no toque, para nada andar sozinho por mais de cinco segundos. */
  const anda = (voltas: number) => {
    clearInterval(t.current.anda);
    if (!voltas || semMovimento()) return;
    let faltam = voltas * FILA[vivo.current.sel].r.length;
    t.current.anda = setInterval(() => { if (document.hidden) return; troca(); if (--faltam <= 0) clearInterval(t.current.anda); }, RITMO);
  };
  const mostra = (i: number, voltas = 0) => {
    if (i === vivo.current.sel) return;
    clearInterval(t.current.anda); clearTimeout(t.current.meio); clearTimeout(t.current.ola);
    if (i < 0) return muda(REPOUSO);
    const mexe = !semMovimento();
    muda({ ...REPOUSO, sel: i, ola: mexe, usou: true });
    anda(voltas);
    if (mexe) { rostos.current[i]?.impulso(-26, i < MEIO ? 30 : -30); t.current.ola = setTimeout(() => muda({ ola: false }), 620); } // primeiro sorri, depois reage ao registro
  };
  const repouso = useRef(() => {});
  repouso.current = () => mostra(-1);

  useEffect(() => {
    const relogios = t.current;
    const fora = (e: PointerEvent) => { if (!(e.target as Element).closest?.('.pessoa')) repouso.current(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') repouso.current(); };
    document.addEventListener('pointerdown', fora); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', fora); document.removeEventListener('keydown', esc); Object.values(relogios).forEach(clearTimeout); };
  }, []);

  const maior = st.sel < 0 ? MEIO : st.sel;
  return (
    <section className="abertura" id="topo" ref={secao}>
      <div className="largura">
        <Topo loggedIn={loggedIn} />
        <div className="promessa" id="conteudo" tabIndex={-1}>
          <h1>Tudo o que seu <br className="estreito" />time sabe <br className="largo" />fica <br className="estreito" />na mesma mesa.</h1>
          <p className="apoio"><span>Conversas, objetivos, estratégia e iniciativas em um lugar só, </span><span>para quem gerencia, mentora ou faz o produto acontecer.</span></p>
          <div className="acoes"><button className="btn" type="button" onClick={onLista}><span>Quero entrar na lista</span></button><a className="btn sec" href="#dor">Ver como funciona</a></div>
        </div>
        <div ref={time} className={`time${st.sel >= 0 ? ' ativo' : ''}${st.usou ? ' usou' : ''}`} role="group" aria-label="Pessoas do time e seus registros"
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget) && !e.currentTarget.matches(':hover')) mostra(-1); }}>
          {TIME.map((g, i) => {
            const on = st.sel === i, [tipo, txt] = FILA[i].r[on ? st.escrito : 0];
            return (
              <button key={g.nome} ref={(el) => { botoes.current[i] = el; }} type="button" tabIndex={i === parada ? 0 : -1} aria-label={`${g.nome}, ${g.faz}`} aria-describedby={`registros-${i}`}
                className={`pessoa${i === MEIO ? ' meio' : ''}${i === maior ? ' maior' : ''}${on ? ' on' : ''}${on && st.trocando ? ' trocando' : ''}`}
                style={vars({ '--giro': `${FILA[i].giro}deg`, '--p': `${FILA[i].p}%`, ...acende(g.cor) })}
                onPointerDown={(e) => { ponteiro.current = e.pointerType; }}
                onPointerEnter={(e) => { if (e.pointerType !== 'mouse') return; clearTimeout(t.current.sai); t.current.entra = setTimeout(() => mostra(i, Infinity), 60); }}
                onPointerLeave={(e) => { if (e.pointerType !== 'mouse') return; clearTimeout(t.current.entra); t.current.sai = setTimeout(() => mostra(-1), 80); }}
                onClick={(e) => {
                  clearTimeout(t.current.entra);
                  const tecla = e.detail === 0, mouse = !tecla && ponteiro.current === 'mouse';
                  if (vivo.current.sel !== i) return mostra(i, tecla ? 0 : mouse ? Infinity : 1);
                  troca(); anda(mouse ? Infinity : 0);
                  if (tecla) diz(emLinha(FILA[i].r[vivo.current.k].join(': ')));
                }}
                onFocus={(e) => { setParada(i); if (e.currentTarget.matches(':focus-visible')) mostra(i); }}
                onKeyDown={(e) => { const n = setas(e, i, TIME.length); if (n === undefined) return; e.preventDefault(); botoes.current[n]?.focus({ preventScroll: true }); mostra(n); }}>
                <span className="carta" aria-hidden="true"><span className="cab"><span className="nome">{g.nome}</span><span className="tipo">{tipo}</span>{i === MEIO && <span className="dica">Toque para ver mais</span>}</span><span className="txt">{txt}</span></span>
                <Cara ref={(v) => { rostos.current[i] = v; }} p={g} className="rosto" cena={cena} reacao={on ? (st.ola ? 'Oi' : FILA[i].r[st.k][0]) : null} foco={st.sel >= 0 && !on ? () => rostos.current[st.sel]?.el : null} />
              </button>
            );
          })}
          {FILA.map((f, i) => <span key={i} id={`registros-${i}`} hidden>{f.r.map((r) => emLinha(r.join(': '))).join('. ')}.</span>)}
        </div>
      </div>
    </section>
  );
}
