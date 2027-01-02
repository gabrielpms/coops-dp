import { describe, expect, it, vi } from 'vitest';
import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push() {}, replace() {}, refresh() {} }) }));

import { dropLevelsText, removePositionText } from '@/components/admin/positionConfirm';
import { PositionDetail, PositionTag, type TagPerson } from '@/components/person/PositionTag';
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

const person: TagPerson = { id: 'm', name: 'Marina Duarte', title: 'Product Designer', hasAccount: true, mainSkill: '', squads: [] };
const noop = () => {};

describe('perfil · tag do papel no hero', () => {
  const html = (over: Partial<ComponentProps<typeof PositionTag>>, who: Partial<TagPerson> = {}) => renderToStaticMarkup(createElement(PositionTag, { projectId: 'p1', person: { ...person, ...who }, goals: 0, position: null, positions: null, projectHasPositions: false, joinedAt: null, today: '2027-01-02', tag: { current: null }, onPosition: noop, onJoined: noop, onSquad: noop, ...over }));
  const role = (title: string, level: string | null = 'p') => html({ position: personPosition(pd, level) }, { title }).match(/<b>(.*?)<\/b>/)?.[1];
  const name = (h: string) => h.match(/<button[^>]*aria-label="(.*?)"/)?.[1];
  it('sem nada para a carta mostrar, só o cargo; com um fato, a tag abre', () => {
    expect(html({})).not.toMatch(/<button|<a |liderança/);
    expect(html({})).toContain('class="hp-info"');
    for (const h of [html({ projectHasPositions: true }), html({ joinedAt: '2025-08-02' }), html({}, { mainSkill: 'Pesquisa' }), html({}, { squads: [{ id: 's', name: 'Pagamentos', crown: false }] }), html({ positions: [] })]) { expect(name(h)).toBe('Product Designer. Ver detalhes'); expect(h).toContain('data-sem=""'); }
    expect(name(html({ positions: [pd] }))).toBe('Product Designer, sem nível. Ver detalhes');
  });
  it('a tag abre uma janela, com nome completo, e não diz que expande', () => {
    for (const positions of [null, [pd]]) expect(html({ position: personPosition(pd, 'p'), positions })).toContain('aria-haspopup="dialog" aria-label="Product Designer, Pleno. Ver detalhes"');
    expect(name(html({ position: personPosition(pd, null) }))).toBe('Product Designer, falta o nível. Ver detalhes');
    expect(html({ position: personPosition(pd, 'p') })).not.toMatch(/aria-expanded|data-sem/);
  });
  it('a skill é lida com o rótulo e não abre nada', () => {
    expect(html({}, { mainSkill: 'Pesquisa' }).replace(/<svg.*?<\/svg>/g, '')).toContain('<span class="hp-info hp-skill"><span class="hp-nome"><span><span class="hp-rotulo">Skill principal: </span>Pesquisa</span></span></span>');
    expect(html({})).not.toContain('hp-skill');
  });
  it('a escada tem um degrau por nível, de 2 a 6', () => {
    const steps = (n: number, at: number) => { const h = html({ position: personPosition({ ...pd, levels: Array.from({ length: n }, (_, k) => ({ id: `${k}`, name: `N${k}`, responsibilities: '' })) }, `${at}`) }); return [h.match(/<i /g)?.length ?? 0, h.match(/data-on/g)?.length ?? 0]; };
    expect([steps(1, 0), steps(2, 0), steps(6, 2), steps(7, 2), steps(12, 4), steps(3, 9)]).toEqual([[0, 0], [2, 1], [6, 3], [0, 0], [0, 0], [0, 0]]);
  });
  it('o cargo não repete o nível, e sem cargo entra a posição', () => {
    expect([role('Product Designer Pleno'), role('Designer · pleno '), role('Designer de Pagamentos'), role('Supleno'), role(''), role('Pleno')]).toEqual(['Product Designer', 'Designer', 'Designer de Pagamentos', 'Supleno', 'Product Designer', 'Product Designer']);
    expect(role('Product Designer Pleno', null)).toBe('Product Designer Pleno');
    expect(html({}, { title: '' })).toContain('Sem cargo ainda');
  });
});

describe('perfil · carta Papel e nível', () => {
  const html = (position: PositionView | null, level: string | null, over: Partial<ComponentProps<typeof PositionDetail>> = {}) => renderToStaticMarkup(createElement(PositionDetail, { position: personPosition(position, level), person, joinedAt: null, today: '2027-01-02', first: null, positionsInProject: true, goals: 0, jornada: '/jornada', admin: '/admin/p1?aba=posicoes', onClose: noop, onChange: noop, onSquad: noop, onJoined: noop, ...over }));
  const count = (h: string, t: string) => h.split(t).length - 1;
  const full = { ...pd, responsibilities: 'Desenha fluxos.\nTesta soluções.' };
  it('a pessoa e o manager leem o mesmo; só o manager vê ações', () => {
    const own = html(full, 'j'), manager = html(full, 'j', { first: 'Marina' });
    for (const h of [own, manager]) for (const t of ['<h2>Product Designer, Júnior</h2><span>Nível 1 de 4</span>', 'O que falta para Pleno', 'Sem descrição ainda.', 'O que Júnior entrega', 'Executa.', 'RESPONSABILIDADES, EM TODOS OS NÍVEIS', 'Testa soluções.', 'OUTROS NÍVEIS', 'Lidera.']) expect(h).toContain(t);
    expect(own).not.toMatch(/Mudar|Administração/);
    expect(own).toContain('Só você e os managers do projeto veem');
    expect(manager).toContain('aria-label="Mudar nível e posição"');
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
    expect(one).not.toMatch(/nível 1 de 1|OUTRO/i);
    expect(html({ ...pd, levels: levels.slice(0, 3) }, 'p')).toMatch(/OUTRO NÍVEL</);
  });
  it('sem nível: cada um lê o seu texto e vê todos os níveis', () => {
    const own = html(pd, null), manager = html(pd, null, { first: 'Marina' });
    expect(own).toContain('Seu nível ainda não foi escolhido');
    expect(own).not.toContain('Escolher nível');
    expect(manager).toContain('O nível anterior saiu desta posição');
    expect(manager).toContain('Escolher nível');
    expect(manager).not.toContain('Mudar nível');
    for (const h of [own, manager]) { expect(h).toContain('NÍVEIS DA POSIÇÃO'); expect(count(h, '<li>')).toBe(4); }
  });
  it('objetivos no singular e no plural', () => {
    expect(html(pd, 'j', { goals: 1 })).toContain('href="/jornada">1 objetivo na Jornada →');
    expect(html(pd, 'j', { goals: 3 })).toContain('3 objetivos na Jornada →');
  });
  const plain = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  it('os fatos: todos leem, só o manager muda', () => {
    const who = { ...person, mainSkill: 'Pesquisa com usuários', squads: [{ id: 'a', name: 'Pagamentos', crown: true }, { id: 'b', name: 'Cadastro', crown: false }] }, over = { person: who, joinedAt: '2025-08-01' };
    const own = plain(html(pd, 'p', over)), manager = html(pd, 'p', { ...over, first: 'Marina' });
    expect(own).toContain('Squads Pagamentos Cadastro Referência em Pagamentos Empresa 1 ano e 5 meses Desde 1º de agosto de 2025 Skill principal Pesquisa com usuários');
    for (const t of ['Mudar de squad', 'Mudar a data de entrada na empresa']) { expect(manager).toContain(`aria-label="${t}"`); expect(html(pd, 'p', over)).not.toContain(t); }
    expect(plain(html(pd, 'p', { ...over, person: { ...who, squads: who.squads.slice(0, 1) } }))).toContain('Squad Pagamentos Referência no squad Empresa');
    expect(plain(html(pd, 'p', { joinedAt: '2026-12-14' }))).toContain('Empresa Menos de 1 mês Desde 14 de dezembro de 2026');
  });
  it('sem squad nem data: o manager informa, a pessoa não vê a linha', () => {
    const manager = html(pd, 'p', { first: 'Marina' });
    for (const t of ['Sem squad', 'aria-label="Escolher um squad"', 'Sem data de entrada', 'aria-label="Informar a data de entrada na empresa"']) expect(manager).toContain(t);
    expect(html(pd, 'p')).not.toContain('<dl');
  });
  it('a posição aparece quando o cargo diz outra coisa', () => {
    expect(html(pd, 'p', { person: { ...person, title: 'Designer de Pagamentos' } })).toContain('<h2>Designer de Pagamentos, Pleno</h2><span>Posição: Product Designer · nível 2 de 4</span>');
    expect(html(pd, null, { person: { ...person, title: 'Designer' } })).toContain('<h2>Designer</h2><span>Posição: Product Designer · Falta o nível</span>');
  });
  it('sem posição, cada um lê o seu texto, e nada diz quem vê o nível', () => {
    const cases: [Partial<ComponentProps<typeof PositionDetail>>, string, string | null][] = [
      [{ first: 'Marina' }, 'Com ela, você e Marina veem o nível atual', 'Definir posição</button>'], [{ first: 'Marina', positionsInProject: false }, 'Este projeto ainda não tem posições', 'href="/admin/p1?aba=posicoes">Criar a primeira posição</a>'], [{}, 'A liderança ainda não definiu o seu nível', null]];
    for (const [over, text, action] of cases) { const h = html(null, null, over); expect(h).toContain(text); if (action) expect(h).toContain(action); else expect(h).not.toContain('pn-foot'); expect(h).not.toContain('managers do projeto veem'); }
    expect(html(null, null, { positionsInProject: false })).not.toMatch(/pn-next|pn-foot/);
  });
});
