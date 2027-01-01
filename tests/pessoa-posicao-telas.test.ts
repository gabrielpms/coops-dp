import { describe, expect, it, vi } from 'vitest';
import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push() {}, replace() {}, refresh() {} }) }));

import { dropLevelsText, removePositionText } from '@/components/admin/positionConfirm';
import { PositionArea } from '@/components/person/PositionArea';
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

describe('perfil · área Posição e nível', () => {
  const html = (over: Partial<ComponentProps<typeof PositionArea>>) => renderToStaticMarkup(createElement(PositionArea, { projectId: 'p1', person: { id: 'm', name: 'Marina Duarte', hasAccount: true }, position: null, positions: null, projectHasPositions: false, ...over }));
  it('sem posição: cada um lê o seu texto, e quem não tem o que fazer não vê a área', () => {
    expect(html({})).toBe('');
    expect(html({ projectHasPositions: true })).not.toContain('<button');
    expect(html({ positions: [pd] })).toContain('Definir posição');
    expect(html({ positions: [] })).toContain('href="/admin/p1?aba=posicoes"');
  });
  it('a pessoa e o manager leem os mesmos níveis; só o manager vê ações', () => {
    const position = personPosition(pd, 'j'), own = html({ position, projectHasPositions: true }), manager = html({ position, positions: [pd] });
    for (const h of [own, manager]) for (const t of ['NÍVEL ATUAL · 1 DE 4', 'Executa.', 'O QUE SE ESPERA', 'Sem descrição ainda.']) expect(h).toContain(t);
    expect(own).not.toMatch(/<button|<a /);
    expect(manager.match(/Descrever na Administração/g)).toHaveLength(1);
    expect(manager).toContain('aria-label="Mudar posição e nível"');
  });
});
