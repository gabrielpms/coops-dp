'use client';
import { AddCard, Card, CardTag, CardTop } from '@/components/ds/Card';
import { Button } from '@/components/ds/Button';
import { FilterPill } from '@/components/ds/FilterPill';
import { TextArea } from '@/components/ds/Field';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { useEffect, useRef, useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { StudyTypeIcon } from '@/components/ds/icons/StudyTypeIcon';
import { BannerBrain } from '@/components/ds/icons/BannerIcons';
import { SuggestionCard, SuggestionDetail, SuggestionReason, type SuggestionAction } from '@/components/person/SuggestionCard';
import { StudyTitle } from '@/components/person/StudyTitle';
import { StudyDeck, TypePicker, STUDY_META, type StudyDraft, type StudyType, type StudyView } from '@/components/person/StudyDecks';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { label, mono } from '@/components/ds/tokens';
import { firstName, GONE_NAME, plural } from '@/lib/format';
import type { SuggestionView } from '@/lib/suggestions';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';
import { request } from '@/components/net/request';

type State = 'fila' | 'estudando' | 'concluido';
type Filter = 'todos' | 'sugestoes' | State;
// "Sugestões" só existe quando há o que mostrar, e nunca é gravado como preferência
const FILTERS: [Filter, string][] = [['todos', 'Todos'], ['sugestoes', 'Sugestões'], ['fila', 'Na fila'], ['estudando', 'Estudando'], ['concluido', 'Concluídos']];
const LS = 'coops.filter.braingym';
const state = (i: StudyView): State => (i.progress === 0 ? 'fila' : i.progress >= i.total ? 'concluido' : 'estudando');
const FAILED: Record<SuggestionAction, string> = { ACEITAR: 'Não deu para salvar. Tente de novo.', RECUSAR: 'Não deu para salvar. Tente de novo.', RETIRAR: 'Não deu para retirar. Tente de novo.' };
type Notice = { severity: 'block' | 'warn' | 'info'; text: string };
const STATE_LABEL = { fila: 'NA FILA', estudando: 'ESTUDANDO', concluido: 'CONCLUÍDO' };

export function BrainGymClient({ user, person, projectId, isOwn, skills, items: initial, suggestions, draft: d0 }: {
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; person: { id: string; name: string; avatar: AvatarConfig | null; invited: boolean }; projectId: string; isOwn: boolean;
  skills: { id: string; name: string }[]; items: StudyView[]; suggestions: SuggestionView[]; draft: StudyDraft | null;
}) {
  const { refresh: reload } = useCoopsRouter();
  const [items, setItems] = useState(initial);
  const latest = useRef(initial); // sempre o valor mais recente: cliques rápidos não perdem incrementos
  const put = (id: string, change: Partial<StudyView>) => { latest.current = latest.current.map((x) => (x.id === id ? { ...x, ...change } : x)); setItems(latest.current); };
  const saving = useRef(new Map<string, number>()); // conteúdo com gravação em curso e o valor que foi
  const touched = useRef(new Set<string>()); // mexidos depois do último pedido de atualização: a lista que chega pode ser de antes do toque
  const refresh = () => { touched.current = new Set(saving.current.keys()); reload(); };
  useEffect(() => {
    latest.current = initial.map((x) => { const mine = touched.current.has(x.id) ? latest.current.find((y) => y.id === x.id) : undefined; return mine ? { ...x, progress: mine.progress } : x; });
    setItems(latest.current);
  }, [initial]);
  const [filter, setFilter] = useState<Filter>('todos');
  const [sheet, setSheet] = useState<{ k: 'pick' } | { k: 'new'; type: StudyType } | { k: 'detail'; id: string; rect: DOMRect | null } | null>(null);
  const [draft, setDraft] = useState(d0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [notes, setNotes] = useState('');
  const fn = firstName(person.name);
  // sugestões: o servidor manda a lista; `gone` esconde na hora a que já teve resposta ou foi retirada
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const pending = suggestions.filter((s) => s.status === 'PENDENTE' && !gone.has(s.id)), refused = suggestions.filter((s) => s.status === 'RECUSADA');
  const waits = isOwn && pending.length > 0; // a pessoa chega pela Novidade: a sugestão precisa estar à vista, em "Todos"
  useEffect(() => { if (waits) return; try { const v = localStorage.getItem(LS) as Filter | null; if (v && v !== 'sugestoes' && FILTERS.some(([f]) => f === v)) setFilter(v); } catch {} }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (f: Filter) => { setFilter(f); if (f !== 'sugestoes') try { localStorage.setItem(LS, f); } catch {} };
  const hasSuggestions = pending.length + refused.length > 0;
  if (filter === 'sugestoes' && !hasSuggestions) setFilter('todos');
  /** O que cada filtro mostra; o número dele é o tamanho desta lista. */
  const listOf = (f: Filter): { sugs: SuggestionView[]; items: StudyView[] } => (f === 'todos' ? { sugs: pending, items } : f === 'sugestoes' ? { sugs: [...pending, ...refused], items: [] } : { sugs: [], items: items.filter((i) => state(i) === f) });
  const count = (f: Filter) => { const l = listOf(f); return l.sugs.length + l.items.length; };
  const shown = listOf(filter);
  const { gridRef, capture } = useDeckEntry([...shown.sugs, ...shown.items].map((x) => x.id), [...pending, ...refused, ...items].map((x) => x.id));
  const openId = sheet?.k === 'detail' ? sheet.id : null;
  const cur = openId ? items.find((i) => i.id === openId) : null, curSug = openId ? [...pending, ...refused].find((x) => x.id === openId) : null;

  const [acting, setActing] = useState<Record<string, SuggestionAction | undefined>>({});
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const locked = useRef(new Set<string>()); // trava na hora: o segundo toque chega antes de `acting` aparecer na tela
  const noticeRef = useRef<HTMLDivElement>(null), tabsRef = useRef<HTMLDivElement>(null);
  const focusNext = useRef<(() => void) | null>(null); // roda depois que a tela mudou e a carta aberta devolveu o foco
  useEffect(() => { const f = focusNext.current; focusNext.current = null; f?.(); });
  useEffect(() => { if (notice && notice.severity !== 'block') noticeRef.current?.scrollIntoView({ block: 'nearest' }); }, [notice]);
  const button = (root: ParentNode | null | undefined, action: SuggestionAction) => [...(root?.querySelectorAll<HTMLButtonElement>(`[data-act="${action}"]`) ?? [])].filter((b) => !b.disabled);
  const cardOf = (id: string) => gridRef.current?.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"]`);
  const detailOf = (id: string) => document.querySelector<HTMLElement>(`[data-sug-open="${CSS.escape(id)}"]`)?.closest<HTMLElement>('[role=dialog]');

  const act = async (s: SuggestionView, action: SuggestionAction) => {
    if (locked.current.has(s.id)) return;
    if (action === 'RETIRAR' && !window.confirm(`Retirar “${s.title}”? A sugestão some daqui e do Brain gym de ${fn}.`)) return;
    locked.current.add(s.id); setNotice(null);
    setActing((a) => ({ ...a, [s.id]: action })); setErrors((e) => ({ ...e, [s.id]: undefined }));
    let status = 0;
    try { status = (await request(`/api/people/${person.id}/suggestions/${s.id}`, action === 'RETIRAR' ? { method: 'DELETE' } : { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ answer: action }) })).status; } catch { /* sem conexão: status 0 */ }
    locked.current.delete(s.id); setActing((a) => ({ ...a, [s.id]: undefined }));
    // o foco só anda se ainda está nesta sugestão, na lista ou aberta, ou se sumiu quando o botão travou
    const at = document.activeElement, mine = !at || at === document.body || !!cardOf(s.id)?.contains(at) || !!detailOf(s.id)?.contains(at);
    if (status !== 200 && status !== 409) {
      setErrors((e) => ({ ...e, [s.id]: status ? FAILED[action] : 'Sem conexão. Tente de novo.' }));
      if (mine) focusNext.current = () => button(detailOf(s.id) ?? cardOf(s.id), action)[0]?.focus();
      return;
    }
    const order = () => [...(gridRef.current?.children ?? [])], place = order().findIndex((c) => c.getAttribute('data-card-id') === s.id);
    if (mine) focusNext.current = () => {
      const next = button(gridRef.current, isOwn ? 'ACEITAR' : 'RETIRAR'), cards = order();
      (next.find((b) => cards.indexOf(b.closest('[data-card-id]')!) >= place) ?? next.at(-1) ?? tabsRef.current?.querySelector<HTMLElement>('[aria-selected="true"]'))?.focus({ preventScroll: true });
    };
    if (status === 409) setNotice({ severity: 'warn', text: 'Esta sugestão não está mais à espera: foi retirada ou já teve resposta.' });
    else if (action === 'ACEITAR') {
      entry.current(); // a carta entra quando a página nova chegar
      setNotice({ severity: 'info', text: `“${s.title}” está na sua fila.` });
    } else if (action === 'RECUSAR') setNotice({ severity: 'info', text: `“${s.title}” saiu daqui. Só ${s.authorName === GONE_NAME ? 'quem sugeriu' : firstName(s.authorName)} vê que ficou para “Agora não”.` });
    else setNotice({ severity: 'info', text: 'Sugestão retirada.' });
    setSheet((x) => (x?.k === 'detail' && x.id === s.id ? null : x));
    setGone((g) => new Set(g).add(s.id)); refresh();
  };
  const entry = useRef(capture); entry.current = capture; // a resposta chega depois de outras renderizações
  const openCard = (id: string, card: Element) => setSheet({ k: 'detail', id, rect: card.getBoundingClientRect() });
  const actionsOf = (s: SuggestionView) => ({ s, isOwn, busy: acting[s.id], onAct: (action: SuggestionAction) => void act(s, action) });
  const ownDesc = pending.length ? `${pending.length === 1 ? 'Uma sugestão espera' : `${pending.length} sugestões esperam`} a sua resposta. Só entra no deck o que você puser na fila, e “Agora não” aparece só para quem sugeriu.` : 'Livros, cursos e vídeos ligados às skills que você quer subir. Avance em blocos. Cursos criados como power up aparecem aqui sozinhos.';

  // progresso (+/−): otimista e salvo na hora. Cada conteúdo grava um valor por vez, para a resposta que chega por último ser a do último toque
  const patch = (id: string, progress: number, keepalive = false) => fetch(`/api/people/${person.id}/study/${id}`, { method: 'PATCH', keepalive, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ progress }) }).then((r) => r.ok, () => false);
  const progressOf = (id: string) => latest.current.find((x) => x.id === id)?.progress;
  const step = async (it: StudyView, delta: number) => {
    const curItem = latest.current.find((x) => x.id === it.id) ?? it;
    const next = Math.max(0, Math.min(curItem.total, curItem.progress + delta)); if (next === curItem.progress) return;
    put(it.id, { progress: next }); touched.current.add(it.id); setNotice(null);
    if (saving.current.has(it.id)) return; // a gravação em curso leva o valor mais recente quando terminar
    let saved = curItem.progress; // sem gravação em curso, o que está na tela é o que o servidor confirmou
    for (let v = next; ;) {
      saving.current.set(it.id, v);
      const ok = await patch(it.id, v), now = progressOf(it.id);
      if (ok) saved = v;
      if (now !== undefined && now !== v) { v = now; continue; }
      saving.current.delete(it.id);
      if (!ok) { put(it.id, { progress: saved }); setNotice({ severity: 'block', text: 'Não deu para salvar o progresso.' }); }
      return;
    }
  };
  // fechar ou recarregar a página com um toque ainda na vez: ele vai agora
  const leave = useRef(() => {}); leave.current = () => saving.current.forEach((v, id) => { const now = progressOf(id); if (now !== undefined && now !== v) void patch(id, now, true); });
  useEffect(() => { const f = () => leave.current(); window.addEventListener('pagehide', f); return () => window.removeEventListener('pagehide', f); }, []);
  const saveNotes = async () => { if (!cur) return; await fetch(`/api/people/${person.id}/study/${cur.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ notes }) }); put(cur.id, { notes }); setSheet(null); };
  const remove = async () => { if (!cur || !window.confirm(cur.fromPowerUp ? 'Este curso vem de um power up: remover aqui também remove o power up. Continuar?' : 'Remover este conteúdo do deck?')) return; await fetch(`/api/people/${person.id}/study/${cur.id}`, { method: 'DELETE' }); setSheet(null); refresh(); };
  const setTo = (it: StudyView, n: number) => { const c = latest.current.find((x) => x.id === it.id) ?? it; void step(it, (c.progress === n ? n - 1 : n) - c.progress); };
  // função, e não componente: assim os botões não são recriados a cada toque, e o foco fica
  const controls = (it: StudyView, onCard?: boolean) => {
    const stepTxt = `${it.progress} de ${it.total} ${STUDY_META[it.type].unit}`;
    const block = (on: boolean) => ({ boxSizing: 'border-box', height: it.total > 10 ? 14 : onCard ? 30 : 36, borderRadius: 'var(--r-10)', background: on ? 'var(--ink-900)' : 'transparent', border: '2px solid var(--ink-900)' }) as const; // mais de 10 blocos: linhas de 10
    return (
      <>
        <div role="group" aria-label={`Progresso de ${it.title}`} style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(it.total, 10)}, minmax(0, 1fr))`, gap: isOwn ? '0 var(--sp-4)' : 'var(--sp-4)' }}>
          {Array.from({ length: it.total }, (_, k) => isOwn
            ? <button key={k} type="button" className="bg-blk" aria-label={`Marcar ${k + 1} de ${it.total}`} onClick={(e) => { e.stopPropagation(); setTo(it, k + 1); }} style={{ height: it.total > 10 ? 24 : 44, padding: 0, border: 0, borderRadius: 'var(--r-10)', background: 'transparent', display: 'flex', alignItems: 'center', cursor: 'pointer' }}><span aria-hidden="true" style={{ ...block(k < it.progress), width: '100%' }} /></button>
            : <span key={k} style={block(k < it.progress)} />)}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-8)', borderTop: '1.5px solid var(--ink-900)', paddingTop: 10 }}>
          <span style={{ ...mono, fontSize: 'var(--fs-11)' }}>{stepTxt}</span>
          {isOwn && <span style={{ display: 'flex', gap: 'var(--sp-6)' }}>
            <button type="button" className="bg-step" aria-label={`Diminuir progresso de ${it.title}`} onClick={(e) => { e.stopPropagation(); void step(it, -1); }} style={{ width: 44, height: 44, borderRadius: 'var(--r-10)', background: 'transparent', border: '2px solid var(--ink-900)', color: 'var(--ink-900)', fontFamily: 'inherit', fontSize: 'var(--fs-18)', fontWeight: 600, cursor: 'pointer' }}>−</button>
            <button type="button" className="bg-step" aria-label={`Aumentar progresso de ${it.title}`} onClick={(e) => { e.stopPropagation(); void step(it, 1); }} style={{ width: 44, height: 44, borderRadius: 'var(--r-10)', background: 'var(--ink-900)', border: '2px solid var(--ink-900)', color: 'var(--deck-brain)', fontFamily: 'inherit', fontSize: 'var(--fs-18)', fontWeight: 600, cursor: 'pointer' }}>+</button>
          </span>}
        </div>
      </>
    );
  };

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner bg="var(--deck-brain)" icon={<BannerBrain />} avatar={{ ...DEFAULT_AVATAR_CFG, ...(person.avatar ?? {}) }} parado={person.invited} tileBg="#D987B8" tileHref={`/p/${projectId}/pessoas/${person.id}`} back={{ href: `/p/${projectId}/pessoas/${person.id}`, label: `${isOwn ? 'Meu perfil' : person.name}` }}
          title="Brain gym" desc={isOwn ? ownDesc : `O que ${fn} está estudando, com o progresso de cada conteúdo. Você sugere, e ${fn} escolhe o que entra no deck.`} cta={{ label: isOwn ? '+ Conteúdo' : '+ Sugerir conteúdo', onClick: () => setSheet({ k: 'pick' }) }} />
        {notice && <div ref={noticeRef} style={{ scrollMarginTop: 'var(--sp-20)' }}><InlineNotice severity={notice.severity} role={notice.severity === 'info' ? 'status' : 'alert'}>{notice.text}</InlineNotice></div>}
        <div ref={tabsRef} role="tablist" aria-label="Filtrar conteúdos" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {FILTERS.filter(([f]) => f !== 'sugestoes' || hasSuggestions).map(([f, text]) => { const on = filter === f; return <FilterPill key={f} on={on} onClick={() => pick(f)}>{text} · {count(f)}</FilterPill>; })}
        </div>
        <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          {shown.sugs.map((x) => <SuggestionCard key={x.id} {...actionsOf(x)} error={openId === x.id ? undefined : errors[x.id]} onOpen={(card) => openCard(x.id, card)} />)}
          {shown.items.map((it) => {
            const pct = Math.round((it.progress / it.total) * 100), st = state(it);
            return (
              <Card key={it.id} as="article" size="grow" className="coops-card bg-item" data-card-id={it.id} bg={st === 'concluido' ? 'var(--ink-300)' : 'var(--deck-brain)'}>
                <CardTop big={`${pct}%`} bigLabel={STATE_LABEL[st]} icon={<span className="bgi-wrap" style={{ flex: 'none', width: 56, height: 56, lineHeight: 0, ['--bgi' as string]: 'var(--card)' }}><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>{STUDY_META[it.type].label}</span><StudyTypeIcon type={it.type} /></span>} />
                <button type="button" className="bg-open ds-card-open" aria-label={`Abrir ${it.title}`} onClick={(e) => { setNotes(it.notes); openCard(it.id, e.currentTarget.closest('.coops-card') ?? e.currentTarget); }}>
                  <StudyTitle>{it.title}</StudyTitle>
                  <span className="bg-sub">{STUDY_META[it.type].label}{it.skillName ? ` · ${it.skillName}` : ''}</span>
                  {it.fromPowerUp && <CardTag>VEM DE UM POWER UP</CardTag>}
                  {it.suggestedBy && <span className="bg-sub">Sugerido por {it.suggestedBy}</span>}
                </button>
                <div className="bg-end">{controls(it, true)}</div>
              </Card>
            );
          })}
          {isOwn ? filter !== 'sugestoes' && <AddCard size="grow" title={items.length ? 'Novo conteúdo' : 'Adicionar o primeiro conteúdo'} sub="Livro, curso, vídeo, artigo, podcast ou link" onClick={() => setSheet({ k: 'pick' })} />
            : <AddCard size="grow" title="Sugerir conteúdo" sub={`Livro, curso, vídeo, artigo, podcast ou link. ${fn} escolhe se põe na fila.`} onClick={() => setSheet({ k: 'pick' })} />}
        </div>
        {!isOwn && items.length === 0 && <p style={{ margin: 0, color: 'var(--ink-300)' }}>{fn} ainda não adicionou conteúdos ao Brain gym.</p>}
        {items.length > 0 && <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 'var(--fs-14)' }}>{items.length} {plural(items.length, 'conteúdo', 'conteúdos')} no deck.</p>}
      </div>

      {sheet?.k === 'pick' && <TypePicker suggest={!isOwn} onPick={(type) => setSheet({ k: 'new', type })} onClose={() => setSheet(null)} />}
      {sheet?.k === 'new' && <StudyDeck personId={person.id} suggestTo={isOwn ? undefined : fn} type={sheet.type} skills={skills} draft={draft} onDraftChange={setDraft} onChangeType={() => setSheet({ k: 'pick' })} onClose={() => setSheet(null)} onSaved={(title) => { capture(); if (isOwn ? filter === 'sugestoes' : filter !== 'sugestoes') setFilter('todos'); /* sem gravar */ if (!isOwn) setNotice({ severity: 'info', text: `Sugestão enviada. “${title}” espera a resposta de ${fn}.` }); setSheet(null); refresh(); }} />}
      {sheet?.k === 'detail' && curSug && (
        <FocusCard origin={sheet.rect} bg={curSug.status === 'RECUSADA' ? 'var(--ink-300)' : 'var(--deck-brain)'} ariaLabel={curSug.title} onClose={() => setSheet(null)}>
          <SuggestionDetail {...actionsOf(curSug)} error={errors[curSug.id]} onClose={() => setSheet(null)} />
        </FocusCard>
      )}
      {sheet?.k === 'detail' && cur && (
        <FocusCard origin={sheet.rect} bg="var(--deck-brain)" ariaLabel={cur.title} onClose={() => setSheet(null)}>
          <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-12)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', minWidth: 0 }}>
                <span style={{ ...mono, fontSize: 'var(--fs-12)', color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>BRAIN GYM › {STUDY_META[cur.type].label.toUpperCase()}</span>
                <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1, overflowWrap: 'anywhere' }}>{cur.title}</h2>
              </div>
              <FocusClose onClick={() => setSheet(null)} />
            </div>
            <div style={{ borderRadius: 'var(--r-14)', background: 'color-mix(in srgb, var(--paper) 55%, transparent)', border: '1.5px solid var(--ink-900)', padding: 'var(--sp-12)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', ...mono, fontSize: 'var(--fs-11)' }}><span>PROGRESSO</span><span>{Math.round((cur.progress / cur.total) * 100)}%</span></div>
              {controls(cur)}
            </div>
            <span style={{ fontSize: 'var(--fs-14)' }}><b>Skill </b>{cur.skillName || 'nenhuma'}{cur.url && <>{' '}<span style={{ whiteSpace: 'nowrap' }}>· <a href={/^https?:\/\//i.test(cur.url) ? cur.url : `https://${cur.url}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ink-900)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', minHeight: 44, minWidth: 44 }}>abrir conteúdo{'\u00a0'}↗</a></span></>}</span>
            {cur.suggestedReason && <SuggestionReason by={cur.suggestedBy}>{cur.suggestedReason}</SuggestionReason>}
            <label htmlFor="bg-notas" style={{ ...mono, fontSize: 'var(--fs-11)', color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>ANOTAÇÕES</label>
            <TextArea id="bg-notas" rows={4} readOnly={!isOwn} value={notes} onChange={(e) => setNotes(e.target.value)} />
            {isOwn && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-10)', justifyContent: 'space-between' }}>
              <Button variant="outline" size="md" onClick={remove}>{cur.fromPowerUp ? 'Remover curso e power up' : 'Remover do deck'}</Button>
              <Button size="md" onClick={saveNotes}>Salvar</Button>
            </div>}
          </div>
        </FocusCard>
      )}
    </div>
  );
}
