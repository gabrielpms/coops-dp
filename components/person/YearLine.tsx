'use client';
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type SyntheticEvent } from 'react';
import { EmptyBox } from '@/components/ds/EmptyState';
import { InfoTip } from '@/components/ds/InfoTip';
import { SIGNAL_ICONS } from '@/components/ds/icons/SignalIcons';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import { MONTHS_LONG, firstName } from '@/lib/format';
import type { YearItem, YearKind, YearLine as Year } from '@/lib/yearLine';

/** `deck` é o endereço depois do perfil; sem ele, o assunto mora no próprio perfil (Power ups). */
const KINDS: Record<YearKind, { name: string; color: string; deck?: string; go: string }> = {
  SAUDE: { name: 'Saúde', color: 'var(--deck-saude)', deck: 'saude', go: 'abrir o deck' },
  POWERUP: { name: 'Power ups', color: 'var(--deck-agente)', go: 'ir para a seção, acima nesta página' },
  ESTUDO: { name: 'Brain gym', color: 'var(--deck-brain)', deck: 'brain-gym', go: 'abrir o deck' },
  PROMOCAO: { name: 'Promoções', color: 'var(--deck-promocao)', deck: 'eventos', go: 'abrir o deck de Registros' },
};
const STEP = { ENTRADA: 'Entrou em ', CONCLUSAO: 'Concluiu em ' } as const;
const css = (v: Record<`--${string}`, string | number>) => v as CSSProperties;
const monthName = (day: string) => MONTHS_LONG[Number(day.slice(5, 7)) - 1];
const monthShort = (day: string) => monthName(day).slice(0, 3);
const dayShort = (day: string) => `${Number(day.slice(8))} ${monthShort(day)}`;
const when = (x: YearItem) => (x.step ? STEP[x.step] : '') + dayShort(x.day);
const Arrow = ({ up }: { up?: boolean }) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={up ? 'M12 19V5M6 11l6-6 6 6' : 'M5 12h14M13 6l6 6-6 6'} /></svg>;

/**
 * Faixa de meses: escolhe um ponto no tempo arrastando, tocando ou pelo teclado. Não conhece os assuntos: recebe as cores dos pontos de cada mês.
 * O ponteiro é tratado na faixa, e não no `input`, porque alguns celulares só arrastam o pegador.
 */
function MonthStrip({ months, dots, mark, value, label, valueText, onChange }: { months: string[]; dots: string[][]; /** mês marcado com o balão; dele até o fim, a linha é mais grossa */ mark: number; value: number; label: string; valueText: string; onChange: (i: number) => void }) {
  const input = useRef<HTMLInputElement>(null), press = useRef<{ x: number; drag: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  const pick = (e: PointerEvent<HTMLDivElement>) => { const b = e.currentTarget.getBoundingClientRect(); onChange(Math.max(0, Math.min(months.length - 1, Math.floor(((e.clientX - b.left) / b.width) * months.length)))); };
  // o foco dado por código a um range conta como foco de teclado: depois do clique, o contorno só aparece quando uma tecla é usada
  const semPonteiro = (e: SyntheticEvent<HTMLDivElement>) => { delete e.currentTarget.dataset.ponteiro; };
  const end = () => { press.current = null; setDragging(false); };
  return (
    <div className="yl-meses" data-mark={mark >= 0 || undefined} data-drag={dragging || undefined} style={css({ '--i': value })}
      onPointerDown={(e) => { if (e.button || !e.isPrimary) return; e.currentTarget.dataset.ponteiro = ''; press.current = { x: e.clientX, drag: false }; e.currentTarget.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') pick(e); }}
      onPointerMove={(e) => { const p = press.current; if (!p || !e.isPrimary) return; if (!p.drag && Math.abs(e.clientX - p.x) > 6) { p.drag = true; setDragging(true); } if (p.drag) pick(e); }}
      onPointerUp={(e) => { if (!press.current || !e.isPrimary) return; pick(e); end(); }}
      onKeyDown={semPonteiro} onBlur={semPonteiro}
      onPointerCancel={end /* a página rolou: o mês não muda */}
      onClick={() => input.current?.focus({ preventScroll: true }) /* no click, e não no pointerup: depois dele o navegador ainda tira o foco */}>
      <div className="yl-janela" /><div className="yl-fio" />{mark >= 0 && <div className="yl-desde" style={css({ '--de': mark })} />}
      {months.map((m, n) => (
        <div key={m} className="yl-mes" data-on={n === value || undefined} aria-hidden="true" style={css({ '--m': n })}>
          <div className="yl-pontos">{dots[n].map((c) => <i key={c} style={css({ '--cor': c })} />)}</div>
          <span className="yl-sigla">{monthShort(m)}</span>{n === mark && <span className="yl-fala">{SIGNAL_ICONS.CHECKIN}</span>}
        </div>
      ))}
      <input ref={input} type="range" min={0} max={months.length - 1} step={1} value={value} aria-label={label} aria-valuetext={valueText} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

/** Um assunto: o fato mais recente até o mês escolhido. `inMonth` são os fatos daquele mês, do mais novo ao mais antigo. */
function Fact({ kind, base, last, inMonth, month, none, open, onToggle }: { kind: YearKind; base: string; last?: YearItem; inMonth: YearItem[]; month: string; none: string; open: boolean; onToggle: () => void }) {
  const { name, color, deck, go } = KINDS[kind], many = inMonth.length > 1;
  const box = useRef<HTMLLIElement>(null), button = useRef<HTMLButtonElement>(null), refocus = useRef(false);
  const [cut, setCut] = useState(false);
  // Mede como se o botão não existisse: ele só fica se algum texto não couber. Mede de novo quando a largura muda ou a fonte carrega.
  useLayoutEffect(() => {
    const li = box.current;
    if (!li || open || many || !last) return;
    let live = true;
    const measure = () => {
      if (!live) return;
      const b = button.current;
      if (b) b.style.position = 'absolute';
      setCut([...li.querySelectorAll('.yl-fecha')].some((e) => e.scrollHeight > e.clientHeight + 2));
      if (b) b.style.position = '';
    };
    measure(); document.fonts?.ready.then(measure);
    const watch = new ResizeObserver(measure); watch.observe(li);
    return () => { live = false; watch.disconnect(); };
  }, [last, many, open]);
  // o botão muda de lugar ao abrir e fechar, e o foco vai com ele
  useLayoutEffect(() => { if (refocus.current) { refocus.current = false; button.current?.focus({ preventScroll: true }); } }, [open]);

  const text = open ? 'Ver menos' : many ? `Ver os ${inMonth.length}` : 'Ver tudo';
  const more = last && (open || many || cut) && <button ref={button} type="button" className="yl-mais" aria-expanded={open} aria-label={`${text}: ${name}, ${monthName(month)}`} onClick={() => { refocus.current = true; onToggle(); }}>{text}</button>;
  const fold = open ? '' : ' yl-fecha';
  const fact = (x: YearItem, foot?: typeof more) => <><div className={`yl-tit${fold}`}>{x.title}</div>{(x.detail || foot) && <div className="yl-pe">{x.detail && <div className={`yl-det${fold}`}>{x.detail}</div>}{foot}</div>}</>;
  const up = (e: MouseEvent) => {
    const to = document.getElementById('power-ups');
    if (!to || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); to.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); to.focus({ preventScroll: true });
  };
  const title = { className: 'yl-nome', 'aria-label': `${name}: ${go}`, children: <><i aria-hidden="true" />{name}<Arrow up={!deck} /></> };
  return (
    <li ref={box} className="yl-fato" data-kind={kind} data-novo={inMonth.length > 0 || undefined} style={css({ '--cor': color })}>
      <div className="yl-topo">
        {deck ? <CoopsLink href={`${base}/${deck}`} {...title} /> : <a href="#power-ups" data-sobe onClick={up} {...title} />}
        {last && <span className="yl-data">{inMonth.length > 0 && <span className="yl-so-leitor">Neste mês: </span>}{when(last)}</span>}
      </div>
      <div key={last ? `${last.id}${inMonth.length > 0}` : 'nada'} className="yl-corpo">
        {!last ? <span className="yl-nada">{none}</span> : !open ? fact(last, more) : <>
          {fact(last)}
          {inMonth.slice(1).map((x) => <div key={x.id} className="yl-outro"><span className="yl-data">{when(x)}</span>{fact(x)}</div>)}
          <div className="yl-pe">{more}</div>
        </>}
      </div>
    </li>
  );
}

/** Seção "Linha do tempo" do perfil: os últimos 12 meses da pessoa em quatro assuntos. O servidor já tira a saúde de `year` para quem não pode vê-la. */
export function YearLine({ year, name, isOwn, base }: { year: Year; name: string; isOwn: boolean; /** endereço do perfil, para os decks */ base: string }) {
  const { months, kinds, items, lastCheckin } = year, id = useId();
  const [at, setAt] = useState(months.length - 1), [open, setOpen] = useState<YearKind | null>(null);
  const go = (n: number) => { if (n !== at) { setAt(n); setOpen(null); } };
  const month = months[at], inMonth = (kind: YearKind, m: string) => items.filter((x) => x.kind === kind && x.day.startsWith(m)).reverse();
  const mark = lastCheckin ? months.indexOf(lastCheckin.slice(0, 7)) : -1, empty = !items.length;
  const news = kinds.map((k) => inMonth(k, month)).filter((l) => l.length).map((l) => `${KINDS[l[0].kind].name}: ${l[0].title}${l.length > 1 ? ` e mais ${l.length - 1}` : ''}.`);
  const valueText = [`${monthName(month)} de ${month.slice(0, 4)}.`, mark === at && `Última conversa em ${Number(lastCheckin!.slice(8))} de ${monthName(lastCheckin!)}.`, ...(news.length ? news : ['Nada novo neste mês.'])].filter(Boolean).join(' ');
  return (
    <section className="yl" aria-labelledby={id}>
      <div className="yl-head">
        <h2><span id={id}>Linha do tempo</span><InfoTip label="O que a linha do tempo mostra">Os últimos 12 meses.{!empty && ' Arraste ou toque num mês para ver o que havia de mais recente até ali.'}{!empty && mark >= 0 && ' O trecho lilás vai da última conversa até hoje.'}</InfoTip></h2>
        {!empty && mark >= 0 && <span className="yl-last">{SIGNAL_ICONS.CHECKIN}Última conversa em {dayShort(lastCheckin!)}</span>}
      </div>
      {empty ? (
        <EmptyBox line>{isOwn ? 'Seus check-ins de saúde, power ups, estudos e promoções aparecem aqui, mês a mês.' : `${kinds.includes('SAUDE') ? 'Os check-ins de saúde, os power ups' : 'Os power ups'}, os estudos e as promoções de ${firstName(name)} aparecem aqui, mês a mês.`}</EmptyBox>
      ) : (
        <div className="yl-box">
          <MonthStrip months={months} dots={months.map((m) => kinds.filter((k) => inMonth(k, m).length).map((k) => KINDS[k].color))} mark={mark} value={at} label="Mês da linha do tempo" valueText={valueText} onChange={go} />
          <ul className="yl-fatos" style={css({ '--n': kinds.length })}>
            {kinds.map((k) => <Fact key={k} kind={k} base={base} last={items.findLast((x) => x.kind === k && x.day.slice(0, 7) <= month)} inMonth={inMonth(k, month)} month={month} none={at ? `Nada registrado desde ${monthName(months[0])}` : `Nada registrado em ${monthName(months[0])}`} open={open === k} onToggle={() => setOpen(open === k ? null : k)} />)}
          </ul>
        </div>
      )}
    </section>
  );
}
