'use client';
import { AddCard, Card, CardTop } from '@/components/ds/Card';
import { Button } from '@/components/ds/Button';
import { FilterPill } from '@/components/ds/FilterPill';
import { TextArea } from '@/components/ds/Field';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { StudyTypeIcon } from '@/components/ds/icons/StudyTypeIcon';
import { BannerBrain } from '@/components/ds/icons/BannerIcons';
import { SuggestionCard, type SuggestionAction } from '@/components/person/SuggestionCard';
import { StudyDeck, TypePicker, STUDY_META, type StudyDraft, type StudyType, type StudyView } from '@/components/person/StudyDecks';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { label, mono } from '@/components/ds/tokens';
import { firstName, GONE_NAME, plural } from '@/lib/format';
import type { SuggestionView } from '@/lib/suggestions';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';

type Filter = 'todos' | 'fila' | 'estudando' | 'concluido';
const FILTERS: [Filter, string][] = [['todos', 'Todos'], ['fila', 'Na fila'], ['estudando', 'Estudando'], ['concluido', 'Concluídos']];
const LS = 'coops.filter.braingym';
const state = (i: StudyView): Filter => (i.progress === 0 ? 'fila' : i.progress >= i.total ? 'concluido' : 'estudando');
const MORE = { wide: 4, narrow: 2 }; // quantas sugestões ficam à vista; o corte mora em styles/card.css (.sg-grid)
const FAILED: Record<SuggestionAction, string> = { ACEITAR: 'Não deu para salvar. Tente de novo.', RECUSAR: 'Não deu para salvar. Tente de novo.', RETIRAR: 'Não deu para retirar. Tente de novo.' };
type Notice = { severity: 'block' | 'warn' | 'info'; text: string };
const STATE_LABEL = { fila: 'NA FILA', estudando: 'ESTUDANDO', concluido: 'CONCLUÍDO', todos: '' };

export function BrainGymClient({ user, person, projectId, isOwn, skills, items: initial, suggestions, draft: d0 }: {
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; person: { id: string; name: string; avatar: AvatarConfig | null }; projectId: string; isOwn: boolean;
  skills: { id: string; name: string }[]; items: StudyView[]; suggestions: SuggestionView[]; draft: StudyDraft | null;
}) {
  const { refresh } = useCoopsRouter();
  const [items, setItems] = useState(initial);
  const latest = useRef(initial); // sempre o valor mais recente: cliques rápidos não perdem incrementos
  useEffect(() => { setItems(initial); latest.current = initial; }, [initial]);
  const [filter, setFilter] = useState<Filter>('todos');
  const [sheet, setSheet] = useState<{ k: 'pick' } | { k: 'new'; type: StudyType } | { k: 'detail'; id: string; rect: DOMRect | null } | null>(null);
  const [draft, setDraft] = useState(d0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [notes, setNotes] = useState('');
  const fn = firstName(person.name);
  useEffect(() => { try { const v = localStorage.getItem(LS) as Filter | null; if (v && FILTERS.some(([f]) => f === v)) setFilter(v); } catch {} }, []);
  const pick = (f: Filter) => { setFilter(f); try { localStorage.setItem(LS, f); } catch {} };
  const count = (f: Filter) => (f === 'todos' ? items.length : items.filter((i) => state(i) === f).length);
  const shown = filter === 'todos' ? items : items.filter((i) => state(i) === filter);
  const { gridRef, capture } = useDeckEntry(shown.map((i) => i.id), items.map((i) => i.id));
  const cur = sheet?.k === 'detail' ? items.find((i) => i.id === sheet.id) : null;

  // ---- sugestões: o servidor manda a lista; `gone` esconde na hora a que já teve resposta ou foi retirada
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const pending = suggestions.filter((s) => s.status === 'PENDENTE' && !gone.has(s.id)), refused = suggestions.filter((s) => s.status === 'RECUSADA');
  const [acting, setActing] = useState<Record<string, SuggestionAction | undefined>>({});
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [allOpen, setAllOpen] = useState(false);
  const [refusedOpen, setRefusedOpen] = useState(false);
  const { gridRef: sugRef, capture: captureSug } = useDeckEntry(pending.map((s) => s.id));
  const locked = useRef(new Set<string>()); // trava na hora: o segundo toque chega antes de `acting` aparecer na tela
  const noticeRef = useRef<HTMLDivElement>(null), tabsRef = useRef<HTMLDivElement>(null);
  const focusNext = useRef<(() => void) | null>(null); // roda depois que a tela mudou
  useLayoutEffect(() => { const f = focusNext.current; focusNext.current = null; f?.(); });
  useEffect(() => { if (notice && notice.severity !== 'block') noticeRef.current?.scrollIntoView({ block: 'nearest' }); }, [notice]);
  const button = (root: ParentNode | null | undefined, action?: SuggestionAction) => [...(root?.querySelectorAll<HTMLButtonElement>(action ? `[data-act="${action}"]` : '[data-act]:not([data-act="RECUSAR"])') ?? [])].filter((b) => !b.disabled && b.offsetParent);
  const cardOf = (id: string) => sugRef.current?.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"]`);

  const act = async (s: SuggestionView, action: SuggestionAction) => {
    if (locked.current.has(s.id)) return;
    if (action === 'RETIRAR' && !window.confirm(`Retirar “${s.title}”? A sugestão some daqui e do Brain gym de ${fn}.`)) return;
    locked.current.add(s.id); setNotice(null);
    setActing((a) => ({ ...a, [s.id]: action })); setErrors((e) => ({ ...e, [s.id]: undefined }));
    let status = 0;
    try { status = (await fetch(`/api/people/${person.id}/suggestions/${s.id}`, action === 'RETIRAR' ? { method: 'DELETE' } : { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ answer: action }) })).status; } catch { /* sem conexão: status 0 */ }
    locked.current.delete(s.id); setActing((a) => ({ ...a, [s.id]: undefined }));
    // o foco só anda se ainda está nesta carta, ou se sumiu quando o botão travou
    const at = document.activeElement, mine = !at || at === document.body || !!cardOf(s.id)?.contains(at);
    if (status !== 200 && status !== 409) {
      setErrors((e) => ({ ...e, [s.id]: status ? FAILED[action] : 'Sem conexão. Tente de novo.' }));
      if (mine) focusNext.current = () => button(cardOf(s.id), action)[0]?.focus();
      return;
    }
    const place = [...(sugRef.current?.children ?? [])].findIndex((c) => c.getAttribute('data-card-id') === s.id);
    if (mine) focusNext.current = () => {
      const next = button(sugRef.current), from = [...(sugRef.current?.children ?? [])];
      (next.find((b) => from.indexOf(b.closest('[data-card-id]')!) >= place) ?? next.at(-1) ?? tabsRef.current?.querySelector<HTMLElement>('[aria-selected="true"]'))?.focus({ preventScroll: true });
    };
    if (status === 409) setNotice({ severity: 'warn', text: action === 'RETIRAR' ? `${fn} já respondeu a esta sugestão.` : 'Esta sugestão não está mais à espera: foi retirada ou já teve resposta.' });
    else if (action === 'ACEITAR') {
      entry.current(); // a carta entra quando a página nova chegar
      setFilter((f) => (f === 'todos' ? f : 'fila')); // sem gravar a preferência
      setNotice({ severity: 'info', text: `“${s.title}” está na sua fila.` });
    } else if (action === 'RECUSAR') setNotice({ severity: 'info', text: `“${s.title}” saiu daqui. Só ${s.authorName === GONE_NAME ? 'quem sugeriu' : firstName(s.authorName)} vê que ficou para “Agora não”.` });
    else setNotice({ severity: 'info', text: 'Sugestão retirada.' });
    setGone((g) => new Set(g).add(s.id)); refresh();
  };
  const entry = useRef(capture); entry.current = capture; // a resposta chega depois de outras renderizações
  const toggleAll = () => {
    if (!allOpen) focusNext.current = () => {
      const first = sugRef.current?.children[window.matchMedia('(max-width: 620px)').matches ? MORE.narrow : MORE.wide] as HTMLElement | undefined;
      const inside = first?.querySelector<HTMLElement>('button, a');
      if (first && !inside) first.tabIndex = -1; // carta de outro manager, sem link nem ação
      (inside ?? first)?.focus();
    };
    setAllOpen(!allOpen);
  };
  const sugCard = (s: SuggestionView) => <SuggestionCard key={s.id} s={s} isOwn={isOwn} busy={acting[s.id]} error={errors[s.id]} onAct={(action) => void act(s, action)} />;
  const cards = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' } as const;
  const ownDesc = pending.length ? `${pending.length === 1 ? 'Uma sugestão espera' : `${pending.length} sugestões esperam`} a sua resposta. Só entra no deck o que você puser na fila, e “Agora não” aparece só para quem sugeriu.` : 'Livros, cursos e vídeos ligados às skills que você quer subir. Avance em blocos. Cursos criados como power up aparecem aqui sozinhos.';

  // progresso (+/−): otimista e salvo na hora
  const step = async (it: StudyView, delta: number) => {
    const curItem = latest.current.find((x) => x.id === it.id) ?? it;
    const next = Math.max(0, Math.min(curItem.total, curItem.progress + delta)); if (next === curItem.progress) return;
    const prev = latest.current; latest.current = prev.map((x) => (x.id === it.id ? { ...x, progress: next } : x)); setItems(latest.current); setNotice(null);
    try { const r = await fetch(`/api/people/${person.id}/study/${it.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ progress: next }) }); if (!r.ok) throw new Error(); }
    catch { latest.current = latest.current.map((x) => (x.id === it.id ? { ...x, progress: prev.find((y) => y.id === it.id)?.progress ?? x.progress } : x)); setItems(latest.current); setNotice({ severity: 'block', text: 'Não deu para salvar o progresso.' }); }
  };
  const saveNotes = async () => { if (!cur) return; await fetch(`/api/people/${person.id}/study/${cur.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ notes }) }); setItems((all) => all.map((x) => (x.id === cur.id ? { ...x, notes } : x))); setSheet(null); };
  const remove = async () => { if (!cur || !window.confirm(cur.fromPowerUp ? 'Este curso vem de um power up: remover aqui também remove o power up. Continuar?' : 'Remover este conteúdo do deck?')) return; await fetch(`/api/people/${person.id}/study/${cur.id}`, { method: 'DELETE' }); setSheet(null); refresh(); };
  const setTo = (it: StudyView, n: number) => { const c = latest.current.find((x) => x.id === it.id) ?? it; void step(it, (c.progress === n ? n - 1 : n) - c.progress); };
  const Controls = ({ it, onCard }: { it: StudyView; onCard?: boolean }) => {
    const stepTxt = `${it.progress} de ${it.total} ${STUDY_META[it.type].unit}`;
    return (
      <>
        <div role="group" aria-label={`Progresso de ${it.title}`} style={{ display: 'grid', gridTemplateColumns: `repeat(${it.total}, minmax(0, 1fr))`, gap: 'var(--sp-4)' }}>
          {Array.from({ length: it.total }, (_, k) => isOwn
            ? <button key={k} type="button" className="bg-blk" aria-label={`Marcar ${k + 1} de ${it.total}`} onClick={(e) => { e.stopPropagation(); setTo(it, k + 1); }} style={{ height: onCard ? 30 : 36, padding: 0, borderRadius: 'var(--r-10)', background: k < it.progress ? 'var(--ink-900)' : 'transparent', border: '2px solid var(--ink-900)', cursor: 'pointer' }} />
            : <span key={k} style={{ height: onCard ? 30 : 36, borderRadius: 'var(--r-10)', background: k < it.progress ? 'var(--ink-900)' : 'transparent', border: '2px solid var(--ink-900)' }} />)}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-8)', borderTop: '1.5px solid var(--ink-900)', paddingTop: 10 }}>
          <span style={{ ...mono, fontSize: 'var(--fs-11)' }}>{stepTxt}</span>
          {isOwn && <span style={{ display: 'flex', gap: 'var(--sp-6)' }}>
            <button type="button" className="bg-step" aria-label={`Diminuir progresso de ${it.title}`} onClick={(e) => { e.stopPropagation(); void step(it, -1); }} style={{ width: 40, height: 40, borderRadius: 'var(--r-10)', background: 'transparent', border: '2px solid var(--ink-900)', color: 'var(--ink-900)', fontFamily: 'inherit', fontSize: 'var(--fs-18)', fontWeight: 600, cursor: 'pointer' }}>−</button>
            <button type="button" className="bg-step" aria-label={`Aumentar progresso de ${it.title}`} onClick={(e) => { e.stopPropagation(); void step(it, 1); }} style={{ width: 40, height: 40, borderRadius: 'var(--r-10)', background: 'var(--ink-900)', border: '2px solid var(--ink-900)', color: 'var(--deck-brain)', fontFamily: 'inherit', fontSize: 'var(--fs-18)', fontWeight: 600, cursor: 'pointer' }}>+</button>
          </span>}
        </div>
      </>
    );
  };

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner bg="var(--deck-brain)" icon={<BannerBrain />} avatar={{ ...DEFAULT_AVATAR_CFG, ...(person.avatar ?? {}) }} tileBg="#D987B8" tileHref={`/p/${projectId}/pessoas/${person.id}`} back={{ href: `/p/${projectId}/pessoas/${person.id}`, label: `${isOwn ? 'Meu perfil' : person.name}` }}
          title="Brain gym" desc={isOwn ? ownDesc : `O que ${fn} está estudando, com o progresso de cada conteúdo. Você sugere, e ${fn} escolhe o que entra no deck.`} cta={{ label: isOwn ? '+ Conteúdo' : '+ Sugerir conteúdo', onClick: () => setSheet({ k: 'pick' }) }} />
        {notice && <div ref={noticeRef}><InlineNotice severity={notice.severity} role={notice.severity === 'info' ? 'status' : 'alert'}>{notice.text}</InlineNotice></div>}
        {(pending.length > 0 || refused.length > 0) && (
          <section aria-label={isOwn ? 'Sugestões à espera da sua resposta' : `Sugestões para ${fn}`} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
            {pending.length > 0 && <div ref={sugRef} id="bg-sugestoes" className="sg-grid" data-closed={allOpen ? undefined : ''} style={cards}>{pending.map(sugCard)}</div>}
            {refusedOpen && refused.length > 0 && <div id="bg-agora-nao" style={cards}>{refused.map(sugCard)}</div>}
            {(pending.length > MORE.narrow || refused.length > 0) && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
              {pending.length > MORE.narrow && <Button variant="ghost" size="compact" className="sg-more" data-few={pending.length <= MORE.wide ? '' : undefined} aria-expanded={allOpen} aria-controls="bg-sugestoes" onClick={toggleAll}>{allOpen ? 'Mostrar menos' : `Ver as ${pending.length} sugestões`}</Button>}
              {refused.length > 0 && <Button variant="ghost" size="compact" aria-expanded={refusedOpen} aria-controls="bg-agora-nao" onClick={() => setRefusedOpen(!refusedOpen)}>{refusedOpen ? 'Esconder “Agora não”' : `Ver “Agora não” · ${refused.length}`}</Button>}
            </div>}
          </section>
        )}
        <div ref={tabsRef} role="tablist" aria-label="Filtrar conteúdos" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {FILTERS.map(([f, text]) => { const on = filter === f; return <FilterPill key={f} on={on} onClick={() => pick(f)}>{text} · {count(f)}</FilterPill>; })}
        </div>
        <div ref={gridRef} style={cards}>
          {shown.map((it) => {
            const pct = Math.round((it.progress / it.total) * 100), st = state(it);
            return (
              <Card key={it.id} as="article" size="grow" data-card-id={it.id} bg={st === 'concluido' ? 'var(--ink-300)' : 'var(--deck-brain)'}>
                <CardTop big={`${pct}%`} bigLabel={STATE_LABEL[st]} icon={<span className="bgi-wrap" style={{ flex: 'none', width: 56, height: 56, lineHeight: 0 }}><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>{STUDY_META[it.type].label}</span><StudyTypeIcon type={it.type} /></span>} />
                <button type="button" onClick={(e) => { setNotes(it.notes); setSheet({ k: 'detail', id: it.id, rect: (e.currentTarget.closest('.coops-card') ?? e.currentTarget).getBoundingClientRect() }); }} aria-label={`Abrir ${it.title}`} style={{ fontFamily: 'inherit', textAlign: 'left', background: 'transparent', border: 0, color: 'var(--ink-900)', padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', cursor: 'pointer', marginTop: 'auto' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-6)', fontSize: 'var(--fs-20)', fontWeight: 700, lineHeight: 1.15 }}>{it.title}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></span>
                  <span style={{ fontSize: 'var(--fs-13)', lineHeight: 1.45, opacity: 0.85 }}>{STUDY_META[it.type].label}{it.skillName ? ` · ${it.skillName}` : ''}</span>
                  {it.fromPowerUp && <span style={{ alignSelf: 'flex-start', ...mono, fontSize: 'var(--fs-10)', letterSpacing: '0.06em', border: '1.5px dashed var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '2px 8px' }}>VEM DE UM POWER UP</span>}
                  {it.suggestedBy && <span style={{ fontSize: 'var(--fs-13)', lineHeight: 1.45, opacity: 0.85, overflowWrap: 'anywhere' }}>Sugerido por {it.suggestedBy}</span>}
                </button>
                <Controls it={it} onCard />
              </Card>
            );
          })}
          {isOwn ? <AddCard title={items.length ? 'Novo conteúdo' : 'Adicionar o primeiro conteúdo'} sub="Livro, curso, vídeo, artigo, podcast ou link" onClick={() => setSheet({ k: 'pick' })} />
            : <AddCard title="Sugerir conteúdo" sub={`Livro, curso, vídeo, artigo, podcast ou link. ${fn} escolhe se põe na fila.`} onClick={() => setSheet({ k: 'pick' })} />}
        </div>
        {!isOwn && items.length === 0 && <p style={{ margin: 0, color: 'var(--ink-300)' }}>{fn} ainda não adicionou conteúdos ao Brain gym.</p>}
        {items.length > 0 && <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 'var(--fs-14)' }}>{items.length} {plural(items.length, 'conteúdo', 'conteúdos')} no deck.</p>}
      </div>

      {sheet?.k === 'pick' && <TypePicker suggest={!isOwn} onPick={(type) => setSheet({ k: 'new', type })} onClose={() => setSheet(null)} />}
      {sheet?.k === 'new' && <StudyDeck personId={person.id} suggestTo={isOwn ? undefined : fn} type={sheet.type} skills={skills} draft={draft} onDraftChange={setDraft} onChangeType={() => setSheet({ k: 'pick' })} onClose={() => setSheet(null)} onSaved={(title) => { if (isOwn) capture(); else { captureSug(); setNotice({ severity: 'info', text: `Sugestão enviada. “${title}” espera a resposta de ${fn}.` }); } setSheet(null); refresh(); }} />}
      {sheet?.k === 'detail' && cur && (
        <FocusCard origin={sheet.rect} bg="var(--deck-brain)" ariaLabel={cur.title} onClose={() => setSheet(null)}>
          <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-12)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
                <span style={{ ...mono, fontSize: 'var(--fs-12)', color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>BRAIN GYM › {STUDY_META[cur.type].label.toUpperCase()}</span>
                <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1 }}>{cur.title}</h2>
              </div>
              <FocusClose onClick={() => setSheet(null)} />
            </div>
            <div style={{ borderRadius: 'var(--r-14)', background: 'color-mix(in srgb, var(--paper) 55%, transparent)', border: '1.5px solid var(--ink-900)', padding: 'var(--sp-12)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', ...mono, fontSize: 'var(--fs-11)' }}><span>PROGRESSO</span><span>{Math.round((cur.progress / cur.total) * 100)}%</span></div>
              <Controls it={cur} />
            </div>
            <span style={{ fontSize: 'var(--fs-14)' }}><b>Skill </b>{cur.skillName || 'nenhuma'}{cur.url && <> · <a href={/^https?:\/\//i.test(cur.url) ? cur.url : `https://${cur.url}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ink-900)', fontWeight: 600 }}>abrir conteúdo ↗</a></>}</span>
            {cur.suggestedReason && <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
              <span style={{ ...mono, fontSize: 'var(--fs-11)', color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>{!cur.suggestedBy || cur.suggestedBy === GONE_NAME ? 'MOTIVO DA SUGESTÃO' : `POR QUE ${firstName(cur.suggestedBy).toUpperCase()} SUGERIU`}</span>
              <span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.5, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{cur.suggestedReason}</span>
            </div>}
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
