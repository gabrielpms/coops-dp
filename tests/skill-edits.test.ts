import { describe, expect, it } from 'vitest';
import { addSkill, noSkillEdits, reapplySkillEdits, removalLines, removalQuestion, removeSkill, renameLines, renameSkill, skillChanges, skillEntries, skillNames, type SkillItem } from '@/components/wizard/skillEdits';

const base: SkillItem[] = [{ id: 'a', name: 'Pesquisa', ratedPeople: 2 }, { id: 'b', name: 'Visual', ratedPeople: 0 }, { id: 'c', name: 'Escrita', ratedPeople: 1 }];
const none = noSkillEdits();
const ren = (id: string, name: string, e = none) => { const r = renameSkill(base, e, id, name); expect(r.error).toBeNull(); return r.edits; };

describe('renomear', () => {
  it('mantém o id, a ordem e as notas', () => {
    const e = ren('a', '  Descoberta ');
    expect(skillEntries(base, e)[0]).toEqual({ id: 'a', name: 'Descoberta', was: 'Pesquisa', ratedPeople: 2 });
    expect(skillNames(base, e)).toEqual(['Descoberta', 'Visual', 'Escrita']);
    expect(skillChanges(e)).toEqual({ skillRenames: [{ id: 'a', name: 'Descoberta' }], skillRemovals: [] });
  });
  it('recusa vazio, repetido (sem diferenciar maiúsculas) e nome reservado', () => {
    expect(renameSkill(base, none, 'a', '  ').error).toMatch(/Escreva/);
    expect(renameSkill(base, none, 'a', 'visual')).toEqual({ edits: none, error: 'Já existe uma skill chamada Visual.' });
    expect(renameSkill(base, none, 'a', 'dados', ['Dados']).error).toMatch(/Dados/);
  });
  it('aceita mudar só maiúsculas ou acento, e voltar ao nome salvo não é mudança', () => {
    expect(ren('a', 'PESQUISA').renames).toHaveLength(1);
    expect(ren('a', 'Pesquisa', ren('a', 'Outra')).renames).toEqual([]);
  });
  it('permite trocar os nomes de duas skills', () => {
    const e = ren('b', 'Pesquisa', ren('a', 'Visual', ren('b', 'x')));
    expect(skillNames(base, e)).toEqual(['Visual', 'Pesquisa', 'Escrita']);
    expect(skillNames(base, reapplySkillEdits(base, { skillEdits: e }))).toEqual(['Visual', 'Pesquisa', 'Escrita']);
  });
});

describe('tirar e escrever de volta', () => {
  it('tirar marca a skill, com a confirmação das notas, e descarta a renomeação', () => {
    const e = removeSkill(base, ren('a', 'Descoberta'), 0, true);
    expect(skillChanges(e)).toEqual({ skillRenames: [], skillRemovals: [{ id: 'a', withRatings: true }] });
    expect(removalLines(base, e)).toEqual(['Descoberta, com as notas de 2 pessoas']);
  });
  it('escrever o mesmo nome traz a skill de volta, com o id', () => {
    const e = addSkill(base, removeSkill(base, none, 0, true), 'pesquisa');
    expect(e).toEqual(none);
    const back = addSkill(base, removeSkill(base, ren('a', 'Descoberta'), 0, true), 'Descoberta');
    expect(skillChanges(back)).toEqual({ skillRenames: [{ id: 'a', name: 'Descoberta' }], skillRemovals: [] });
    expect(addSkill(base, removeSkill(base, ren('a', 'Descoberta'), 0, true), 'Pesquisa')).toEqual(none);
  });
  it('skill nova entra no fim, não repete e sai sem virar remoção', () => {
    const e = addSkill(base, none, ' Dados ');
    expect(skillEntries(base, e)[3]).toMatchObject({ id: null, name: 'Dados' });
    expect(addSkill(base, e, 'DADOS')).toBe(e);
    expect(addSkill(base, e, ' ')).toBe(e);
    expect(removeSkill(base, e, 3)).toEqual(none);
  });
});

describe('reaplicar o rascunho nas skills atuais', () => {
  it('formato antigo não tira nenhuma skill e mantém as novas', () => {
    const e = reapplySkillEdits(base, { skills: ['pesquisa', 'Dados'] });
    expect(e.removals).toEqual([]);
    expect(skillNames(base, e)).toEqual(['Pesquisa', 'Visual', 'Escrita', 'Dados']);
  });
  it('formato novo: skill criada ou renomeada por outra pessoa depois do rascunho não some nem se duplica', () => {
    const draft = { skills: ['Pesquisa', 'Visual', 'Dados'], skillEdits: { renames: [], removals: [{ id: 'c', withRatings: true, name: 'Escrita' }], added: ['Dados'] } };
    const now = [{ id: 'a', name: 'Descoberta' }, base[1], base[2], { id: 'd', name: 'Facilitação' }];
    expect(skillNames(now, reapplySkillEdits(now, draft))).toEqual(['Descoberta', 'Visual', 'Facilitação', 'Dados']);
  });
  it('skill que ganhou nota sem confirmação volta para a lista', () => {
    const e = removeSkill(base, none, 1, false);
    expect(skillNames([base[0], { ...base[1], ratedPeople: 1 }], reapplySkillEdits([base[0], { ...base[1], ratedPeople: 1 }], { skillEdits: e }))).toContain('Visual');
  });
  it('desfaz renomeação para nome já usado e ignora ids e formatos desconhecidos', () => {
    const now = [...base, { id: 'd', name: 'Descoberta' }];
    expect(reapplySkillEdits(now, { skillEdits: ren('a', 'descoberta') }).renames).toEqual([]);
    expect(reapplySkillEdits(base, { skillEdits: { renames: [{ id: 'z', name: 'Z' }, null], removals: [{ id: 'z', withRatings: true, name: 'Z' }], added: 'x' } })).toEqual(none);
    expect(reapplySkillEdits(base, null)).toEqual(none);
  });
});

it('textos do resumo e da confirmação', () => {
  expect(renameLines(base, ren('a', 'Descoberta'))).toEqual(['Pesquisa → Descoberta']);
  expect(removalQuestion('Escrita', 1)).toContain('as notas de 1 pessoa nela');
});
