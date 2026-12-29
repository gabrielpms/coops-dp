/**
 * O que a pessoa mudou nas skills de um projeto antes de salvar. Cada skill salva é reconhecida pelo `id`:
 * mudar o nome nunca vira "tirar uma e pôr outra", e tirar é sempre um pedido explícito.
 */
export type SkillItem = { id: string; name: string; ratedPeople?: number };
export type SkillRename = { id: string; name: string };
/** `withRatings`: a pessoa confirmou perder as notas. `name`: como a skill se chamava na tela ao sair, para reconhecê-la se for escrita de volta. */
export type SkillRemoval = { id: string; withRatings: boolean; name: string };
export type SkillEdits = { renames: SkillRename[]; removals: SkillRemoval[]; added: string[] };
/** Skill como aparece na tela. `id: null` é a escrita agora, ainda não salva; `was` é o nome salvo. */
export type SkillEntry = { id: string | null; name: string; was: string | null; ratedPeople: number };

export const noSkillEdits = (): SkillEdits => ({ renames: [], removals: [], added: [] });
const key = (s: string) => s.trim().toLowerCase();
const same = (a: string, b: string) => key(a) === key(b);

/** As skills que ficam, na ordem do projeto, e as novas no fim. */
export function skillEntries(base: SkillItem[], e: SkillEdits): SkillEntry[] {
  const kept = base.filter((b) => !e.removals.some((r) => r.id === b.id))
    .map((b) => ({ id: b.id, name: e.renames.find((r) => r.id === b.id)?.name ?? b.name, was: b.name, ratedPeople: b.ratedPeople ?? 0 }));
  return [...kept, ...e.added.map((name) => ({ id: null, name, was: null, ratedPeople: 0 }))];
}
export const skillNames = (base: SkillItem[], e: SkillEdits) => skillEntries(base, e).map((s) => s.name);

/** Escreve uma skill. Se for uma que acabou de sair, ela volta com o `id` (e as notas), em vez de nascer outra vazia. */
export function addSkill(base: SkillItem[], e: SkillEdits, typed: string): SkillEdits {
  const name = typed.trim();
  if (!name || skillEntries(base, e).some((s) => same(s.name, name))) return e;
  const byShown = e.removals.findLast((r) => same(r.name, name));
  const back = byShown ?? e.removals.findLast((r) => base.some((b) => b.id === r.id && same(b.name, name)));
  if (!back) return { ...e, added: [...e.added, name] };
  const saved = base.find((b) => b.id === back.id)?.name;
  const removals = e.removals.filter((r) => r !== back);
  // volta com o nome que tinha na tela; escrever o nome salvo desfaz também a renomeação
  return { ...e, removals, renames: byShown && byShown.name !== saved ? [...e.renames, { id: back.id, name: byShown.name }] : e.renames };
}

/** Tira a skill na posição `i` da lista da tela. */
export function removeSkill(base: SkillItem[], e: SkillEdits, i: number, withRatings = false): SkillEdits {
  const s = skillEntries(base, e)[i];
  if (!s) return e;
  if (s.id === null) return { ...e, added: e.added.filter((n) => n !== s.name) };
  return { ...e, renames: e.renames.filter((r) => r.id !== s.id), removals: [...e.removals, { id: s.id, withRatings, name: s.name }] };
}

/** Muda o nome de uma skill salva. `reserved`: nomes do projeto que não estão nesta tela. */
export function renameSkill(base: SkillItem[], e: SkillEdits, id: string, typed: string, reserved: string[] = []): { edits: SkillEdits; error: string | null } {
  const name = typed.trim();
  if (!name) return { edits: e, error: 'Escreva o nome da skill.' };
  const taken = [...skillEntries(base, e).filter((s) => s.id !== id).map((s) => s.name), ...reserved].find((n) => same(n, name));
  if (taken) return { edits: e, error: `Já existe uma skill chamada ${taken}.` };
  const rest = e.renames.filter((r) => r.id !== id);
  return { edits: { ...e, renames: base.some((b) => b.id === id && b.name === name) ? rest : [...rest, { id, name }] }, error: null };
}

const list = <T,>(v: unknown, ok: (x: any) => boolean): T[] => (Array.isArray(v) ? v.filter((x) => x && ok(x)) : []);

/**
 * Reaplica um rascunho sobre as skills atuais do projeto. O que não cabe mais é deixado de lado:
 * - rascunho no formato antigo (só nomes) não tira nenhuma skill;
 * - skill que saía sem aviso e ganhou nota depois volta para a lista, para a pessoa confirmar;
 * - renomeação para um nome que outra skill passou a usar é desfeita.
 */
export function reapplySkillEdits(base: SkillItem[], draft?: { skills?: unknown; skillEdits?: unknown } | null): SkillEdits {
  if (!draft) return noSkillEdits();
  const d = draft.skillEdits as Partial<Record<keyof SkillEdits, unknown>> | null | undefined;
  const find = (id: string) => base.find((b) => b.id === id);
  const removals = list<SkillRemoval>(d?.removals, (r) => typeof r.name === 'string' && !!find(r.id) && (!!r.withRatings || !find(r.id)!.ratedPeople));
  let renames = list<SkillRename>(d?.renames, (r) => typeof r.name === 'string' && !!r.name.trim() && !!find(r.id) && find(r.id)!.name !== r.name && !removals.some((x) => x.id === r.id));
  for (;;) {
    const now = skillEntries(base, { renames, removals, added: [] });
    const clash = renames.find((r) => now.some((s) => s.id !== r.id && same(s.name, r.name)));
    if (!clash) break;
    renames = renames.filter((r) => r !== clash);
  }
  const start: SkillEdits = { renames, removals, added: [] };
  const names = list<string>(d ? d.added : draft.skills, (n) => typeof n === 'string');
  return names.reduce<SkillEdits>((e, n) => (n.trim() && !skillEntries(base, e).some((s) => same(s.name, n)) ? { ...e, added: [...e.added, n.trim()] } : e), start);
}

/** Os campos que vão para o servidor junto da lista final de nomes. */
export const skillChanges = (e: SkillEdits) => ({ skillRenames: e.renames.map(({ id, name }) => ({ id, name })), skillRemovals: e.removals.map(({ id, withRatings }) => ({ id, withRatings })) });

export const ratedText = (n: number) => `as notas de ${n} ${n === 1 ? 'pessoa' : 'pessoas'}`;
export const removalQuestion = (name: string, n: number) => `Tirar a skill "${name}"? Ao salvar o projeto, ${ratedText(n)} nela, em todos os ciclos, são apagadas. Não dá para desfazer.`;
/** Linhas do resumo: o que sai do projeto e o que muda de nome. */
export const removalLines = (base: SkillItem[], e: SkillEdits) => e.removals.map((r) => { const n = base.find((b) => b.id === r.id)?.ratedPeople ?? 0; return n ? `${r.name}, com ${ratedText(n)}` : r.name; });
export const renameLines = (base: SkillItem[], e: SkillEdits) => e.renames.map((r) => `${base.find((b) => b.id === r.id)?.name} → ${r.name}`);
