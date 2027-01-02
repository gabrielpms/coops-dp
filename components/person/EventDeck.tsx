'use client';
import { Input, TextArea } from '@/components/ds/Field';
import { Button } from '@/components/ds/Button';
import { useEffect, useId, useRef, useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '../wizard/useDeckDraft';
import { Err, Help, SummaryRow, Title } from '../wizard/parts';
import { label } from '../ds/tokens';
import { RadioPills } from '../ds/RadioPills';
import { CHECKIN_LIST_MAX, EVENT_TYPE_LABEL } from '@/lib/validation';
import type { Estado, ItemAberto, Lista, Retomada } from '@/lib/checkin';
import { MONTHS_LONG } from '@/lib/format';
import { request } from '@/components/net/request';
import { todayIso } from './todayIso';

export type EventKind = 'CHECKIN' | 'FEEDBACK' | 'PROMOCAO' | 'MERITO' | 'MUDANCA_TIME';
export type EventForm = { title: string; body: string; pedidos: string[]; radar: string[]; combinados: string[]; proximo: string[]; autor: string; anexos: string[]; de: string; para: string; msg: string;
  /** o que foi marcado na carta de retomada, preso ao check-in de onde os itens vieram */ retoma: { eventId: string; marcas: Record<string, Estado> } | null };
export type EventDraft = Draft<EventForm>;
const empty: EventForm = { title: '', body: '', pedidos: [], radar: [], combinados: [], proximo: [], autor: '', anexos: [], de: '', para: '', msg: '', retoma: null };
const LASTS: Record<EventKind, number> = { CHECKIN: 6, FEEDBACK: 4, PROMOCAO: 4, MERITO: 3, MUDANCA_TIME: 4 };
/** Como cada item retomado aparece, no deck e na carta em foco. */
export const ESTADO_LABEL: Record<Estado, string> = { CONTINUA: 'Continua', FEITO: 'Feito', NAO_VALE: 'Não vale mais' };
const ESTADOS = (['CONTINUA', 'FEITO', 'NAO_VALE'] as const).map((e) => [e, ESTADO_LABEL[e]] as const);
/** As listas do check-in e a carta de cada uma, na ordem do deck. */
const LISTAS = [['pedidos', 'ped'], ['radar', 'rad'], ['combinados', 'comb'], ['proximo', 'prox']] as const;
const itemKey = (it: Pick<ItemAberto, 'lista' | 'i'>) => `${it.lista}:${it.i}`;
const longDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${d} de ${MONTHS_LONG[m - 1]} de ${y}`; };
const dayMonth = (iso: string) => { const [, m, d] = iso.split('-').map(Number); return `${d} de ${MONTHS_LONG[m - 1]}`; };
const row = { borderRadius: 'var(--r-12)', border: '1.5px solid var(--ink-900)', background: 'var(--paper)' } as const;

/** Um item em aberto do último check-in, com as três opções embaixo do texto. */
function ItemRetomado({ item, estado, onChange }: { item: ItemAberto; estado: Estado; onChange: (e: Estado) => void }) {
  const id = useId();
  return (
    <div style={{ ...row, display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', padding: 'var(--sp-12)' }}>
      <span id={id} style={{ fontSize: 'var(--fs-15)', lineHeight: 1.4, overflowWrap: 'anywhere' }}>{item.texto}</span>
      <span id={`${id}-desde`} style={{ fontSize: 'var(--fs-13)' }}>desde {dayMonth(item.desde)}</span>
      <RadioPills options={ESTADOS} value={estado} onChange={onChange} labelledBy={id} describedBy={`${id}-desde`} />
    </div>
  );
}
/** O que segue em aberto, no topo das cartas de pedidos e de combinados: só leitura. */
function Continuam({ itens }: { itens: string[] }) {
  if (!itens.length) return null;
  return (<>
    <span style={label(11)}>CONTINUAM · {itens.length}</span>
    {itens.map((t, i) => <div key={i} style={{ ...row, display: 'flex', alignItems: 'center', gap: 'var(--sp-8)', minHeight: 44, boxSizing: 'border-box', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', padding: '8px 12px' }}><span style={{ ...label(11), fontWeight: 700 }}>{i + 1}</span><span style={{ flex: 1, minWidth: 0, fontSize: 'var(--fs-14)', lineHeight: 1.4, overflowWrap: 'anywhere' }}>{t}</span></div>)}
  </>);
}

/**
 * Foco na caixa do limite. O deck anima a altura até a carta caber: a rolagem espera ele chegar, senão a caixa termina abaixo da borda.
 * Confere a altura a cada quadro, e não por tempo, para valer também com a página lenta. Se a pessoa rolar, tocar ou digitar antes, quem manda é ela.
 */
const focaLimite = (el: HTMLElement) => {
  el.focus({ preventScroll: true });
  const carta = el.closest('.coops-wz-card'), deck = carta?.parentElement, gestos = ['wheel', 'touchmove', 'pointerdown', 'keydown'];
  let quadro = 0, antes = -1, total = 0;
  const para = () => { cancelAnimationFrame(quadro); gestos.forEach((g) => window.removeEventListener(g, para, true)); };
  const olha = () => {
    const h = deck?.getBoundingClientRect().height ?? 0, cabe = !carta || carta.scrollHeight - carta.clientHeight <= 8; // a borda da carta sempre passa 4 px
    if ((cabe && h === antes) || ++total > 90) { para(); el.scrollIntoView({ block: 'center' }); return; }
    antes = h;
    quadro = requestAnimationFrame(olha);
  };
  gestos.forEach((g) => window.addEventListener(g, para, { capture: true, passive: true }));
  quadro = requestAnimationFrame(olha);
  return para;
};
/** `from`: quantos itens já aparecem acima, para a numeração seguir. `max`: ao chegar nele, a caixa do limite (`limitId`) toma o lugar do campo. */
function ListEditor({ items, onChange, aria, ph, from = 0, max = Infinity, limitId }: { items: string[]; onChange: (v: string[]) => void; aria: string; ph: string; from?: number; max?: number; limitId?: string }) {
  const [v, setV] = useState('');
  const full = items.length >= max, extra = items.length - max, itens = from ? 'itens novos' : 'itens';
  const limit = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null), was = useRef(full);
  // o campo e a caixa trocam de lugar: o foco vai junto
  useEffect(() => { if (was.current === full) return; was.current = full; if (full && limit.current) return focaLimite(limit.current); field.current?.focus(); }, [full]);
  const add = () => { const t = v.trim(); if (t) { onChange([...items, t]); setV(''); } };
  return (<>
    {items.map((it, i) => <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-8)', borderRadius: 'var(--r-12)', border: '1.5px solid var(--ink-900)', background: 'var(--paper)', padding: '6px 6px 6px 12px' }}><span style={{ ...label(11), fontWeight: 700 }}>{from + i + 1}</span><span style={{ flex: 1, minWidth: 0, fontSize: 'var(--fs-14)', overflowWrap: 'anywhere' }}>{it}</span><button type="button" aria-label={`Remover ${it}`} onClick={() => onChange(items.filter((_, j) => j !== i))} style={{ width: 44, height: 44, border: 0, background: 'transparent', cursor: 'pointer' }}>✕</button></div>)}
    {full ? <div ref={limit} id={limitId} tabIndex={-1} role="status" style={{ border: '1.5px dashed var(--ink-900)', borderRadius: 'var(--r-12)', padding: 'var(--sp-12)', fontSize: 'var(--fs-14)', fontWeight: 600, lineHeight: 1.4 }}>{extra > 0 ? `Esta lista tem ${items.length} ${itens}, e o limite é ${max}. Remova ${extra} para registrar.` : `Esta lista chegou a ${max} ${itens}, o limite. Para incluir outro, remova um.`}</div>
      : <form onSubmit={(e) => { e.preventDefault(); add(); }} style={{ display: 'flex', gap: 'var(--sp-8)' }}><Input ref={field} type="text" aria-label={aria} placeholder={ph} value={v} onChange={(e) => setV(e.target.value)} style={{ flex: '1 1 auto' }} /><Button variant="dark" type="submit">+ Adicionar</Button></form>}
  </>);
}

export function EventDeck({ personId, personName, kind, retomada: aberta = null, draft, onDraftChange, onChangeType, onClose, onSaved, onStale, refreshing }: {
  personId: string; personName: string; kind: EventKind; draft: EventDraft | null;
  /** o que o último check-in deixou em aberto */ retomada?: Retomada | null; /** saiu um check-in novo: a página busca os itens atuais */ onStale?: () => void; /** a busca está a caminho */ refreshing?: boolean;
  onDraftChange: (d: EventDraft | null) => void; onChangeType: () => void; onClose: () => void; onSaved: () => void;
}) {
  const retomada = kind === 'CHECKIN' ? aberta : null;
  const TEMA = retomada ? 1 : 0; // a carta de retomada, quando existe, vem antes da do tema
  const LAST = LASTS[kind] + TEMA;
  const semMarcas = retomada && { eventId: retomada.eventId, marcas: {} };
  // As marcações valem só para o check-in em que foram feitas. Se ele mudou, o resto do rascunho fica e o deck abre no começo.
  const [start] = useState<EventDraft | null>(() => {
    const de = draft?.form.retoma?.eventId;
    if (!draft || de === retomada?.eventId) return draft;
    return { form: { ...draft.form, retoma: semMarcas }, step: retomada ? 0 : Math.max(0, draft.step - 1) };
  });
  const d = useDeckDraft<EventForm>({ scope: `event:${kind}`, entityId: personId, empty: { ...empty, retoma: semMarcas }, draft: start, last: LAST, onDraftChange });
  const { form, set } = d;
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [stale, setStale] = useState<string | null>(null);
  const topRef = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (stale) topRef.current?.scrollIntoView({ block: 'center' }); }, [stale]);
  const marcas = retomada && form.retoma?.eventId === retomada.eventId ? form.retoma.marcas : {};
  const estadoDe = (it: ItemAberto): Estado => marcas[itemKey(it)] ?? 'CONTINUA';
  const marcar = (it: ItemAberto, e: Estado) => { if (retomada) set({ retoma: { eventId: retomada.eventId, marcas: { ...marcas, [itemKey(it)]: e } } }); };
  const abertos = (lista: Lista) => retomada?.itens.filter((it) => it.lista === lista) ?? [];
  const continuam = (lista: Lista) => abertos(lista).filter((it) => estadoDe(it) === 'CONTINUA').map((it) => it.texto);
  const conta = (lista: Lista, novos: number) => { const n = continuam(lista).length; return n ? `${n + novos} · ${n} ${n === 1 ? 'continua' : 'continuam'}, ${novos} ${novos === 1 ? 'novo' : 'novos'}` : `${novos}`; };
  const date = todayIso();
  const lbl = EVENT_TYPE_LABEL[kind];
  const TAG = `DECK DE REGISTROS · NOVO REGISTRO · ${lbl.toUpperCase()}`;

  // rascunho antigo com lista acima do limite: "Registrar" volta a ela, com o foco na caixa que explica
  const [over, setOver] = useState<{ id: string } | null>(null);
  useEffect(() => {
    const box = over && document.getElementById(over.id);
    if (box) return focaLimite(box);
  }, [over]);
  const submit = async () => {
    setBusy(true); setServerError(null); setStale(null);
    const base = { type: kind, title: form.title.trim(), date, body: form.body.trim() };
    const extra = kind === 'CHECKIN' ? { pedidos: form.pedidos, radar: form.radar, combinados: form.combinados, proximo: form.proximo, ...(retomada && { retoma: { eventId: retomada.eventId, itens: retomada.itens.filter((it) => estadoDe(it) !== 'CONTINUA').map((it) => ({ lista: it.lista, i: it.i, estado: estadoDe(it) })) } }) } : kind === 'FEEDBACK' ? { autor: form.autor.trim(), anexos: form.anexos } : kind === 'MERITO' ? { msg: form.msg } : { de: form.de.trim(), para: form.para.trim(), msg: form.msg };
    try {
      const r = await request(`/api/people/${personId}/events`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...base, ...extra }) });
      const data = await r.json();
      if (r.status === 409) { setStale(data.error); d.goTo(0); onStale?.(); return; }
      if (!r.ok) { setServerError(data.error ?? 'Não deu para salvar. Tente de novo.'); return; }
      d.done(); onSaved();
    } catch { setServerError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const go = (k: number) => {
    const to = Math.max(0, k);
    if (to > TEMA && !form.title.trim()) { setErr(true); d.goTo(TEMA); return; }
    setErr(false);
    if (to > LAST) {
      const cheia = kind === 'CHECKIN' && LISTAS.find(([k]) => form[k].length > CHECKIN_LIST_MAX);
      if (cheia) { setServerError(null); d.goTo(cards.findIndex((c) => c.id === cheia[1])); setOver({ id: `ev-${cheia[1]}-limite` }); return; }
      void submit(); return;
    }
    d.goTo(to);
  };
  const T = { check: 'Qual o tema central da conversa?', fb: 'Qual o título do feedback?', other: kind === 'PROMOCAO' ? 'Qual a promoção?' : kind === 'MERITO' ? 'Qual o mérito?' : 'Qual a mudança?' };
  const aviso = stale && <span ref={topRef}><Err show>{stale}</Err></span>;
  const first: DeckCard = { id: 'titulo', bg: 'var(--lilac-300)', node: (<>
    {!retomada && aviso}
    <Title>{kind === 'CHECKIN' ? T.check : kind === 'FEEDBACK' ? T.fb : T.other}</Title><Help>Vira o título da carta no deck.{kind === 'FEEDBACK' ? ' Pode ser uma frase marcante do feedback.' : ''}</Help>
    <span style={label(11)}>{longDate(date)} · registrado automaticamente</span>
    <Input type="text" aria-label="Título do registro" value={form.title} onChange={(e) => { set({ title: e.target.value }); setErr(false); }} />
    <Err show={err}>Dê um título ao registro para seguir.</Err>
  </>) };
  const text = (id: string, bg: string, q: string, help: string, key: 'body' | 'msg', aria: string, optional = true): DeckCard => ({ id, bg, optional, node: (<><Title>{q}</Title><Help>{help}</Help><TextArea aria-label={aria} value={form[key]} onChange={(e) => set({ [key]: e.target.value })} style={{ minHeight: 170 }} /></>) });
  const list = (id: string, bg: string, q: string, help: string, key: 'pedidos' | 'radar' | 'combinados' | 'proximo', aria: string, seguem: string[] = []): DeckCard => ({ id, bg, optional: true, node: (<><Title>{q}</Title><Help>{help}</Help><Continuam itens={seguem} /><ListEditor from={seguem.length} max={CHECKIN_LIST_MAX} limitId={`ev-${id}-limite`} items={form[key]} onChange={(v) => set({ [key]: v })} aria={aria} ph="Escreva e adicione" /></>) });
  const dePara = (q: string, help: string, a: string, b: string): DeckCard => ({ id: 'depara', bg: 'var(--deck-skills)', optional: true, node: (<><Title>{q}</Title><Help>{help}</Help><label htmlFor="ev-de" style={label()}>DE</label><Input id="ev-de" type="text" placeholder={a} value={form.de} onChange={(e) => set({ de: e.target.value })} /><label htmlFor="ev-para" style={label()}>PARA</label><Input id="ev-para" type="text" placeholder={b} value={form.para} onChange={(e) => set({ para: e.target.value })} /></>) });
  const summary = (rows: [string, string][]): DeckCard => ({ id: 'resumo', bg: 'var(--lilac-300)', summary: true, node: (<><Title>Confere {kind === 'CHECKIN' ? 'o check-in' : kind === 'FEEDBACK' ? 'o feedback' : 'o registro'}?</Title><Help>Ele entra no deck de Registros de {personName} como uma carta de {lbl.toLowerCase()}.</Help><div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>{rows.map(([k, v]) => <SummaryRow key={k} k={k} v={v} />)}</div></>) });

  const grupo = (titulo: string, itens: ItemAberto[]) => itens.length > 0 && (
    <div role="group" aria-label={titulo} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
      <span style={label(11)}>{titulo}</span>
      {itens.map((it) => <ItemRetomado key={itemKey(it)} item={it} estado={estadoDe(it)} onChange={(e) => marcar(it, e)} />)}
    </div>
  );
  const retomar: DeckCard | null = retomada && { id: 'retomada', bg: 'var(--deck-agente)', node: (<>
    {aviso}
    <Title>{retomada.itens.length ? 'Como ficou o que vocês combinaram?' : 'O que ficou para este encontro?'}</Title>
    <Help>Do check-in de {dayMonth(retomada.date)}.{retomada.itens.length ? ' O que você não mudar continua em aberto.' : ''}</Help>
    {grupo(personName === 'você' ? 'SEUS PEDIDOS' : `PEDIDOS DE ${personName.toUpperCase()}`, abertos('PEDIDO'))}
    {grupo('COMBINADOS', abertos('COMBINADO'))}
    {retomada.proximo.length > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
      <span style={label(11)}>PARA ESTE ENCONTRO</span>
      <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', fontSize: 'var(--fs-14)', lineHeight: 1.4 }}>{retomada.proximo.map((t, i) => <li key={i} style={{ overflowWrap: 'anywhere' }}>{t}</li>)}</ul>
    </div>}
  </>) };

  let cards: DeckCard[] = [];
  if (kind === 'CHECKIN') cards = [...(retomar ? [retomar] : []), first, text('conv', 'var(--paper)', 'Como foi a conversa?', 'Um resumo curto para lembrar do contexto depois.', 'body', 'Resumo da conversa'),
    list('ped', 'var(--deck-skills)', `O que ${personName} pediu para você?`, 'Solicitações da pessoa para o líder. Cada uma vira um item para acompanhar.', 'pedidos', 'Pedido', continuam('PEDIDO')),
    list('rad', 'var(--deck-saude)', 'O que fica no radar?', 'Sinais e temas para observar, sem ação ainda.', 'radar', 'Item de radar'),
    list('comb', 'var(--deck-agente)', 'O que vocês combinaram?', 'Combinados gerais, que valem a partir de agora.', 'combinados', 'Combinado', continuam('COMBINADO')),
    list('prox', 'var(--deck-brain)', 'E para o próximo encontro?', 'O que cada um traz para o próximo check-in.', 'proximo', 'Item do próximo encontro'),
    summary([['TEMA', form.title || '—'], ['PEDIDOS', conta('PEDIDO', form.pedidos.length)], ['RADAR', `${form.radar.length}`], ['COMBINADOS', conta('COMBINADO', form.combinados.length)], ['PRÓXIMO ENCONTRO', `${form.proximo.length}`]])].map((c) => ({ ...c, size: 'md' as const })); // uma retomada longa não estica as outras cartas
  if (kind === 'FEEDBACK') cards = [first, text('o-que', 'var(--paper)', 'O que foi dito?', 'Descreva o feedback com o contexto em que ele aconteceu.', 'body', 'O que foi dito', false),
    { id: 'autor', bg: 'var(--deck-skills)', optional: true, node: (<><Title>Quem deu o feedback?</Title><Help>Nome do autor, ou do grupo que deu o feedback.</Help><Input type="text" aria-label="Autor do feedback" value={form.autor} onChange={(e) => set({ autor: e.target.value })} /></>) },
    { id: 'anx', bg: 'var(--deck-brain)', optional: true, node: (<><Title>Quer anexar algo?</Title><Help>Links para prints, e-mails, a gravação ou um documento que dão contexto.</Help><ListEditor items={form.anexos} onChange={(v) => set({ anexos: v })} aria="Link do anexo" ph="https://" /></>) },
    summary([['FEEDBACK', form.title || '—'], ['AUTOR', form.autor || 'Sem autor'], ['ANEXOS', `${form.anexos.length}`]])];
  if (kind === 'PROMOCAO') cards = [first, text('o-que', 'var(--paper)', 'O que aconteceu?', 'O contexto em poucas linhas, para lembrar depois.', 'body', 'O que aconteceu'), dePara('De qual cargo para qual?', 'O cargo anterior e o novo.', 'Product Designer', 'Senior Product Designer'),
    text('msg', 'var(--deck-agente)', `Quer deixar uma mensagem para ${personName}?`, 'Ela entra no corpo da carta, assinada por você.', 'msg', 'Mensagem'), summary([['PROMOÇÃO', form.title || '—'], ['CARGO', `${form.de || '—'} → ${form.para || '—'}`], ['MENSAGEM', form.msg || 'Sem mensagem']])];
  if (kind === 'MERITO') cards = [first, text('o-que', 'var(--paper)', 'O que aconteceu?', 'O contexto em poucas linhas, para lembrar depois.', 'body', 'O que aconteceu'),
    text('msg', 'var(--deck-agente)', `Quer deixar uma mensagem para ${personName}?`, 'Ela entra no corpo da carta, assinada por você.', 'msg', 'Mensagem'), summary([['MÉRITO', form.title || '—'], ['MENSAGEM', form.msg || 'Sem mensagem']])];
  if (kind === 'MUDANCA_TIME') cards = [first, text('o-que', 'var(--paper)', 'O que aconteceu?', 'O contexto em poucas linhas, para lembrar depois.', 'body', 'O que aconteceu'), dePara('De qual squad para qual?', 'O squad de saída e o de chegada.', 'Squad Pagamentos', 'Squad Onboarding'),
    text('msg', 'var(--deck-agente)', `Quer deixar uma mensagem para ${personName}?`, 'Ela entra no corpo da carta, assinada por você.', 'msg', 'Mensagem'), summary([['MUDANÇA', form.title || '—'], ['SQUAD', `${form.de || '—'} → ${form.para || '—'}`], ['MENSAGEM', form.msg || 'Sem mensagem']])];

  return (
    <BottomSheet tag={TAG} title={`Novo ${lbl.toLowerCase()}`} onClose={onClose}>
      <button type="button" onClick={onChangeType} style={{ alignSelf: 'flex-start', fontFamily: 'inherit', fontSize: 'var(--fs-14)', color: 'var(--lilac-300)', background: 'none', border: 0, minHeight: 44, cursor: 'pointer', padding: 0 }}>Trocar o tipo</button>
      <QuestionDeck tag={TAG} cards={cards} step={d.step} onGo={go} busy={busy || (!!stale && refreshing)} busyLabel={busy ? 'Registrando…' : 'Atualizando…'} error={serverError} nextLabel={d.step === LAST ? 'Registrar' : 'Próxima'} />
    </BottomSheet>
  );
}
