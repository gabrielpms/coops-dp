import { describe, expect, it } from 'vitest';
import { decidir, intocada, novoImpacto, type EntregaDoPerfil, type Situacao } from '@/lib/initiativeClose';
import { closeResultSchema, closeSchema } from '@/lib/validation';
import { present } from '@/lib/notifications/present';

const hoje = new Date('2026-12-28T12:00:00Z');
const e = (x: Partial<EntregaDoPerfil> = {}): EntregaDoPerfil => ({ id: 'd1', initiativeId: 'i1', title: 'Cadastro', description: null, status: 'ENTREGUE', role: null, impact: '+10%', date: hoje, createdAt: hoje, deletedAt: null, links: 0, ...x });
const antes = { delivery: 'Cadastro', impact: '+10%' }, agora = { delivery: 'Cadastro novo', impact: '+20%' };
const d = (x: Partial<Situacao>, a = antes, b: { delivery: string; impact: string | null } = agora) => decidir({ marcada: true, linha: null, entrega: null, temPropria: false, tirada: null, ...x }, 'i1', a, b);
const linha = { deliveryId: 'd1' };

describe('decidir · pessoa marcada', () => {
  it('sem linha, cria a entrega', () => { expect(d({})).toEqual({ acao: 'CRIAR' }); });
  it('com entrega própria ligada à iniciativa, só cria a linha', () => { expect(d({ temPropria: true })).toEqual({ acao: 'SO_LINHA', deliveryId: null }); });
  it('quem tirou a entrega do perfil não a recebe de novo, nem se foi desmarcado e marcado outra vez', () => {
    expect(d({ linha, entrega: e({ deletedAt: hoje }) })).toEqual({ acao: 'NADA' });
    expect(d({ tirada: 'd1' })).toEqual({ acao: 'SO_LINHA', deliveryId: 'd1' });
  });
  it('participante desde o começo, sem entrega do encerramento: a mesma escolha de quem não tem linha', () => {
    const cedo = { deliveryId: null };
    expect(d({ linha: cedo })).toEqual({ acao: 'CRIAR' });
    expect(d({ linha: cedo, temPropria: true })).toEqual({ acao: 'NADA' });
    expect(d({ linha: cedo, tirada: 'd1' })).toEqual({ acao: 'SO_LINHA', deliveryId: 'd1' });
    expect(d({ linha: cedo, temPropria: true, tirada: 'd1' })).toEqual({ acao: 'NADA' });
    expect(d({ linha: cedo, marcada: false })).toEqual({ acao: 'DESMARCAR', tirar: false });
  });
  it('atualiza o título e o impacto que ainda são os do encerramento', () => { expect(d({ linha, entrega: e() })).toEqual({ acao: 'ATUALIZAR', title: 'Cadastro novo', impact: '+20%' }); });
  it('não passa por cima do que a pessoa escreveu', () => {
    expect(d({ linha, entrega: e({ title: 'Meu título' }) })).toEqual({ acao: 'ATUALIZAR', impact: '+20%' });
    expect(d({ linha, entrega: e({ impact: 'Meu impacto' }) })).toEqual({ acao: 'ATUALIZAR', title: 'Cadastro novo' });
    expect(d({ linha, entrega: e({ title: 'Meu título', impact: 'Meu impacto' }) })).toEqual({ acao: 'NADA' });
    expect(d({ linha, entrega: e({ initiativeId: 'outra' }) })).toEqual({ acao: 'NADA' });
  });
  it('nada muda, nada grava', () => { expect(d({ linha, entrega: e() }, antes, { delivery: 'Cadastro', impact: '+10%' })).toEqual({ acao: 'NADA' }); });
});

describe('decidir · pessoa desmarcada', () => {
  const fora = (x: Partial<EntregaDoPerfil>) => d({ marcada: false, linha, entrega: e(x) });
  it('sem linha, nada', () => { expect(d({ marcada: false })).toEqual({ acao: 'NADA' }); });
  it('a entrega intocada sai do perfil', () => { expect(fora({})).toEqual({ acao: 'DESMARCAR', tirar: true }); });
  it.each<[string, Partial<EntregaDoPerfil>]>([
    ['título', { title: 'Meu' }], ['impacto', { impact: 'Meu' }], ['status', { status: 'PAUSADA' }], ['descrição', { description: 'x' }], ['papel', { role: 'x' }],
    ['links', { links: 1 }], ['data', { date: new Date('2026-12-01') }], ['iniciativa', { initiativeId: null }], ['já tirada', { deletedAt: hoje }],
  ])('se a pessoa mexeu (%s), a entrega fica como está', (_, x) => { expect(fora(x)).toEqual({ acao: 'DESMARCAR', tirar: false }); });
  it('salvar a edição sem mudar nada, no mesmo dia, não conta como mexer', () => { expect(intocada(e({ date: new Date('2026-12-28') }), 'i1', antes)).toBe(true); });
});

describe('novoImpacto', () => {
  it.each([[null, null, 'x', 'x'], ['a', 'a', 'x', 'x'], ['a', 'a', null, null], ['meu', 'a', 'x', undefined], ['meu', null, 'x', undefined], [null, null, null, undefined], ['x', 'a', 'x', undefined]])('atual %s, anterior %s, novo %s → %s', (atual, anterior, novo, r) => {
    expect(novoImpacto(atual, anterior, novo)).toBe(r);
  });
});

describe('closeSchema', () => {
  const id = '3f2b8c1e-6d4a-4b7e-9c55-0a1b2c3d4e5f';
  const ok = { outcome: 'ENTREGUE', participants: [id], delivery: ' Cadastro ', result: 'VEIO' };
  const erro = (v: unknown) => closeSchema.safeParse(v).error?.issues[0]?.message;
  it('aceita o encerramento completo e sem ninguém marcado', () => {
    expect(closeSchema.parse(ok)).toMatchObject({ delivery: 'Cadastro', impact: '', note: '' });
    expect(closeSchema.parse({ outcome: 'PARCIAL', participants: [], delivery: '', result: 'CEDO' }).participants).toEqual([]);
  });
  it('Cancelada ignora o resto, mesmo inválido', () => {
    expect(closeSchema.parse({ outcome: 'CANCELADA', note: 'n', participants: ['x'], delivery: 'a'.repeat(999), result: 'VEIO', impact: 'i' })).toEqual({ outcome: 'CANCELADA', note: 'n', participants: [], delivery: '', result: null, impact: '' });
  });
  it('recusa sem resultado, sem nome da entrega, pessoa repetida, gente demais e desfecho desconhecido, com texto em português', () => {
    expect(erro({ ...ok, result: null })).toBe('Diga se o resultado veio para seguir.');
    expect(erro({ ...ok, delivery: ' ' })).toBe('Dê um nome à entrega para seguir.');
    expect(erro({ ...ok, participants: [id, id] })).toMatch(/mais de uma vez/);
    expect(erro({ ...ok, participants: Array(101).fill(id) })).toMatch(/100/);
    expect(erro({ ...ok, outcome: 'X' })).toBe('Escolha como a iniciativa terminou.');
  });
  it('contar o resultado exige um dos quatro', () => {
    expect(closeResultSchema.parse({ result: 'NAO' })).toEqual({ result: 'NAO', impact: '' });
    expect(closeResultSchema.safeParse({ result: null }).success).toBe(false);
  });
});

it('Novidade do encerramento: diz quem colocou, qual entrega, e abre as Entregas da pessoa', () => {
  const n = { type: 'ENTREGA', projectId: 'p1', actorName: 'Bruno', personId: 'pe1', targetId: 'd1', title: 'Cadastro', count: 1 };
  expect(present({ ...n, meta: { kind: 'INICIATIVA' } })).toEqual({ title: 'Bruno colocou uma entrega no seu perfil', detail: 'Cadastro', href: '/p/p1/pessoas/pe1/entregas' });
  expect(present({ ...n, meta: null }).title).toBe('Bruno registrou uma entrega');
});
