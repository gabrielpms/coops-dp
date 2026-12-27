'use client';
import { useEffect, useRef, useState } from 'react';
import { useCena, type Reacao, type Vivo } from '../avatar/AvatarVivo';
import { DAVI, TIME } from './data';
import { acende, anima, Cara, emLinha, semMovimento, vars } from './pecas';

const MESES = ['Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const FIM = MESES.length - 1;
/** Mês em que algo novo acontece e a cor do ponto dele. */
const PONTO: Record<number, string> = { 0: 'saude', 2: 'agente', 3: 'brain', 7: 'saude', 9: 'promocao' };
/** Meses com nome na tela estreita. */
const MARCOS = [0, 2, 4, 7, 9];
const CAPITULOS = [0, 0, 0, 3, 6, 8, 10, 10, 10, 10];
/** A carta em destaque e a cara do Davi em cada mês. */
const NOVO = [0, 0, 1, 2, 2, 2, 2, 0, 0, 3];
const SENTE: Reacao[] = ['Cansado', 'Cansado', 'Conversa', 'Estudo', 'Estudo', 'Estudo', 'Estudo', 'Oi', 'Oi', 'Habilidade'];
const RECURSOS: { nome: string; cor: string; desde: number; diz: string; fato: (m: number) => [quando: string, texto: string] }[] = [
  { nome: 'Saúde', cor: 'saude', desde: 0, diz: 'Como a pessoa está no trabalho, a cada ciclo.', fato: (m) => (m < 7 ? ['Março', 'Nota 2: muita coisa\nao mesmo tempo'] : ['Outubro', 'Nota 4: semanas\nmais leves']) },
  { nome: 'Power ups', cor: 'agente', desde: 2, diz: 'Mentoria, curso ou projeto paralelo para evoluir.', fato: () => ['Maio', 'Mentoria com a Bia,\na cada 15 dias'] },
  { nome: 'Brain gym', cor: 'brain', desde: 3, diz: 'O que ela estuda e quanto já avançou.', fato: (m) => [MESES[Math.max(3, Math.min(m, 6))], `Livro: ${CAPITULOS[m] < 10 ? `${CAPITULOS[m]} de 10` : 'os 10'}\ncapítulos lidos`] },
  { nome: 'Promoções', cor: 'promocao', desde: 9, diz: 'Cada passo na carreira, com\u00a0a\u00a0história de\u00a0como chegou\u00a0lá.', fato: () => ['Dezembro', 'De designer pleno\npara sênior'] },
];

export function Acompanhamento() {
  const [mes, setMes] = useState(4);
  const [usou, setUsou] = useState(false);
  const [festa, setFesta] = useState(0); // número da festa; 0 = sem confete
  const agora = useRef(mes), toque = useRef<{ x: number; mes: number } | null>(null), relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const secao = useRef<HTMLElement>(null), trilha = useRef<HTMLInputElement>(null), davi = useRef<Vivo>(null), lista = useRef<HTMLUListElement>(null);
  const cena = useCena(secao);

  const vai = (m: number) => {
    const antes = agora.current;
    if (m === antes) return;
    agora.current = m; setMes(m);
    if (NOVO[antes] !== NOVO[m]) {
      anima(lista.current?.children[NOVO[m]], [{ transform: 'none' }, { transform: 'translateY(-10px)' }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.34,1.4,.64,1)' });
      davi.current?.impulso(-24, m > antes ? 26 : -26);
    }
    setFesta((f) => (m === FIM && !semMovimento() ? f + 1 : 0));
  };
  const para = () => clearTimeout(relogio.current);
  const anda = () => {
    if (document.hidden) { relogio.current = setTimeout(anda, 1200); return; }
    const m = agora.current === FIM ? 0 : agora.current + 1; // depois de dezembro, o ano recomeça
    vai(m); relogio.current = setTimeout(anda, m === FIM ? 3600 : 1200);
  };
  useEffect(() => {
    const mm = matchMedia('(prefers-reduced-motion: reduce)'), pare = () => clearTimeout(relogio.current);
    mm.addEventListener('change', pare);
    return () => { mm.removeEventListener('change', pare); pare(); };
  }, []);

  return (
    <section className="bloco papel" id="acompanhamento" aria-labelledby="t-ano" ref={secao}><div className="largura">
      <h2 id="t-ano">O que mudou desde a última conversa?</h2>
      <p className="apoio">A Coops acompanha a pessoa entre uma conversa e outra, até a próxima conquista.</p>
      <div className="ano" onPointerLeave={para} onPointerDown={para} onKeyDown={() => { para(); setUsou(true); }}
        onPointerEnter={(e) => { if (e.pointerType !== 'mouse' || e.buttons || semMovimento() || trilha.current?.matches(':focus-visible')) return; para(); relogio.current = setTimeout(() => { setUsou(true); anda(); }, 500); }}>
        <div className={`trilha${usou ? ' usou' : ''}`} style={vars({ '--p': mes / FIM })}>
          <input ref={trilha} type="range" min={0} max={FIM} step={1} value={mes} autoComplete="off" aria-label="Mês do ano do Davi"
            aria-valuetext={`${MESES[mes]}. ${RECURSOS[NOVO[mes]].nome}: ${emLinha(RECURSOS[NOVO[mes]].fato(mes)[1])}.`}
            onChange={(e) => { para(); setUsou(true); vai(Number(e.target.value)); }}
            onPointerDown={(e) => { toque.current = { x: e.clientX, mes: agora.current }; }}
            onClick={(e) => {
              // tocar num mês: alguns celulares só arrastam o pegador, então o toque é resolvido aqui. Na tela estreita vai ao mês com nome mais perto
              const t = toque.current; toque.current = null;
              if (!t || Math.abs(e.clientX - t.x) > 8) return;
              const b = e.currentTarget.getBoundingClientRect(), w = davi.current?.el?.offsetWidth ?? 0, d = (m: number) => Math.abs(b.left + w / 2 + (m / FIM) * (b.width - w) - e.clientX);
              setUsou(true);
              vai(d(t.mes) <= w / 2 && e.clientY < b.top + w ? t.mes : (innerWidth <= 600 ? MARCOS : MESES.map((_, i) => i)).reduce((a, m) => (d(m) < d(a) ? m : a)));
            }} />
          <Cara ref={davi} p={DAVI} cena={cena} reacao={SENTE[mes]} />
          <p className="convida" aria-hidden="true">Arraste o Davi pelo ano</p>
          {MESES.map((n, i) => <span key={n} className={`mes${i === mes ? ' on' : ''}`} aria-hidden="true" data-marco={MARCOS.includes(i) || undefined} style={vars({ '--m': i / FIM, ...(PONTO[i] && { '--ponto': `var(--deck-${PONTO[i]})`, '--f-ponto': `url(#f-deck-${PONTO[i]})` }) })}>{n.slice(0, 3).toLowerCase()}</span>)}
        </div>
        <ul className="recursos" ref={lista}>
          {RECURSOS.map((r, i) => {
            const falta = mes < r.desde, [quando, texto] = falta ? ['Mais adiante no ano', ''] : r.fato(mes);
            return (
              <li key={r.nome} className={`reg${falta ? ' falta' : ''}${i === NOVO[mes] ? ' novo' : ''}`} style={vars(acende(`var(--deck-${r.cor})`))}>
                <b className="nome">{r.nome}</b><span className="diz">{r.diz}</span><span className="fato"><small>{quando}</small><span className="txt">{texto}</span></span>
              </li>
            );
          })}
        </ul>
        {festa > 0 && Array.from({ length: 16 }, (_, i) => (
          <i key={`${festa}-${i}`} className="confete" aria-hidden="true" style={vars({ left: `${100 - ((i * 7) % 31)}%`, marginLeft: -12, ...acende(TIME[i % 5].cor), '--d': `${(i % 6) * 70}ms`, '--g': `${i % 2 ? 300 : -260}deg` })} />
        ))}
      </div>
    </div></section>
  );
}
