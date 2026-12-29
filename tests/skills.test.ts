import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  user: { id: 'u1', name: 'Dona', role: 'MANAGER' } as { id: string; name: string; role: string } | null,
  visible: true, update: vi.fn(), tellHealth: vi.fn(), draftDelete: vi.fn(), transaction: vi.fn(),
}));
vi.mock('@/lib/session', () => ({ sessionUser: async () => h.user }));
vi.mock('@/lib/notifications/healthChange', () => ({ watchHealthAccess: async () => h.tellHealth }));
vi.mock('@/lib/db', () => ({ db: {
  project: { findFirst: async () => (h.visible ? { id: 'p1', name: 'P' } : null), findUniqueOrThrow: async () => ({}) },
  skillCategory: { findFirst: async ({ where }: any) => (typeof where.id === 'string' ? { id: 'c1' } : null) },
  draft: { deleteMany: h.draftDelete }, $transaction: h.transaction,
} }));
vi.mock('@/lib/projects', async (orig) => ({ ...(await orig<typeof import('@/lib/projects')>()), updateProject: h.update, serializeProject: () => ({ id: 'p1' }) }));

import { PATCH as patchProject } from '@/app/api/projects/[id]/route';
import { PATCH as patchCategory } from '@/app/api/projects/[id]/categories/[cid]/route';
import { findSkill, planSkillChanges, renamedText, SkillConflict, SKILLS_STALE, syncProjectSkills } from '@/lib/skills';
import { categoryPatchSchema, projectPatchSchema, projectSchema } from '@/lib/validation';

const S = (id: string, name: string, ratedPeople = 0) => ({ id, name, ratedPeople });
const now = [S('a', 'Pesquisa', 2), S('b', 'Visual'), S('c', 'Dados')];
const names = (c: Parameters<typeof planSkillChanges>[1], from = now) => planSkillChanges(from, c).map((s) => s.name);

describe('renomear e tirar skills', () => {
  it('sem pedido nenhum, todas ficam', () => expect(names({})).toEqual(['Pesquisa', 'Visual', 'Dados']));
  it('renomeia pelo id, e aceita mudar só maiúsculas ou acento', () => {
    expect(names({ renames: [{ id: 'a', name: 'Descoberta' }] })).toEqual(['Descoberta', 'Visual', 'Dados']);
    expect(names({ renames: [{ id: 'a', name: 'PESQUISA' }, { id: 'b', name: 'Visuál' }] })).toEqual(['PESQUISA', 'Visuál', 'Dados']);
  });
  it('recusa nome de outra skill, sem diferenciar maiúsculas, e dois pedidos com o mesmo nome', () => {
    expect(() => names({ renames: [{ id: 'a', name: 'visual' }] })).toThrow('Já existe uma skill chamada visual.');
    expect(() => names({ renames: [{ id: 'a', name: 'X' }, { id: 'b', name: 'x' }] })).toThrow(/^Já existe uma skill chamada/);
  });
  it('aceita trocar os nomes entre si e usar o nome de uma que sai', () => {
    expect(names({ renames: [{ id: 'a', name: 'Visual' }, { id: 'b', name: 'Pesquisa' }] })).toEqual(['Visual', 'Pesquisa', 'Dados']);
    expect(names({ renames: [{ id: 'a', name: 'Visual' }], removals: [{ id: 'b', withRatings: false }] })).toEqual(['Visual', 'Dados']);
  });
  it('só tira skill com nota se a pessoa confirmou', () => {
    expect(() => names({ removals: [{ id: 'a', withRatings: false }] })).toThrow('A skill Pesquisa recebeu notas depois que você abriu esta tela. Recarregue a página para conferir.');
    expect(names({ removals: [{ id: 'a', withRatings: true }, { id: 'b', withRatings: false }] })).toEqual(['Dados']);
  });
  it('recusa id de fora do projeto, repetido ou nas duas listas', () => {
    for (const c of [{ renames: [{ id: 'z', name: 'X' }] }, { removals: [{ id: 'z', withRatings: true }] }, { renames: [{ id: 'a', name: 'X' }, { id: 'a', name: 'Y' }] }, { renames: [{ id: 'a', name: 'X' }], removals: [{ id: 'a', withRatings: true }] }])
      expect(() => names(c)).toThrow(SKILLS_STALE);
  });
  it('nomes que já eram repetidos no projeto não impedem outras mudanças', () => {
    expect(names({ renames: [{ id: 'c', name: 'Métricas' }] }, [S('a', 'Visual'), S('b', 'visual'), S('c', 'Dados')])).toEqual(['Visual', 'visual', 'Métricas']);
  });
});

describe('textos que citam a skill', () => {
  const swap = [{ from: 'Pesquisa', name: 'Visual' }, { from: 'Visual', name: 'Pesquisa' }, { from: '100% foco', name: 'Foco' }];
  it('na troca, cada texto muda uma vez só, sem diferenciar maiúsculas', () => {
    expect(renamedText(swap, 'PESQUISA')).toBe('Visual');
    expect(renamedText(swap, 'Visual')).toBe('Pesquisa');
  });
  it('texto que não é o nome inteiro não muda, nem com % no nome', () => {
    expect(renamedText(swap, 'Pesquisa com usuários')).toBeNull();
    expect(renamedText(swap, '100 vezes foco')).toBeNull();
  });
  it('com "Visual" e "visual" no projeto, segue a de nome idêntico', () => {
    const kept = [{ from: 'Visual', name: 'Interface' }, { from: 'visual', name: 'visual' }];
    expect(renamedText(kept, 'visual')).toBeNull();
    expect(renamedText(kept, 'Visual')).toBe('Interface');
    expect(findSkill([{ name: 'Visual' }, { name: 'visual' }], 'visual')).toEqual({ name: 'visual' });
  });
});

it('a lista do projeto cria o que falta, ordena e deixa no fim o que não veio', async () => {
  const pos: Record<string, number> = {}, created: string[] = [];
  const tx: any = { skill: { create: async ({ data }: any) => { created.push(data.name); return { id: `novo-${data.name}`, name: data.name }; }, update: async ({ where, data }: any) => { pos[where.id] = data.position; } } };
  await syncProjectSkills(tx, 'p1', now, ['dados', 'Escrita', 'escrita', 'Pesquisa']);
  expect(created).toEqual(['Escrita']);
  expect(pos).toEqual({ c: 0, 'novo-Escrita': 1, a: 2, b: 3 });
});

const id = '3f0c1f5e-8a55-4c0e-9d53-0d6f7a1b2c3d';
const project = { name: 'Nimbus', segment: 'Fintech', skills: ['A'] };
describe('schemas', () => {
  it('os campos novos são opcionais na edição e não existem na criação', () => {
    expect(projectPatchSchema.parse(project)).toMatchObject({ skillRenames: [], skillRemovals: [] });
    expect(projectSchema.parse({ ...project, skillRemovals: [{ id, withRatings: true }] })).not.toHaveProperty('skillRemovals');
    expect(categoryPatchSchema.parse({ name: 'C', skills: ['a'] }).skillRenames).toEqual([]);
  });
  it('apara o nome, recusa vazio e respeita o limite de cada rota', () => {
    const r = (name: string) => ({ skillRenames: [{ id, name }] });
    expect(projectPatchSchema.parse({ ...project, ...r('  B ') }).skillRenames[0].name).toBe('B');
    expect(projectPatchSchema.safeParse({ ...project, ...r('  ') }).error?.issues[0].message).toBe('Escreva o nome da skill.');
    expect(projectPatchSchema.safeParse({ ...project, ...r('x'.repeat(200)) }).success).toBe(true);
    expect(projectPatchSchema.safeParse({ ...project, ...r('x'.repeat(201)) }).success).toBe(false);
    expect(categoryPatchSchema.safeParse({ name: 'C', skills: ['a'], ...r('x'.repeat(81)) }).success).toBe(false);
    expect(projectPatchSchema.safeParse({ ...project, skillRemovals: [{ id }] }).success).toBe(false);
  });
});

describe('rotas', () => {
  beforeEach(() => { h.user = { id: 'u1', name: 'Dona', role: 'MANAGER' }; h.visible = true; for (const f of [h.update, h.tellHealth, h.draftDelete, h.transaction]) f.mockReset(); });
  const req = (body: unknown) => new Request('http://x', { method: 'PATCH', body: JSON.stringify(body) });
  const onProject = (body: unknown = project) => patchProject(req(body), { params: Promise.resolve({ id: 'p1' }) });
  const onCategory = (body: unknown = { name: 'C', skills: ['a'] }) => patchCategory(req(body), { params: Promise.resolve({ id: 'p1', cid: 'c1' }) });

  it('recusa das skills vira 409, sem aviso e sem apagar o rascunho', async () => {
    h.update.mockRejectedValue(new SkillConflict(SKILLS_STALE));
    const r = await onProject();
    expect([r.status, (await r.json()).error]).toEqual([409, SKILLS_STALE]);
    expect(h.tellHealth).not.toHaveBeenCalled();
    expect(h.draftDelete).not.toHaveBeenCalled();
    h.transaction.mockRejectedValue(new SkillConflict(SKILLS_STALE));
    expect((await onCategory()).status).toBe(409);
  });
  it('IC recebe 403, quem é de outro projeto 404 e nome vazio 400, sem salvar', async () => {
    const bad = { ...project, skillRenames: [{ id, name: ' ' }] };
    expect([(await onProject(bad)).status, (await onCategory(bad)).status]).toEqual([400, 400]);
    h.user!.role = 'IC';
    expect([(await onProject()).status, (await onCategory()).status]).toEqual([403, 403]);
    h.visible = false;
    expect([(await onProject()).status, (await onCategory()).status]).toEqual([404, 404]);
    expect(h.update).not.toHaveBeenCalled();
    expect(h.transaction).not.toHaveBeenCalled();
  });
  it('salvou: avisa quem precisa e apaga o rascunho', async () => {
    expect((await onProject()).status).toBe(200);
    expect(h.tellHealth).toHaveBeenCalledOnce();
    expect(h.draftDelete).toHaveBeenCalledOnce();
  });
});
