import { describe, expect, it, vi } from 'vitest';
import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push() {}, replace() {}, refresh() {} }) }));

import { dropLevelsText, removePositionText } from '@/components/admin/positionConfirm';
import { PositionDetail, PositionTag } from '@/components/person/PositionTag';
import { personPosition, type PositionView } from '@/lib/positions';

const levels = [{ id: 'j', name: 'Júnior', responsibilities: 'Executa.', people: 1 }, { id: 'p', name: 'Pleno', responsibilities: '', people: 2 }, { id: 's', name: 'Sênior', responsibilities: 'Lidera.', people: 3 }, { id: 'e', name: 'Staff', responsibilities: '', people: 0 }];
const pd: PositionView = { id: 'pd', name: 'Product Designer', responsibilities: '', levels, people: 6 };

describe('Administração · confirmações', () => {
  it('remover a posição diz quantas pessoas ficam sem ela', () => {
    expect(removePositionText({ name: 'X', people: 0 })).toBe('Remover a posição "X"? Os níveis e as descrições dela também saem.');
    expect(removePositionText({ name: 'X', people: 1 })).toContain('? 1 pessoa fica sem posição e sem nível. ');
    expect(removePositionText({ name: 'X', people: 3 })).toBe('Remover a posição "X"? 3 pessoas ficam sem posição e sem nível. Os níveis e as descrições da posição também saem.');
  });
  it('salvar sem níveis soma as pessoas e cita só os que têm alguém', () => {
    const without = (...ids: string[]) => dropLevelsText(levels, levels.filter((l) => !ids.includes(l.id)));
    expect(without('j')).toBe('Salvar sem o nível "Júnior"? 1 pessoa fica só com a posição, até um manager escolher outro nível.');
    expect(without('p', 's', 'e')).toBe('Salvar sem os níveis "Pleno" e "Sênior"? 5 pessoas ficam só com a posição, até um manager escolher outro nível.');
    expect([without(), without('e')]).toEqual([null, null]);
  });
  it('tirar e recolocar o mesmo nome não pergunta', () => {
    expect(dropLevelsText(levels, [...levels.filter((l) => l.id !== 'p'), { name: 'pleno' }])).toBeNull();
  });
});

describe('perfil · tag no banner', () => {
  const person = { id: 'm', name: 'Marina Duarte', title: 'Product Designer', hasAccount: true };
  const html = (over: Partial<ComponentProps<typeof PositionTag>>, title = person.title) => renderToStaticMarkup(createElement(PositionTag, { projectId: 'p1', person: { ...person, title }, goals: 0, position: null, positions: null, projectHasPositions: false, ...over }));
  const role = (title: string, level: string | null = 'p') => html({ position: personPosition(pd, level) }, title).match(/<span>(.*?)<\/span>/)?.[1];
  it('sem posição: cada um lê o seu texto, e quem não tem o que fazer só vê o cargo', () => {
    expect(html({})).not.toMatch(/<button|<a |liderança/);
    expect(html({ projectHasPositions: true })).toContain('A liderança ainda não definiu o seu nível.');
    expect(html({ projectHasPositions: true })).not.toMatch(/<button|<a /);
    expect(html({ positions: [pd] })).toContain('+ Definir posição');
    expect(html({ positions: [pd] })).not.toContain('A liderança');
    expect(html({ positions: [] })).toContain('href="/admin/p1?aba=posicoes"');
  });
  it('a tag abre uma janela, com nome completo, e não diz que expande', () => {
    for (const positions of [null, [pd]]) expect(html({ position: personPosition(pd, 'p'), positions })).toContain('aria-haspopup="dialog" aria-label="Nível: Pleno. Posição: Product Designer. Ver detalhes"');
    expect(html({ position: personPosition(pd, null) })).toContain('aria-label="Falta o nível. Posição: Product Designer. Ver detalhes"');
    expect(html({ position: personPosition(pd, 'p') })).not.toContain('aria-expanded');
  });
  it('a escada tem um degrau por nível, de 2 a 6', () => {
    const steps = (n: number, at: number) => { const h = html({ position: personPosition({ ...pd, levels: Array.from({ length: n }, (_, k) => ({ id: `${k}`, name: `N${k}`, responsibilities: '' })) }, `${at}`) }); return [h.match(/<i /g)?.length ?? 0, h.match(/data-on/g)?.length ?? 0]; };
    expect([steps(1, 0), steps(2, 0), steps(6, 2), steps(7, 2), steps(12, 4), steps(3, 9)]).toEqual([[0, 0], [2, 1], [6, 3], [0, 0], [0, 0], [0, 0]]);
  });
  it('o cargo não repete o nível, e sem cargo entra a posição', () => {
    expect([role('Product Designer Pleno'), role('Designer · pleno '), role('Designer de Pagamentos'), role('Supleno'), role(''), role('Pleno')]).toEqual(['Product Designer', 'Designer', 'Designer de Pagamentos', 'Supleno', 'Product Designer', 'Product Designer']);
    expect(role('Product Designer Pleno', null)).toBe('Product Designer Pleno');
    expect(html({}, '')).toContain('Sem cargo ainda');
  });
});

describe('perfil · carta Posição e nível', () => {
  const html = (position: PositionView, level: string | null, over: Partial<ComponentProps<typeof PositionDetail>> = {}) => renderToStaticMarkup(createElement(PositionDetail, { position: personPosition(position, level)!, first: null, goals: 0, jornada: '/jornada', admin: '/admin/p1?aba=posicoes', onClose() {}, onChange() {}, ...over }));
  const count = (h: string, t: string) => h.split(t).length - 1;
  const full = { ...pd, responsibilities: 'Desenha fluxos.\nTesta soluções.' };
  it('a pessoa e o manager leem o mesmo; só o manager vê ações', () => {
    const own = html(full, 'j'), manager = html(full, 'j', { first: 'Marina' });
    for (const h of [own, manager]) for (const t of ['Product Designer · nível 1 de 4', 'O que falta para Pleno', 'Sem descrição ainda.', 'O que Júnior entrega', 'Executa.', 'RESPONSABILIDADES, EM TODOS OS NÍVEIS', 'Testa soluções.', 'OUTROS NÍVEIS', 'Lidera.']) expect(h).toContain(t);
    expect(own).not.toMatch(/Mudar|Administração/);
    expect(own).toContain('Só você e os managers do projeto veem');
    expect(manager).toContain('aria-label="Mudar posição e nível"');
    expect(manager).toContain('Só Marina e os managers do projeto veem');
  });
  it('nada se abre dentro da carta', () => {
    const long = 'x'.repeat(2000), h = html({ ...full, responsibilities: long, levels: levels.map((l) => ({ ...l, responsibilities: long })) }, 'p', { first: 'Marina' });
    expect(count(h, long)).toBe(5);
    expect(h).not.toMatch(/Ver tudo|aria-expanded|<details|ds-clamp/);
  });
  it('o caminho para descrever aparece uma vez, no primeiro dos dois vazio', () => {
    const at = (level: string) => { const h = html(pd, level, { first: 'Marina' }); return [count(h, 'Descrever na Administração'), h.indexOf('Descrever na Administração') < h.indexOf('NÍVEL ATUAL')]; };
    expect(at('j')).toEqual([1, true]); // falta o do próximo
    expect(at('p')).toEqual([1, false]); // falta o do atual
    expect(at('e')).toEqual([1, false]); // o mais alto, vazio
    expect(html({ ...pd, levels: pd.levels.slice(0, 1) }, 'j', { first: 'Marina' })).not.toContain('Descrever');
  });
  it('no topo e em nível único, não há próximo; sem responsabilidades, outros níveis ou objetivos, não sobra rótulo', () => {
    const top = html(pd, 'e'), one = html({ ...pd, levels: [levels[0]] }, 'j');
    expect(top).toContain('É o nível mais alto desta posição.');
    expect(one).toContain('É o único nível desta posição.');
    for (const h of [top, one]) expect(h).not.toMatch(/PRÓXIMO|O que falta|RESPONSABILIDADES|Jornada/);
    expect(one).not.toMatch(/ · nível|OUTRO/);
    expect(html({ ...pd, levels: levels.slice(0, 3) }, 'p')).toMatch(/OUTRO NÍVEL</);
  });
  it('sem nível: cada um lê o seu texto e vê todos os níveis', () => {
    const own = html(pd, null), manager = html(pd, null, { first: 'Marina' });
    expect(own).toContain('Seu nível ainda não foi escolhido');
    expect(own).not.toContain('Escolher nível');
    expect(manager).toContain('O nível anterior saiu desta posição');
    expect(manager).toContain('Escolher nível');
    expect(manager).not.toContain('Mudar');
    for (const h of [own, manager]) { expect(h).toContain('NÍVEIS DA POSIÇÃO'); expect(count(h, '<li>')).toBe(4); }
  });
  it('objetivos no singular e no plural', () => {
    expect(html(pd, 'j', { goals: 1 })).toContain('href="/jornada">1 objetivo na Jornada →');
    expect(html(pd, 'j', { goals: 3 })).toContain('3 objetivos na Jornada →');
  });
});
