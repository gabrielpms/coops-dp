'use client';
import { Fragment, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { ButtonLink } from '@/components/ds/Button';
import { DetailMark } from '@/components/ds/icons/DetailMark';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { SIGNAL_ICONS } from '@/components/ds/icons/SignalIcons';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import { MONTHS_LONG, firstName, plural } from '@/lib/format';
import type { YearItem, YearKind, YearLine } from '@/lib/yearLine';

/** `deck` é o endereço depois do perfil; Power ups não tem deck: mora no próprio perfil. */
const KINDS: Record<YearKind, { color: string; deck?: string; go: string }> = {
  SAUDE: { color: 'var(--deck-saude)', deck: 'saude', go: 'Abrir Saúde' },
  POWERUP: { color: 'var(--deck-agente)', go: 'Ir para Power ups' },
  ESTUDO: { color: 'var(--deck-brain)', deck: 'brain-gym', go: 'Abrir Brain gym' },
  PROMOCAO: { color: 'var(--deck-promocao)', deck: 'eventos', go: 'Abrir Registros' },
};
const STEP = { ENTRADA: 'Entrou', CONCLUSAO: 'Concluiu' } as const;
const SPOKEN = { PROMOCAO: 'promoção', POWERUP: 'power up', ESTUDO: 'estudo' } as const;
const month = (day: string) => MONTHS_LONG[Number(day.slice(5, 7)) - 1];
const dayShort = (day: string) => `${Number(day.slice(8))} ${month(day).slice(0, 3)}`;
const daySpoken = (day: string) => `${Number(day.slice(8))} de ${month(day)}`;
const join = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);
const since = (days: number) => (days === 0 ? 'Conversa hoje' : days === 1 ? 'Conversa ontem' : days > 365 ? 'Conversa há mais de um ano' : `Conversa há ${days} dias`);
const Go = () => <svg className="yt-go" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const Lock = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;

function Row({ x, before, whoSees, base, onPowerUps }: { x: YearItem; /** de antes da conversa: sem destaque */ before: boolean; whoSees: string; base: string; onPowerUps: (e: MouseEvent) => void }) {
  const { color, deck, go } = KINDS[x.kind], health = x.kind === 'SAUDE';
  const detail = health ? whoSees : [x.step && STEP[x.step], x.detail].filter(Boolean).join(' · ');
  const link = { className: 'yt-row', 'data-kind': x.kind, 'data-antes': before || undefined, 'aria-label': `${daySpoken(x.day)}: ${x.title}. ${detail ? `${detail}. ` : ''}${go}` };
  const inside = <>
    <span>{dayShort(x.day)}</span><span className="yt-ic" style={{ '--cor': color } as CSSProperties}>{SIGNAL_ICONS[x.kind]}</span>
    <span className="yt-tx"><b>{x.title}</b>{detail && <small>{health && <Lock />}{detail.replace('% hoje', '%\u00a0hoje')}</small>}</span><Go />
  </>;
  return <li>{deck ? <CoopsLink href={`${base}/${deck}`} {...link}>{inside}</CoopsLink> : <a href="#power-ups" onClick={onPowerUps} {...link}>{inside}</a>}</li>;
}

function Talk({ talk, base }: { talk: NonNullable<YearLine['talk']>; base: string }) {
  const n = (q: number, a: string, b: string) => (q ? [`${q} ${plural(q, a, b)}`] : []);
  const open = [...n(talk.combinados, 'combinado', 'combinados'), ...n(talk.pedidos, 'pedido', 'pedidos')].join(' e ');
  const year = talk.days > 330 && talk.day.slice(0, 4); // perto de um ano, o mesmo mês confunde
  return (
    <li className="yt-sep">
      <CoopsLink className="yt-talk" href={`${base}/eventos`} aria-label={`${daySpoken(talk.day)}${year ? ` de ${year}` : ''}: última conversa. ${open ? `${open} em aberto. ` : ''}Abrir Registros`}>
        <span>{dayShort(talk.day)}{year && <><br />{year}</>}</span>{SIGNAL_ICONS.CHECKIN}<span><b>Última conversa</b>{open && <small>{open} em aberto</small>}</span><Go />
      </CoopsLink>
    </li>
  );
}

/**
 * O ano da pessoa no hero do perfil: a etiqueta com a última conversa e, ao tocar, a carta em foco com os últimos 12 meses.
 * Etiqueta, título e frase seguem `news`, nunca a saúde. O servidor já tira a saúde de `year` para quem não pode vê-la.
 */
export function YearTag({ year, name, isOwn, leader, base }: { year: YearLine; name: string; isOwn: boolean; /** quem, além da pessoa, vê a saúde dela */ leader: string | null; /** endereço do perfil, para os decks */ base: string }) {
  const { items, talk, news } = year, fn = firstName(name), empty = !items.length;
  const tag = useRef<HTMLButtonElement>(null), toPowerUps = useRef(false);
  const [origin, setOrigin] = useState<DOMRect | null>(null);
  // depois de a carta sair e devolver o foco à etiqueta, a linha de power up leva à seção do perfil
  useEffect(() => {
    if (origin || !toPowerUps.current) return;
    toPowerUps.current = false;
    const to = document.getElementById('power-ups');
    to?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); to?.focus({ preventScroll: true });
  }, [origin]);
  if (isOwn && empty && !talk) return null;

  const text = isOwn ? 'Meu ano' : talk ? since(talk.days) : 'Nenhuma conversa ainda', icons = isOwn ? [] : news;
  const title = isOwn ? 'Meu ano' : news.length ? 'O que mudou desde a conversa' : `O ano de ${fn}`;
  const later = 'Depois do primeiro check-in, o que mudar fica no topo.';
  const message = isOwn ? empty && 'Seus power ups, estudos, promoções e check-ins de saúde aparecem aqui, do mais novo ao mais antigo.'
    : !talk ? (empty ? `Power ups, estudos e promoções de ${fn} aparecem aqui. ${later}` : later)
    : !news.length && 'Nada novo em power ups, estudos e promoções desde a conversa.';
  const whoSees = !isOwn ? `Só ${fn} e você veem` : leader ? `Só você e ${leader} veem` : 'Só você vê';
  const closed = () => { setOrigin(null); tag.current?.focus({ preventScroll: true }); };
  // o Fechar passa pelo overlay do FocusCard, para a carta voltar à etiqueta com a animação
  const close = () => { const ov = document.querySelector<HTMLButtonElement>('button.coops-overlay'); if (ov) ov.click(); else closed(); };
  const powerUps = (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); toPowerUps.current = true; close(); };
  const row = (x: YearItem) => <Row key={x.id} x={x} before={!isOwn && !!talk && !x.isNew} whoSees={whoSees} base={base} onPowerUps={powerUps} />;
  return (
    <>
      <button ref={tag} type="button" className="yt" aria-haspopup="dialog" aria-label={icons.length ? `${text}. Desde então: ${join(icons.map((k) => SPOKEN[k]))}` : undefined} onClick={(e) => setOrigin(e.currentTarget.getBoundingClientRect())}>
        <span>{text}</span>{icons.length > 0 && <span className="yt-news">{icons.map((k) => <Fragment key={k}>{SIGNAL_ICONS[k]}</Fragment>)}</span>}<DetailMark />
      </button>
      {/* fora do hero: dentro dele, a carta herdaria o texto centralizado e manteria o hover ligado */}
      {origin && createPortal(
        <FocusCard origin={origin} bg="var(--paper)" ariaLabel={title} onClose={closed}>
          <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
            <div className="yt-top"><div><span>{!isOwn && `${name.toUpperCase()} · `}ÚLTIMOS 12 MESES</span><h2>{title}</h2></div><FocusClose onClick={close} /></div>
            {message && <p className="yt-msg">{message}</p>}
            {(!empty || talk) && <ol className="yt-list">{items.filter((x) => x.isNew).map(row)}{talk && <Talk talk={talk} base={base} />}{items.filter((x) => !x.isNew).map(row)}</ol>}
            {!isOwn && <div className="coops-fx-foot yt-foot"><ButtonLink variant="dark" size="md" href={`${base}/eventos?novo=${talk ? '1' : 'checkin'}`}>{talk ? '+ Novo registro' : 'Fazer o primeiro check-in'}</ButtonLink></div>}
          </div>
        </FocusCard>, document.body)}
    </>
  );
}
