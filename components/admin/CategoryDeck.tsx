'use client';
import { Input } from '@/components/ds/Field';
import { Button } from '@/components/ds/Button';
import { useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '../wizard/useDeckDraft';
import { AddRow, ChipList, Err, Help, SkillChips, SummaryRow, Title } from '../wizard/parts';
import { useSkillEditor } from '../wizard/useSkillEditor';
import { noSkillEdits, renameLines, skillChanges, skillNames, type SkillEdits, type SkillItem } from '../wizard/skillEdits';
import { chipStyle, label } from '../ds/tokens';
import { CATEGORY_SUGGESTIONS } from '@/lib/validation';
import { request } from '@/components/net/request';

export type CategoryForm = { name: string; skills: string[]; /** Só ao editar: o que mudou nas skills salvas. */ skillEdits?: SkillEdits };
export type CategoryDraft = Draft<CategoryForm>;
export type CategoryView = { id: string; name: string; skills: string[]; skillItems: SkillItem[] };
const LAST = 2;

/** Categoria de skill: criar (com rascunho) ou editar/remover (sem rascunho: o valor de partida é o registro). */
export function CategoryDeck({ projectId, editing, loose, looseItems, otherSkills, draft, onDraftChange, onClose, onSaved }: {
  projectId: string; editing: CategoryView | null; loose: string[]; looseItems: SkillItem[];
  /** Skills das outras categorias: não dá para usar o nome delas ao renomear. */
  otherSkills: string[]; draft: CategoryDraft | null; onDraftChange: (d: CategoryDraft | null) => void; onClose: () => void; onSaved: () => void;
}) {
  // Ao editar, as sem categoria começam "fora": entrar na categoria é voltar, com o mesmo `id`. Aqui sair não apaga nada.
  const [base] = useState<SkillItem[]>(() => (editing ? [...editing.skillItems, ...looseItems] : []));
  const [start] = useState<SkillEdits>(() => ({ ...noSkillEdits(), removals: looseItems.map((s) => ({ id: s.id, name: s.name, withRatings: false })) }));
  const d = useDeckDraft<CategoryForm>({ scope: 'category', entityId: projectId, empty: editing ? { name: editing.name, skills: editing.skills, skillEdits: start } : { name: '', skills: [] }, draft: editing ? null : draft, last: LAST, onDraftChange, persist: !editing });
  const { form, set } = d;
  const [errs, setErrs] = useState<{ name?: boolean; skills?: boolean }>({});
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const TAG = editing ? 'SKILLS · EDITAR CATEGORIA' : 'SKILLS · NOVA CATEGORIA';

  const edits = form.skillEdits ?? start;
  const outside = editing ? base.filter((b) => edits.removals.some((r) => r.id === b.id)).map((b) => b.name) : loose.filter((s) => !form.skills.includes(s));
  const skills = useSkillEditor({ base, edits, reserved: [...outside, ...otherSkills], onChange: (e) => { set({ skillEdits: e, skills: skillNames(base, e) }); setErrs((x) => ({ ...x, skills: false })); } });

  const validate = (to: number) => {
    if (to > 0 && !form.name.trim()) return { at: 0, flags: { name: true } };
    if (to > 1 && !form.skills.length) return { at: 1, flags: { skills: true } };
    return null;
  };
  const call = async (method: 'POST' | 'PATCH' | 'DELETE') => {
    setBusy(true); setServerError(null);
    try {
      const url = editing ? `/api/projects/${projectId}/categories/${editing.id}` : `/api/projects/${projectId}/categories`;
      const r = await request(url, { method, headers: { 'content-type': 'application/json' }, ...(method === 'DELETE' ? {} : { body: JSON.stringify({ name: form.name.trim(), skills: form.skills, ...(editing && { skillRenames: skillChanges(edits).skillRenames }) }) }) });
      const data = await r.json();
      if (!r.ok) { setServerError(data.error ?? 'Não deu para salvar. Tente de novo.'); return; }
      d.done(); onSaved();
    } catch { setServerError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const go = (k: number) => {
    if (!skills.settle()) return; // nome em edição que não serve: a carta fica aberta com o motivo
    const to = Math.max(0, k);
    const e = validate(to > LAST ? 99 : to);
    if (e) { setErrs(e.flags); d.goTo(e.at); return; }
    setErrs({});
    if (to > LAST) { void call(editing ? 'PATCH' : 'POST'); return; }
    d.goTo(to);
  };
  const addSkill = () => { const v = typed.trim(); if (!v) return; if (editing) skills.add(v); else if (!form.skills.some((s) => s.toLowerCase() === v.toLowerCase())) set({ skills: [...form.skills, v] }); setTyped(''); setErrs((x) => ({ ...x, skills: false })); };

  const cards: DeckCard[] = [
    { id: 'nome', bg: 'var(--deck-brain)', node: (<>
      <Title>Como a categoria se chama?</Title><Help>Ela agrupa as skills no deck de Skills de cada pessoa.</Help>
      <Input type="text" aria-label="Nome da categoria" placeholder="Ex.: Pesquisa e descoberta" value={form.name} onChange={(e) => { set({ name: e.target.value }); setErrs((x) => ({ ...x, name: false })); }} />
      <Err show={errs.name}>Escreva o nome da categoria para seguir.</Err>
      <span style={label()}>SUGESTÕES</span>
      <div role="group" aria-label="Sugestões de categoria" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>{CATEGORY_SUGGESTIONS.map((s) => <button key={s} type="button" aria-pressed={form.name === s} className="tw-chip" onClick={() => { set({ name: s }); setErrs((x) => ({ ...x, name: false })); }} style={chipStyle(form.name === s)}>{s}</button>)}</div>
    </>) },
    { id: 'skills', bg: 'var(--deck-skills)', node: (<>
      <Title>Quais skills entram nela?</Title><Help>{editing ? 'Toque no nome de uma skill para mudar: as notas acompanham o novo nome. O × tira a skill da categoria.' : 'Escreva e toque em Adicionar. Toque numa skill para tirar.'}</Help>
      <AddRow value={typed} onChange={setTyped} onAdd={addSkill} placeholder="Ex.: Entrevistas" aria="Nova skill" />
      {editing ? <SkillChips {...skills.chips} maxLength={80} /> : <ChipList items={form.skills} onRemove={(i) => set({ skills: form.skills.filter((_, j) => j !== i) })} />}
      {outside.length > 0 && <>
        <span style={label()}>SKILLS DO PROJETO SEM CATEGORIA</span>
        <div role="group" aria-label="Skills sem categoria" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>{outside.map((s) => <button key={s} type="button" className="tw-chip" onClick={() => { if (editing) skills.add(s); else set({ skills: [...form.skills, s] }); setErrs((x) => ({ ...x, skills: false })); }} style={chipStyle(false)}>+ {s}</button>)}</div></>}
      <Err show={errs.skills}>Adicione pelo menos uma skill para seguir.</Err>
    </>) },
    { id: 'resumo', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>Confere a categoria?</Title><Help>{editing ? 'As skills tiradas ficam sem categoria, mas continuam no projeto.' : 'As skills aparecem no deck de Skills de cada pessoa do projeto.'}</Help>
      <SummaryRow k={`CATEGORIA · ${form.skills.length} ${form.skills.length === 1 ? 'SKILL' : 'SKILLS'}`} v={`${form.name || 'Nome da categoria'}: ${form.skills.join(', ') || '—'}`} />
      {edits.renames.length > 0 && <SummaryRow k="MUDAM DE NOME" v={renameLines(base, edits).join('\n')} />}
      {editing && <Button variant="outline" size="compact" disabled={busy} onClick={() => { if (window.confirm(`Remover a categoria "${editing.name}"? As skills continuam no projeto, sem categoria.`)) void call('DELETE'); }} style={{ alignSelf: 'flex-start' }}>Remover esta categoria</Button>}
    </>) },
  ];
  return (
    <BottomSheet tag={TAG} title={editing ? 'Editar categoria' : 'Nova categoria'} onClose={onClose}>
      <QuestionDeck tag={TAG} cards={cards} step={d.step} onGo={go} busy={busy} busyLabel="Salvando…" error={serverError} nextLabel={d.step === LAST ? (editing ? 'Salvar categoria' : 'Criar categoria') : 'Próxima'} />
    </BottomSheet>
  );
}
