'use client';
import { useEffect, useRef, useState } from 'react';
import { DAVI, ICONES } from './data';
import { Garrafa } from './Garrafa';
import { Boneco, Casas, Ico, Pista, semMovimento, telaEstreita, vars } from './pecas';

const RECURSOS = [
  { nome: 'Saúde', cor: 'var(--deck-saude)', entra: 0, diz: 'Como a pessoa está no trabalho, a cada ciclo.' },
  { nome: 'Power ups', cor: 'var(--deck-agente)', entra: 2, diz: 'Mentoria, curso ou projeto paralelo para ela evoluir.' },
  { nome: 'Brain gym', cor: 'var(--deck-brain)', entra: 3, diz: 'Os livros, cursos e podcasts que ela estuda, e quanto já avançou.' },
  { nome: 'Promoções', cor: 'var(--deck-promocao)', entra: 9, diz: 'Cada passo na carreira, com a história de como chegou lá.' },
];
// `cor` marca o mês em que algo entra. `marco` são os cinco meses com nome no celular.
const MESES: { nome: string; cor?: string; marco?: boolean }[] = [
  { nome: 'Março', cor: 'var(--deck-saude)', marco: true }, { nome: 'Abril' }, { nome: 'Maio', cor: 'var(--deck-agente)', marco: true }, { nome: 'Junho', cor: 'var(--deck-brain)' }, { nome: 'Julho', marco: true },
  { nome: 'Agosto' }, { nome: 'Setembro' }, { nome: 'Outubro', cor: 'var(--deck-saude)', marco: true }, { nome: 'Novembro' }, { nome: 'Dezembro', cor: 'var(--deck-promocao)', marco: true },
];
const curto = (m: number) => MESES[m].nome.slice(0, 3).toLowerCase();
const LIDO = [0, 0, 0, 3, 6, 8, 10, 10, 10, 10];
const FIM = MESES.length - 1, OUTUBRO = 7;
const CORES = ['--deck-skills', '--deck-brain', '--deck-agente', '--deck-saude', '--deck-jornada'];
const TRACOS = ['M3 3l8 8', 'M7 2v10', 'M2 7c2-3 4 3 6 0s4 3 4 0', 'M7 2v10M2 7h10'];

/** O que o leitor de tela ouve em cada mês: o que há de novo. */
function novidade(m: number, lido: number) {
  if (m === 0) return 'Saúde, nota 2 de 5: muita coisa ao mesmo tempo';
  if (m === 2) return 'Power up: mentoria com a Bia, quinzenal';
  if (m === OUTUBRO) return 'Saúde, nota 4 de 5: semanas mais leves. Em março era 2';
  if (m === FIM) return 'Promoção: de designer pleno para sênior';
  if (m > 2 && m < OUTUBRO) return `Brain gym: livro sobre apresentações, ${lido === 10 ? 'concluído' : `${lido} de 10 capítulos`}`;
  return 'Nenhuma carta nova';
}

export function Acompanhamento() {
  const [mes, setMes] = useState(4);
  const [sozinha, setSozinha] = useState(false);
  const atual = useRef(4);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const range = useRef<HTMLInputElement>(null);
  const polegar = useRef<HTMLElement>(null);
  const saude = useRef<HTMLDivElement>(null);
  const toque = useRef<{ x: number; mes: number } | null>(null);
  const vai = (m: number) => { atual.current = m; setMes(m); };

  // Com o mouse em cima, o ano anda sozinho. Quem arrasta, toca num mês ou usa o teclado assume o controle,
  // e a animação só volta quando o mouse sai e entra de novo.
  const para = () => { clearTimeout(relogio.current); setSozinha(false); };
  const anda = () => { const m = atual.current === FIM ? 0 : atual.current + 1; vai(m); relogio.current = setTimeout(anda, m === FIM ? 3600 : 1200); };
  const comeca = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.buttons || semMovimento() || range.current?.matches(':focus-visible')) return;
    para(); setSozinha(true); relogio.current = setTimeout(anda, 500);
  };
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)'), pare = () => { clearTimeout(relogio.current); setSozinha(false); };
    mq.addEventListener('change', pare);
    return () => { clearTimeout(relogio.current); mq.removeEventListener('change', pare); };
  }, []);

  // Tocar num mês: alguns navegadores de celular só arrastam, então o toque é resolvido aqui.
  // No celular ele vai para o mês com nome mais perto (alvos de 44 px); arrastar passa por todos.
  const toca = (e: React.MouseEvent<HTMLInputElement>) => {
    const t = toque.current; toque.current = null;
    if (!t || Math.abs(e.clientX - t.x) > 8) return;
    const b = e.currentTarget.getBoundingClientRect(), w = polegar.current!.offsetWidth, estreita = telaEstreita();
    const dist = (m: number) => Math.abs(b.left + w / 2 + (m / FIM) * (b.width - w) - e.clientX);
    const noPegador = dist(t.mes) <= w / 2 && e.clientY < b.top + 50;
    vai(noPegador ? t.mes : MESES.reduce((a, x, i) => ((!estreita || x.marco) && dist(i) < dist(a) ? i : a), 0));
  };

  // em outubro a carta de saúde troca a nota: um pulinho chama a atenção
  const leve = mes >= OUTUBRO, antes = useRef(leve);
  useEffect(() => {
    if (antes.current === leve) return;
    antes.current = leve;
    if (!semMovimento()) saude.current?.animate([{ transform: 'rotate(-1.5deg)' }, { transform: 'rotate(3deg) scale(1.07)' }, { transform: 'rotate(-1.5deg)' }], { duration: 480, easing: 'cubic-bezier(.34,1.4,.64,1)' });
  }, [leve]);

  const lido = LIDO[mes], nota = leve ? 4 : 2, festa = mes === FIM;
  const carta = (i: number) => `carta${mes < RECURSOS[i].entra ? ' fora' : ''}`;
  const vez = (i: number, r: string) => vars({ '--cor': RECURSOS[i].cor, '--r': r });
  return (
    <section className="bloco escuro" id="acompanhamento" aria-labelledby="t-aco">
      <div className="cabeca">
        <h2 id="t-aco">O que mudou desde a última conversa?</h2>
        <p className="corpo">A Coops acompanha a pessoa entre uma conversa e outra: como ela está, o que estuda, o que faz para evoluir e cada conquista.</p>
      </div>
      <ul className="recursos">
        {RECURSOS.map((r) => <li key={r.nome} className={mes >= r.entra ? 'on' : undefined} style={vars({ '--cor': r.cor })}><strong>{r.nome}</strong>{r.diz}</li>)}
      </ul>
      <div className={`tampo ano${sozinha ? ' sozinha' : ''}${festa ? ' festa' : ''}`} style={vars({ '--p': (mes / FIM).toFixed(4) })} onPointerEnter={comeca} onPointerLeave={para} onPointerDown={para} onKeyDown={para}>
        <div className="vezes">
          <div className="vez" style={vez(0, '-1.5deg')}><div ref={saude} className={carta(0)}>
            <span className="k">Saúde · {leve ? 'out' : 'mar'}</span><span className="t">{leve ? 'Semanas mais leves' : 'Muita coisa ao mesmo tempo'}</span>
            <span className="pe"><span className="cinco" role="img" aria-label={`Nota ${nota} de 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= nota ? 'on' : undefined}>{n}</i>)}</span><span className="antes"><span>{leve ? 'Em março: 2' : 'Nota do Davi'}</span>{leve && <b>+2</b>}</span></span>
          </div></div>
          <div className="vez" style={vez(1, '1.2deg')}><div className={carta(1)}><span className="k">Power up · mai</span><span className="t">Mentoria com a Bia</span><span className="pe">Quinzenal</span><Ico className="canto" d={ICONES.conversa} /></div></div>
          <div className="vez" style={vez(2, '-1deg')}><div className={carta(2)}><span className="k">Brain gym · jun</span><span className="t">Livro sobre apresentações</span><span className="pe"><span className="dez" aria-hidden="true"><Casas n={lido} de={10} /></span><span>{lido === 10 ? 'Livro concluído' : `${lido} de 10 capítulos`}</span></span></div></div>
          <div className="vez" style={vez(3, '1.5deg')}><div className={carta(3)}><span className="k">Promoção · dez</span><span className="t">De designer pleno para sênior</span><Garrafa /></div></div>
        </div>
        <div className="caminho">
          <div className="anda" aria-hidden="true"><div><Boneco quem={DAVI} /></div></div>
          <div className="meses">
            <div className="nomes" aria-hidden="true">
              {MESES.map((m, i) => <span key={m.nome} className={i === mes ? 'on' : undefined} data-cor={m.cor ? '' : undefined} data-marco={m.marco ? '' : undefined} style={vars({ '--m': (i / FIM).toFixed(4), ...(m.cor ? { '--cor': m.cor } : {}) })}>{curto(i)}</span>)}
            </div>
            <input ref={range} type="range" min={0} max={FIM} step={1} value={mes} autoComplete="off" aria-label="Mês do ano do Davi" aria-valuetext={`${MESES[mes].nome}. ${novidade(mes, lido)}.`}
              onChange={(e) => { para(); vai(Number(e.target.value)); }} onPointerDown={(e) => { toque.current = { x: e.clientX, mes }; }} onClick={toca} />
            <b className="polegar" ref={polegar} aria-hidden="true">{curto(mes)}</b>
          </div>
        </div>
        <Pista><span className="so-mouse">Deixe o mouse aqui ou arraste</span><span className="so-toque">Arraste pelo ano do Davi</span></Pista>
        {festa && Array.from({ length: 18 }, (_, i) => (
          <svg key={i} className="confete" viewBox="0 0 14 14" aria-hidden="true" style={vars({ left: `${3 + i * 5.3}%`, stroke: `var(${CORES[i % 5]})`, '--d': `${((i * 7) % 18) * 45 + 500}ms`, '--g': `${i % 2 ? 200 : -160}deg` })}><path d={TRACOS[i % 4]} /></svg>
        ))}
      </div>
    </section>
  );
}
