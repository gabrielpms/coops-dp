'use client';
import { Card } from '@/components/ds/Card';
import { EmptyBox } from '@/components/ds/EmptyState';
import { FilterPill } from '@/components/ds/FilterPill';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { BannerStar } from '@/components/ds/icons/BannerIcons';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { Button, ButtonLink } from '@/components/ds/Button';
import { Toast, type ToastMessage } from '@/components/ds/Toast';
import { StudyDeck, TypePicker, type StudyDraft, type StudyType } from '@/components/person/StudyDecks';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { mono } from '@/components/ds/tokens';
import { firstName, plural } from '@/lib/format';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { settleMarks, withMarks, type GradeKind, type Mark } from './gradeMarks';
import { isLow, settleSent, withSent, type Pending, type Sent } from './sentSuggestions';

type SK = { id: string; name: string; categoryId: string | null; self: number; manager: number; gym: number; /** à espera de resposta, da mais nova para a mais antiga */ pending: Pending[] };
const RUBRIC = ['Ainda não pratica', 'Pratica com apoio', 'Pratica sozinho(a)', 'Referência no squad', 'Referência na empresa e ensina'];
const fmt = (n: number) => n.toFixed(1).replace('.', ',');
const YEL = 'var(--deck-skills)';
const count = (n: number) => `${n} ${plural(n, 'sugestão', 'sugestões')}`;
const short = (t: string) => (t.length > 60 ? `${t.slice(0, 60).trimEnd()}…` : t);
const Kicker = ({ id, children }: { id?: string; children: ReactNode }) => <h3 id={id} style={{ ...mono, margin: 0, fontWeight: 400, fontSize: 'var(--fs-11)', color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>{children}</h3>;

export function SkillsClient({ user, person, projectId, cycle, isOwn, canGrade, categories, skills: initial, drafts: d0 }: {
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; person: { id: string; name: string; avatar: AvatarConfig | null }; projectId: string; cycle: string; isOwn: boolean; canGrade: boolean;
  categories: { id: string; name: string }[]; skills: SK[]; /** rascunho de sugestão de cada skill, só para quem pode sugerir */ drafts: Record<string, StudyDraft>;
}) {
  const { refresh } = useCoopsRouter();
  const [server, setServer] = useState(initial);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [sent, setSent] = useState<Sent[]>([]);
  const seq = useRef(0), latest = useRef(new Map<string, number>());
  // dados novos do servidor, por exemplo ao abrir uma novidade desta mesma tela: entram sem apagar notas que eles ainda não trazem
  if (server !== initial) { setServer(initial); setMarks(settleMarks(marks, server, initial)); setSent(settleSent(sent, initial)); }
  const skills = withSent(withMarks(initial, marks), sent);
  const [cat, setCat] = useState<string>('todas');
  const [warn, setWarn] = useState<{ msg: string; retry: () => void } | null>(null);
  const [open, setOpen] = useState<{ id: string; rect: DOMRect | null; byPill: boolean } | null>(null);
  // sugerir: a skill já vem definida; a folha devolve o foco à pílula ou ao nome, o que tiver aberto
  const [suggest, setSuggest] = useState<{ skill: { id: string; name: string }; type: StudyType | null } | null>(null);
  const [drafts, setDrafts] = useState<Record<string, StudyDraft | null>>(d0);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const grid = useRef<HTMLDivElement>(null), from = useRef<{ id: string; pill: boolean } | null>(null);
  // lido só quando a folha fecha: a pílula pode ter entrado nesse instante
  const opener = useMemo(() => ({ get current() {
    const card = from.current && grid.current?.querySelector<HTMLElement>(`[data-skill="${from.current.id}"]`);
    return (from.current?.pill && card?.querySelector<HTMLElement>('.sk-pill')) || card?.querySelector<HTMLElement>('.ds-card-open') || null;
  } }), []);
  const openSkill = (s: SK, e: MouseEvent<HTMLElement>, byPill: boolean) => {
    from.current = { id: s.id, pill: byPill }; setToast(null);
    setOpen({ id: s.id, byPill, rect: (e.currentTarget.closest('.coops-card') ?? e.currentTarget).getBoundingClientRect() });
  };
  const startSuggest = ({ id, name }: SK, byPill: boolean) => { if (byPill) from.current = { id, pill: true }; setOpen(null); setSuggest({ skill: { id, name }, type: null }); };
  const onSent = (skillId: string, title: string, id?: string) => {
    if (id) setSent((all) => [{ id, skillId, title, authorName: user.name, isMine: true }, ...all]);
    from.current = { id: skillId, pill: true };
    setSuggest(null); setToast({ text: `Sugestão enviada. “${short(title)}” espera a resposta de ${fn}.` }); refresh();
  };
  // aberta pela pílula: se a primeira sugestão estiver abaixo da dobra, a carta já abre rolada até ela
  const firstPending = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const li = firstPending.current, card = li?.closest<HTMLElement>('[role=dialog]');
    if (!open?.byPill || !li || !card) return;
    const box = card.getBoundingClientRect(), scale = box.width / card.offsetWidth || 1; // a carta ainda está crescendo
    const below = (li.getBoundingClientRect().bottom - box.bottom) / scale + 28;
    if (below > 0) card.scrollTop = below;
  }, [open]);
  const fn = firstName(person.name);
  const catName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? '';

  // Atualização otimista (PRD 6.2): a nota muda na hora; se o servidor falhar, só ela volta, e a tela oferece "Tentar de novo".
  const grade = async (s: SK, kind: GradeKind, n: number) => {
    const id = ++seq.current, key = `${s.id}:${kind}`;
    latest.current.set(key, id);
    setMarks((all) => [...all, { n: id, skillId: s.id, kind, value: n, saved: false }]); setWarn(null);
    try {
      const r = await fetch(`/api/people/${person.id}/ratings`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ skillId: s.id, [kind === 'self' ? 'selfScore' : 'managerScore']: n === 0 ? null : n }) });
      if (!r.ok) throw new Error();
      setMarks((all) => all.map((m) => (m.n === id ? { ...m, saved: true } : m)));
    } catch {
      setMarks((all) => all.filter((m) => m.n !== id));
      // se a pessoa já deu outra nota na mesma skill, tentar esta de novo apagaria a mais nova
      if (latest.current.get(key) === id) setWarn({ msg: 'Não deu para salvar a nota.', retry: () => grade(s, kind, n) });
    }
  };
  // Skills já avaliadas vêm primeiro (pelo que está salvo ao abrir a tela, para a carta não pular enquanto a pessoa dá a nota); a ordem original se mantém dentro de cada grupo.
  const [wasRated] = useState(() => new Set(initial.filter((x) => x.self > 0 || x.manager > 0).map((x) => x.id)));
  const shown = skills.filter((s) => cat === 'todas' || (cat === 'sem' ? !s.categoryId : s.categoryId === cat)).map((s, i) => ({ s, i })).sort((a, b) => Number(wasRated.has(b.s.id)) - Number(wasRated.has(a.s.id)) || a.i - b.i).map((x) => x.s);
  const rated = skills.filter((s) => s.self > 0), mrated = skills.filter((s) => s.manager > 0);
  const avg = rated.length ? rated.reduce((t, s) => t + s.self, 0) / rated.length : 0;
  const mavg = mrated.length ? mrated.reduce((t, s) => t + s.manager, 0) / mrated.length : 0;
  const gaps = skills.filter((s) => s.self > 0 && s.manager > 0 && s.self !== s.manager).length;
  const missing = skills.length - rated.length;
  const tabs: [string, string, number][] = [['todas', 'Todas', skills.length], ...categories.map((c) => [c.id, c.name, skills.filter((s) => s.categoryId === c.id).length] as [string, string, number])];
  if (skills.some((s) => !s.categoryId) && categories.length) tabs.push(['sem', 'Sem categoria', skills.filter((s) => !s.categoryId).length]);
  const cur = open ? skills.find((s) => s.id === open.id) ?? null : null;

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner alertsPage="skills" bg={YEL} icon={<BannerStar />} avatar={{ ...DEFAULT_AVATAR_CFG, ...(person.avatar ?? {}) }} tileBg="#D9B84B" tileHref={`/p/${projectId}/pessoas/${person.id}`}
          back={{ href: `/p/${projectId}/pessoas/${person.id}`, label: `${isOwn ? 'Meu perfil' : person.name}` }}
          title={isOwn ? 'Autoavaliação de skills' : `Skills ${fn.endsWith('a') ? 'da' : 'do'} ${fn}`}
          desc={isOwn ? 'Dê sua nota de 1 a 5 em cada carta. Toque no nome da skill para ver o que cada nível significa e as evidências do ciclo.' : `Nota de 1 a 5 por skill, lado a lado com a nota do manager.${canGrade ? ' Você dá a nota do manager.' : ''}`} />
        {warn && <InlineNotice action={{ label: 'Tentar de novo', onClick: warn.retry }}>{warn.msg}</InlineNotice>}
        {skills.length === 0 ? (
          <EmptyBox title="O projeto ainda não tem skills">
            <p>As skills são definidas por quem administra o projeto.</p>
            {user.role === 'MANAGER' && <CoopsLink href={`/admin/${projectId}`} style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>Ir para a Administração →</CoopsLink>}
          </EmptyBox>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-28)', alignItems: 'flex-start' }}>
            <div style={{ flex: '999 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
              <div role="tablist" aria-label="Categorias de skill" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
                {tabs.map(([id, text, n]) => { const on = cat === id; return <FilterPill key={id} on={on} onClick={() => setCat(id)}>{text} · {n}</FilterPill>; })}
              </div>
              <div ref={grid} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 'var(--sp-16)' }}>
                {shown.map((s) => {
                  const v = s.self, on = v > 0, ink = on ? 'var(--ink-900)' : 'var(--paper)', bg = on ? YEL : 'var(--ink-800)';
                  const diff = on && s.manager > 0 ? v - s.manager : null;
                  const gapBg = diff === null ? 'var(--ink-300)' : diff === 0 ? 'var(--deck-agente)' : diff > 0 ? 'var(--lilac-300)' : 'var(--deck-jornada)';
                  const tag = catName(s.categoryId);
                  return (
                    <Card as="article" key={s.id} size="grow" className="coops-card sk-carta" data-skill={s.id} bg={bg} style={{ padding: 'var(--sp-16)', ...(on ? {} : { border: `2px dashed ${YEL}`, boxShadow: 'none' }) }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-8)' }}>
                        <span style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>{tag && <span style={{ ...mono, fontSize: 'var(--fs-11)', fontWeight: 700, letterSpacing: '0.06em', color: on ? YEL : 'var(--ink-900)', background: ink, border: `1.5px solid ${ink}`, borderRadius: 'var(--r-pill)', padding: '4px 8px' }}>{tag.toUpperCase()}</span>}</span>
                        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', minWidth: 0, color: ink }}><span style={{ fontSize: 'var(--fs-38)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{on ? v : '—'}</span><span style={{ ...mono, fontSize: 'var(--fs-11)', textAlign: 'right', overflowWrap: 'anywhere' }}>{isOwn ? 'SUA NOTA' : `NOTA DE ${fn.toUpperCase()}`}</span></span>
                      </div>
                      <button type="button" className="ds-card-open" aria-haspopup="dialog" onClick={(e) => openSkill(s, e, false)} style={{ fontFamily: 'inherit', textAlign: 'left', background: 'transparent', border: 0, color: ink, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', cursor: 'pointer', marginTop: 'auto' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-6)', fontSize: 'var(--fs-20)', fontWeight: 700, lineHeight: 1.15 }}>{s.name}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></span>
                      </button>
                      <div role="group" aria-label={`Nota para ${s.name}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 'var(--sp-4)' }}>
                        {[1, 2, 3, 4, 5].map((n) => { const f = n <= v; const st = { fontFamily: mono.fontFamily, fontSize: 'var(--fs-13)', fontWeight: 700, height: isOwn ? 44 : 40, borderRadius: 'var(--r-10)', background: f ? (on ? 'var(--ink-900)' : YEL) : 'transparent', color: f ? YEL : ink, border: `2px solid ${on ? 'var(--ink-900)' : 'var(--ink-400)'}`, padding: 0 } as const;
                          return isOwn ? <button key={n} type="button" aria-label={`${s.name}: nota ${n}`} aria-pressed={v === n} onClick={() => grade(s, 'self', v === n ? 0 : n)} style={{ ...st, cursor: 'pointer' }}>{n}</button> : <span key={n} role="img" aria-label={`${s.name}: nota ${n}${v === n ? ' (resposta)' : ''}`} style={{ ...st, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{n}</span>; })}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', borderTop: `1.5px solid ${ink}`, paddingTop: 10, color: ink }}>
                        <span className="sk-linha">
                          <span style={{ fontSize: 'var(--fs-13)', whiteSpace: 'nowrap' }}>Manager: <strong>{s.manager || '—'}</strong></span>
                          {canGrade && (s.pending.length
                            ? <button type="button" className="sk-pill" data-espera aria-haspopup="dialog" aria-label={`${count(s.pending.length)} à espera em ${s.name}. Abrir a skill`} onClick={(e) => openSkill(s, e, true)}><span>{count(s.pending.length)}<b> à espera</b></span></button>
                            : isLow(s.manager) && <button type="button" className="sk-pill" aria-haspopup="dialog" aria-label={`Sugerir conteúdo para ${s.name}`} onClick={() => startSuggest(s, true)}><span>+ Sugerir<b> conteúdo</b></span></button>)}
                          <span style={{ ...mono, fontSize: 'var(--fs-11)', fontWeight: 700, color: 'var(--ink-900)', background: gapBg, border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-10)', padding: '3px 6px' }}>{diff === null ? '—' : diff === 0 ? '=' : diff > 0 ? `+${diff}` : String(diff)}</span>
                        </span>
                        {canGrade && <div role="group" aria-label={`Nota do manager para ${s.name}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 'var(--sp-4)' }}>
                          {[1, 2, 3, 4, 5].map((n) => { const f = n <= s.manager; return <button key={n} type="button" aria-label={`Manager em ${s.name}: nota ${n}`} aria-pressed={s.manager === n} onClick={() => grade(s, 'manager', s.manager === n ? 0 : n)} style={{ fontFamily: mono.fontFamily, fontSize: 'var(--fs-12)', fontWeight: 700, height: 44, borderRadius: 'var(--r-10)', background: f ? (on ? 'var(--ink-900)' : YEL) : 'transparent', color: f ? (on ? YEL : 'var(--ink-900)') : ink, border: `2px solid ${f && !on ? YEL : ink}`, padding: 0, cursor: 'pointer' }}>{n}</button>; })}
                        </div>}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
            <aside style={{ flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
              <div style={{ borderRadius: 'var(--r-26)', background: YEL, color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', boxShadow: '8px 8px 0 #B8962F' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <svg width="52" height="52" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M32 6l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 23l16-2z" /></svg>
                  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 'var(--fs-52)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{avg ? fmt(avg) : '—'}</span><span style={{ ...mono, fontSize: 'var(--fs-11)' }}>{isOwn ? 'SUA MÉDIA' : `MÉDIA ${fn.toUpperCase()}`} / 5</span></span>
                </div>
                <span style={{ fontSize: 'var(--fs-20)', fontWeight: 700, lineHeight: 1.2 }}>{missing ? `Falta avaliar ${missing} ${missing > 1 ? 'skills' : 'skill'}` : 'Tudo avaliado.'}</span>
                <span style={{ fontSize: 'var(--fs-14)', borderTop: '1.5px solid var(--ink-900)', paddingTop: 10 }}>{mavg ? `Média do manager ${fmt(mavg)} · ` : ''}{gaps} {gaps === 1 ? 'diferença' : 'diferenças'} com a nota do manager</span>
              </div>
              <span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)', lineHeight: 1.5 }}>Cada nota salva na hora. O manager vê a sua autoavaliação do ciclo {cycle.split('-')[1]} {cycle.split('-')[0]} e as diferenças viram pauta do 1:1.</span>
            </aside>
          </div>
        )}
      </div>
      {cur && open && (
        <FocusCard origin={open.rect} bg={YEL} ariaLabel={cur.name} onClose={() => setOpen(null)}>
          <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-12)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
                <span style={{ ...mono, fontSize: 'var(--fs-12)', color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>DECK DE SKILLS › SKILL</span>
                <h2 style={{ margin: 0, fontSize: 'var(--fs-34)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1 }}>{cur.name}</h2>
                {catName(cur.categoryId) && <span style={{ fontSize: 'var(--fs-16)' }}>{catName(cur.categoryId)}</span>}
              </div>
              <FocusClose onClick={() => setOpen(null)} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
              <Kicker>O QUE CADA NÍVEL SIGNIFICA</Kicker>
              {RUBRIC.map((t, i) => { const k = i + 1, me = cur.self === k, mg = cur.manager === k, hl = me || mg; const who = me && mg ? (isOwn ? 'VOCÊ + MANAGER' : `${fn.toUpperCase()} + MANAGER`) : me ? (isOwn ? 'VOCÊ' : fn.toUpperCase()) : mg ? 'MANAGER' : '';
                return <div key={k} style={{ display: 'flex', gap: 'var(--sp-12)', alignItems: 'center', borderRadius: 'var(--r-14)', background: hl ? 'color-mix(in srgb, var(--paper) 70%, transparent)' : 'transparent', border: `1.5px solid ${hl ? 'var(--ink-900)' : 'color-mix(in srgb, var(--ink-900) 30%, transparent)'}`, padding: '12px 14px' }}>
                  <span style={{ flex: '0 0 36px', height: 36, borderRadius: 'var(--r-10)', background: hl ? 'var(--ink-900)' : 'transparent', color: hl ? YEL : 'var(--ink-900)', border: '1.5px solid var(--ink-900)', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', ...mono, fontWeight: 700 }}>{k}</span>
                  <span style={{ flex: 1, fontSize: 'var(--fs-15)', lineHeight: 1.4 }}>{t}</span><span style={{ ...mono, fontSize: 'var(--fs-11)' }}>{who}</span></div>; })}
            </div>
            {(canGrade || cur.pending.length > 0) && <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
              {cur.pending.length > 0 && <>
                <Kicker id="sk-espera">{count(cur.pending.length).toUpperCase()} À ESPERA</Kicker>
                <ul className="sk-espera" role="list" aria-labelledby="sk-espera">{cur.pending.map((p, i) => <li key={p.id} ref={i ? undefined : firstPending}><strong>{p.title}</strong><span>Sugerido por {p.isMine ? 'você' : p.authorName}</span></li>)}</ul>
              </>}
              {canGrade ? <Button size="md" aria-haspopup="dialog" onClick={() => startSuggest(cur, false)}>{cur.pending.length ? 'Sugerir outro conteúdo' : 'Sugerir conteúdo'}</Button>
                : <ButtonLink size="md" href={`/p/${projectId}/pessoas/${person.id}/brain-gym`}>Responder no Brain gym</ButtonLink>}
            </div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
              <Kicker>EVIDÊNCIAS NO CICLO</Kicker>
              <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap' }}>
                <CoopsLink href={`/p/${projectId}/pessoas/${person.id}/eventos`} style={{ flex: '1 1 140px', textDecoration: 'none', color: 'var(--ink-900)', borderRadius: 'var(--r-14)', background: 'var(--lilac-300)', border: '2px solid var(--ink-900)', padding: 'var(--sp-12)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><span style={{ ...mono, fontSize: 'var(--fs-11)' }}>REGISTROS</span><span style={{ fontSize: 'var(--fs-14)', fontWeight: 600 }}>Ver eventos</span></CoopsLink>
                <CoopsLink href={`/p/${projectId}/pessoas/${person.id}/brain-gym`} style={{ flex: '1 1 140px', textDecoration: 'none', color: 'var(--ink-900)', borderRadius: 'var(--r-14)', background: 'var(--deck-brain)', border: '2px solid var(--ink-900)', padding: 'var(--sp-12)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><span style={{ ...mono, fontSize: 'var(--fs-11)' }}>BRAIN GYM</span><span style={{ fontSize: 'var(--fs-14)', fontWeight: 600 }}>{cur.gym ? `${cur.gym} ${cur.gym === 1 ? 'estudo ligado' : 'estudos ligados'}` : 'Nenhum estudo ligado'}</span></CoopsLink>
              </div>
            </div>
          </div>
        </FocusCard>
      )}
      {suggest && !suggest.type && <TypePicker suggest skill={suggest.skill} returnFocus={opener} onPick={(type) => setSuggest({ ...suggest, type })} onClose={() => setSuggest(null)} />}
      {suggest?.type && <StudyDeck personId={person.id} suggestTo={fn} skill={suggest.skill} returnFocus={opener} type={suggest.type} skills={[]} draft={drafts[suggest.skill.id] ?? null}
        onDraftChange={(d) => setDrafts((all) => ({ ...all, [suggest.skill.id]: d }))} onChangeType={() => setSuggest({ ...suggest, type: null })} onClose={() => setSuggest(null)} onSaved={(title, id) => onSent(suggest.skill.id, title, id)} />}
      <Toast message={toast} onEnd={() => setToast(null)} />
    </div>
  );
}
