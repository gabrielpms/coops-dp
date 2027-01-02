'use client';
import { Input, TextArea } from '@/components/ds/Field';
import { Button } from '@/components/ds/Button';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from './QuestionDeck';
import { chipStyle, label, removableChip, segmentIcon } from '../ds/tokens';
import { SkillChips } from './parts';
import { useSkillEditor } from './useSkillEditor';
import { reapplySkillEdits, removalLines, renameLines, skillChanges, skillNames, type SkillEdits, type SkillItem } from './skillEdits';
import { DEFAULT_SKILLS, EMAIL_RE, INDICATOR_SUGGESTIONS, SEGMENTS } from '@/lib/validation';
import { request } from '@/components/net/request';

export type ProjectForm = {
  name: string; segment: string; tagline: string; strategy: string;
  indicators: string[]; competitors: string[]; links: string[]; skills: string[];
  invites: { name: string; email: string; position: 'IC' | 'MANAGER' }[];
  /** Só ao editar: o que mudou nas skills salvas. `skills` é sempre a lista final, já com isto aplicado. */
  skillEdits?: SkillEdits;
};
export const emptyProject = (): ProjectForm => ({ name: '', segment: '', tagline: '', strategy: '', indicators: [], competitors: [], links: [], skills: [], invites: [] }); // as sugestões (DEFAULT_SKILLS) não vêm marcadas: só entra o que a pessoa escolhe

const SCOPE = 'project';
const LAST = 6;
const POS_LABEL = { IC: 'IC', MANAGER: 'Manager' } as const;

type Saved = { id: string; [k: string]: unknown };

export type ProjectDraft = { form: ProjectForm; step: number };

export function ProjectDeck({ mode, projectId, initial, skillItems, draft, title, onClose, onSaved, onDraftChange }: {
  mode: 'create' | 'edit'; projectId?: string; initial?: ProjectForm; /** Só ao editar: as skills salvas do projeto, com o `id`. */ skillItems?: SkillItem[]; title?: string; onClose: () => void; onSaved: (project: any) => void;
  /** Rascunho já carregado junto com a página: o deck abre pronto, sem esperar o servidor. */
  draft?: ProjectDraft | null;
  /** Avisa quem abriu o deck do último rascunho, para a próxima abertura já vir atualizada. */
  onDraftChange?: (d: ProjectDraft | null) => void;
}) {
  const entityId = mode === 'edit' ? projectId ?? '' : '';
  const [base] = useState<SkillItem[]>(() => skillItems ?? []);
  const [form, setForm] = useState<ProjectForm>(() => {
    const f = draft?.form ? { ...emptyProject(), ...draft.form } : initial ?? emptyProject();
    if (mode !== 'edit') return f;
    // parte das skills atuais do projeto e reaplica o rascunho por cima
    const skillEdits = reapplySkillEdits(base, draft?.form);
    return { ...f, skillEdits, skills: skillNames(base, skillEdits) };
  });
  const [step, setStep] = useState(() => Math.min(LAST, draft?.step ?? 0));
  const [errs, setErrs] = useState<{ name?: boolean; segment?: boolean; skills?: boolean; invite?: boolean }>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [typed, setTyped] = useState({ ind: '', con: '', link: '', skill: '', pn: '', pe: '' });
  const [pos, setPos] = useState<'IC' | 'MANAGER'>('IC');
  const touched = useRef(false); // só grava rascunho depois que a pessoa mexe

  // ---- Rascunho persistente (PRD 6.2): salva com debounce de 600 ms ao digitar e na hora ao avançar
  const save = useCallback((f: ProjectForm, s: number) => {
    onDraftChange?.({ form: f, step: s });
    fetch('/api/drafts', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scope: SCOPE, entityId, payload: { form: f, step: s } }) }).catch(() => {});
  }, [entityId, onDraftChange]);

  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef({ form, step });
  latest.current = { form, step };
  useEffect(() => {
    if (!touched.current) return;
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => save(latest.current.form, latest.current.step), 600);
    return () => clearTimeout(debounce.current);
  }, [form, save]);
  useEffect(() => () => { if (touched.current) save(latest.current.form, latest.current.step); }, [save]);

  const set = (patch: Partial<ProjectForm>) => { touched.current = true; setForm((f) => ({ ...f, ...patch })); };
  const edits = form.skillEdits ?? reapplySkillEdits(base);
  const withEdits = (skillEdits: SkillEdits) => ({ skillEdits, skills: skillNames(base, skillEdits) });
  const skills = useSkillEditor({ base, edits, onChange: (e) => { set(withEdits(e)); if (skillNames(base, e).length) setErrs((x) => ({ ...x, skills: false })); }, confirmRatings: true });
  const trimmed = ({ skillEdits, ...f }: ProjectForm) => ({ ...f, ...(skillEdits && skillChanges(skillEdits)), name: f.name.trim(), segment: f.segment.trim(), tagline: f.tagline.trim(), strategy: f.strategy.trim() });

  const validate = (f: ProjectForm, to: number) => {
    if (to > 0 && !f.name.trim()) return { at: 0, flags: { name: true } };
    if (to > 0 && !f.segment.trim()) return { at: 0, flags: { segment: true } };
    if (to > 4 && !f.skills.length) return { at: 4, flags: { skills: true } };
    return null;
  };

  const submit = async () => {
    setBusy(true); setServerError(null);
    try {
      const res = await request(mode === 'edit' ? `/api/projects/${projectId}` : '/api/projects', {
        method: mode === 'edit' ? 'PATCH' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(trimmed(form)),
      });
      const data = await res.json();
      if (!res.ok) { setServerError(data.error ?? 'Não deu para salvar. Tente de novo.'); return; }
      touched.current = false; clearTimeout(debounce.current); onDraftChange?.(null);
      onSaved(data.project);
    } catch { setServerError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };

  const go = (k: number) => {
    touched.current = true;
    // nome em edição entra ao mudar de carta; se não servir, a carta fica aberta com o motivo
    const done = skills.settle();
    if (!done) return;
    const form = mode === 'edit' ? { ...latest.current.form, ...withEdits(done) } : latest.current.form;
    const target = Math.max(0, k);
    if (target > LAST) { const e = validate(form, 99); if (e) { setErrs(e.flags); setStep(e.at); return; } void submit(); return; }
    const e = validate(form, target);
    if (e) { setErrs(e.flags); setStep(e.at); save(form, e.at); return; }
    setErrs({}); setStep(target); save(form, target);
  };

  /** Fechar com um nome em edição guarda o que foi escrito no rascunho, se ele servir. */
  const close = () => {
    const done = mode === 'edit' && skills.chips.renaming ? skills.settle() : null;
    if (done) latest.current = { ...latest.current, form: { ...latest.current.form, ...withEdits(done) } };
    onClose();
  };

  const addTo = (field: 'indicators' | 'competitors' | 'links' | 'skills', key: 'ind' | 'con' | 'link' | 'skill') => {
    const v = typed[key].trim(); if (!v) return;
    if (field === 'skills' && mode === 'edit') skills.add(v);
    else if (!form[field].includes(v)) set({ [field]: [...form[field], v] } as Partial<ProjectForm>);
    setTyped((t) => ({ ...t, [key]: '' }));
    if (field === 'skills') setErrs((e) => ({ ...e, skills: false }));
  };
  const removeFrom = (field: 'indicators' | 'competitors' | 'links' | 'skills', i: number) => set({ [field]: form[field].filter((_, j) => j !== i) } as Partial<ProjectForm>);

  const Title = ({ children }: { children: ReactNode }) => <span style={{ fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15 }}>{children}</span>;
  const Help = ({ children }: { children: ReactNode }) => <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{children}</span>;
  const Err = ({ show, children }: { show?: boolean; children: ReactNode }) => (show ? <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600 }}>{children}</span> : null);
  const chips = (field: 'indicators' | 'competitors' | 'links' | 'skills', items: string[]) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
      {items.map((it, i) => (
        <button key={it} type="button" onClick={() => removeFrom(field, i)} aria-label={`Remover ${it}`} className="tw-chip" style={removableChip}>
          {it}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      ))}
    </div>
  );
  const addRow = (k: 'ind' | 'con' | 'link' | 'skill', field: 'indicators' | 'competitors' | 'links' | 'skills', ph: string, aria: string) => (
    <form onSubmit={(e) => { e.preventDefault(); addTo(field, k); }} style={{ display: 'flex', gap: 'var(--sp-8)' }}>
      <Input type="text" aria-label={aria} placeholder={ph} value={typed[k]} onChange={(e) => setTyped((t) => ({ ...t, [k]: e.target.value }))} style={{ flex: '1 1 auto' }} />
      <Button variant="dark" type="submit">Adicionar</Button>
    </form>
  );
  const Mono = ({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) => <label htmlFor={htmlFor} style={label()}>{children}</label>;

  const addInvite = () => {
    const name = typed.pn.trim(), email = typed.pe.trim().toLowerCase();
    if (!name || !EMAIL_RE.test(email)) { setErrs((e) => ({ ...e, invite: true })); return; }
    setErrs((e) => ({ ...e, invite: false }));
    if (!form.invites.some((i) => i.email === email)) set({ invites: [...form.invites, { name, email, position: pos }] });
    setTyped((t) => ({ ...t, pn: '', pe: '' }));
  };

  const n = form.invites.length;
  const cnt = (c: number, a: string, b: string) => (c ? `${c} ${c === 1 ? a : b}` : 'Nenhum ainda');
  const cards: DeckCard[] = [
    { id: 'empresa', bg: 'var(--lilac-300)', node: (<>
      <Title>Qual é a empresa?</Title><Help>O nome e o segmento aparecem na carta do projeto no hub.</Help>
      <Input id="pw-nome" type="text" aria-label="Nome da empresa" placeholder="Ex.: Nimbo Pay" value={form.name} onChange={(e) => { set({ name: e.target.value }); setErrs((x) => ({ ...x, name: false })); }} />
      <Err show={errs.name}>Escreva o nome da empresa para seguir.</Err>
      <Mono htmlFor="pw-segmento">SEGMENTO · ESCOLHA UM OU ESCREVA O SEU</Mono>
      <Input id="pw-segmento" type="text" maxLength={60} placeholder="Ex.: Seguros, Games, Setor público…" value={form.segment} onChange={(e) => { set({ segment: e.target.value }); setErrs((x) => ({ ...x, segment: false })); }} />
      <div role="group" aria-label="Atalhos de segmento" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
        {SEGMENTS.map((s) => { const on = form.segment.trim().toLowerCase() === s.toLowerCase(); return <button key={s} type="button" aria-pressed={on} className="tw-chip" onClick={() => { set({ segment: s }); setErrs((x) => ({ ...x, segment: false })); }} style={chipStyle(on)}>{s}</button>; })}
      </div>
      <Err show={errs.segment}>Escolha ou escreva o segmento para seguir.</Err>
      <Mono htmlFor="pw-desc">EM UMA FRASE · OPCIONAL</Mono>
      <Input id="pw-desc" type="text" placeholder="Ex.: Conta digital para quem abre a primeira conta" value={form.tagline} onChange={(e) => set({ tagline: e.target.value })} />
    </>) },
    { id: 'estrategia', bg: 'var(--paper)', optional: true, node: (<>
      <Title>Para onde a empresa está indo?</Title><Help>E como o design contribui. O agente usa isso para dar contexto às iniciativas.</Help>
      <TextArea aria-label="Estratégia da empresa" placeholder="Ex.: Ser a primeira conta de quem nunca teve banco, com abertura simples e educação financeira no próprio app." value={form.strategy} onChange={(e) => set({ strategy: e.target.value })} style={{ minHeight: 150 }} />
    </>) },
    { id: 'indicadores', bg: 'var(--deck-skills)', optional: true, node: (<>
      <Title>Quais são os indicadores-chave?</Title><Help>Os números que mostram se o produto vai bem. Orientam iniciativas e entregas.</Help>
      {addRow("ind", "indicators", "Ex.: Retenção em 30 dias", "Novo indicador")}
      {chips("indicators", form.indicators)}
      <span style={label()}>SUGESTÕES</span>
      <div role="group" aria-label="Sugestões de indicador" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
        {INDICATOR_SUGGESTIONS.filter((s) => !form.indicators.includes(s)).map((s) => <button key={s} type="button" className="tw-chip" onClick={() => set({ indicators: [...form.indicators, s] })} style={chipStyle(false)}>+ {s}</button>)}
      </div>
    </>) },
    { id: 'mercado', bg: 'var(--deck-brain)', optional: true, node: (<>
      <Title>Quem são os concorrentes?</Title><Help>Concorrentes e links de referência ajudam o agente a comparar soluções.</Help>
      {addRow("con", "competitors", "Ex.: Lume Bank", "Novo concorrente")}
      {chips("competitors", form.competitors)}
      <span style={label()}>REFERÊNCIAS · LINKS</span>
      {addRow("link", "links", "https://", "Novo link de referência")}
      {chips("links", form.links)}
    </>) },
    { id: 'skills', bg: 'var(--deck-skills)', node: (<>
      <Title>Quais skills o time desenvolve?</Title><Help>Escolha entre as sugestões ou escreva as suas. Depois você organiza em categorias na administração.</Help>
      {addRow("skill", "skills", "Ex.: Escrita de interface", "Nova skill")}
      {mode === 'edit' ? <><SkillChips {...skills.chips} /><Help>Toque no nome de uma skill para mudar. As notas acompanham o novo nome.</Help></> : chips("skills", form.skills)}
      <span style={label()}>SUGESTÕES</span>
      <div role="group" aria-label="Sugestões de skill" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
        {DEFAULT_SKILLS.filter((s) => !form.skills.some((x) => x.toLowerCase() === s.toLowerCase())).map((s) => <button key={s} type="button" className="tw-chip" onClick={() => { if (mode === 'edit') skills.add(s); else set({ skills: [...form.skills, s] }); setErrs((x) => ({ ...x, skills: false })); }} style={chipStyle(false)}>+ {s}</button>)}
      </div>
      <Err show={errs.skills}>Escolha pelo menos uma skill para seguir.</Err>
    </>) },
    { id: 'convites', bg: 'var(--deck-saude)', optional: true, node: (<>
      <Title>Quem entra na plataforma?</Title><Help>Cada pessoa ganha um link de convite. Depois de criar o projeto, copie os links em Administração › Usuários e envie. Dá para convidar mais gente depois.</Help>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', borderRadius: 'var(--r-14)', border: '1.5px solid var(--ink-900)', background: 'color-mix(in srgb, var(--paper) 55%, transparent)', padding: 'var(--sp-12)' }}>
        <div style={{ display: 'flex', gap: 'var(--sp-8)', flexWrap: 'wrap' }}>
          <Input type="text" aria-label="Nome da pessoa" placeholder="Nome" value={typed.pn} onChange={(e) => setTyped((t) => ({ ...t, pn: e.target.value }))} style={{ flex: '1 1 160px', width: 'auto' }} />
          <Input type="email" aria-label="E-mail da pessoa" placeholder="nome@empresa.com" value={typed.pe} onChange={(e) => setTyped((t) => ({ ...t, pe: e.target.value }))} style={{ flex: '1 1 200px', width: 'auto' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-8)', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-8)' }}>
            <span style={label()}>POSIÇÃO</span>
            <div role="radiogroup" aria-label="Posição" style={{ display: 'flex', gap: 'var(--sp-6)' }}>
              {(['IC', 'MANAGER'] as const).map((p) => <button key={p} type="button" role="radio" aria-checked={pos === p} className="tw-chip" onClick={() => setPos(p)} style={chipStyle(pos === p)}>{POS_LABEL[p]}</button>)}
            </div>
          </div>
          <Button variant="dark" size="md" onClick={addInvite}>Convidar</Button>
        </div>
      </div>
      <Err show={errs.invite}>Coloque nome e um e-mail válido para convidar.</Err>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
        {form.invites.map((it, i) => (
          <div key={it.email} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-10)', borderRadius: 'var(--r-12)', border: '1.5px solid var(--ink-900)', background: 'var(--paper)', padding: '8px 8px 8px 12px' }}>
            <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 'var(--fs-15)', fontWeight: 700 }}>{it.name}</span><span style={{ fontSize: 'var(--fs-12)' }}>{it.email}</span></span>
            <span style={{ ...label(11), border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '3px 8px' }}>{it.position}</span>
            <button type="button" aria-label={`Tirar ${it.name}`} onClick={() => set({ invites: form.invites.filter((_, j) => j !== i) })} style={{ flex: 'none', width: 44, height: 44, border: 0, background: 'transparent', cursor: 'pointer', color: 'var(--ink-900)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>
        ))}
      </div>
    </>) },
    { id: 'resumo', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>Confere o projeto?</Title>
      <Help>{n ? `Ao criar, ${n === 1 ? 'o link de convite fica' : `os ${n} links de convite ficam`} em Administração › Usuários, para você enviar.` : 'Dá para convidar pessoas depois, na gestão de time.'}</Help>
      <div style={{ display: 'flex', gap: 'var(--sp-16)', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div aria-hidden="true" style={{ flex: '0 0 220px', borderRadius: 'var(--r-18)', background: 'var(--paper)', border: '2px solid var(--ink-900)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <svg width="40" height="40" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={segmentIcon(form.segment)} /></svg>
            <span style={label(11, '0')}>{(form.segment || 'Segmento').toUpperCase()}</span>
          </span>
          <span style={{ fontSize: 'var(--fs-22)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{form.name || 'Nome da empresa'}</span>
          <span style={{ fontSize: 'var(--fs-12)', lineHeight: 1.35 }}>{form.tagline || 'A frase da empresa aparece aqui.'}</span>
          <span style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 'var(--sp-4)', borderTop: '1.5px solid var(--ink-900)', paddingTop: 8 }}>
            {[[0, 'squads'], [n, 'pessoas'], [0, 'iniciativas']].map(([v, l]) => <span key={l} style={{ display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: 'var(--fs-18)', fontWeight: 600 }}>{v}</b><span style={{ fontSize: 'var(--fs-11)' }}>{l}</span></span>)}
          </span>
        </div>
        <div style={{ flex: '1 1 240px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
          {[
            ['ESTRATÉGIA', form.strategy || 'Sem estratégia ainda'],
            ['INDICADORES-CHAVE', form.indicators.length ? form.indicators.join(', ') : 'Nenhum ainda'],
            ['MERCADO', `${cnt(form.competitors.length, 'concorrente', 'concorrentes')} · ${cnt(form.links.length, 'referência', 'referências').toLowerCase()}`],
            ['SKILLS', form.skills.join(', ')],
            ...(edits.renames.length ? [['SKILLS QUE MUDAM DE NOME', renameLines(base, edits).join('\n')]] : []),
            ...(edits.removals.length ? [['SKILLS QUE SAEM DO PROJETO', removalLines(base, edits).join('\n')]] : []),
            ['PESSOAS', n ? form.invites.map((x) => `${x.name.split(' ')[0]} (${x.position === 'IC' ? 'IC' : 'Manager'})`).join(', ') : 'Ninguém convidado ainda'],
          ].map(([k, v]) => <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', borderRadius: 'var(--r-12)', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', border: '1.5px solid var(--ink-900)', padding: '10px 12px' }}><span style={label(11)}>{k}</span><span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.4, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{v}</span></div>)}
        </div>
      </div>
    </>) },
  ];

  const heading = title ?? (mode === 'edit' ? 'Editar projeto' : 'Novo projeto');
  return (
    <BottomSheet tag={mode === 'edit' ? 'PROJETO · EDITAR' : 'PROJETO · NOVO'} title={heading} onClose={close}>
      <QuestionDeck tag={mode === 'edit' ? 'PROJETO · EDITAR' : 'PROJETO · NOVO'} cards={cards} step={step} onGo={go} busy={busy} busyLabel={mode === 'edit' ? 'Salvando…' : 'Criando projeto…'} error={serverError}
        nextLabel={step === LAST ? (mode === 'edit' ? 'Salvar alterações' : 'Criar projeto') : 'Próxima'} />
    </BottomSheet>
  );
}
export type { Saved };
