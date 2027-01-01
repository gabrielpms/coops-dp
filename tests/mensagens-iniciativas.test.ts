import { describe, expect, it, vi } from 'vitest';

// Entrada inválida nas rotas reais de iniciativas: a mensagem é sempre em português, e nada é gravado.
const s = vi.hoisted(() => ({ writes: 0, size: 10 }));
vi.mock('@/lib/session', () => ({ sessionUser: async () => ({ id: 'ic', role: 'IC' }) }));
vi.mock('@/lib/storage', async (orig) => ({ ...(await orig<typeof import('@/lib/storage')>()), storageConfigured: () => true, objectSize: async () => s.size, removeObject: async () => {} }));
vi.mock('@/lib/db', () => {
  const open = { id: 'x', projectId: 'p1', product: 'X', key: 'k', status: 'ABERTA', tableOpenedAt: new Date(), initiative: { status: 'ABERTA' }, play: { initiative: { status: 'ABERTA' } } };
  const model = new Proxy({}, { get: (_, op: string) => async () => { if (op.startsWith('find')) return open; s.writes++; return {}; } });
  const db: object = new Proxy({}, { get: (_, k) => (k === '$transaction' ? (f: (tx: object) => unknown) => f(db) : k === '$queryRaw' ? async () => [] : model) });
  return { db };
});

import { POST as create } from '@/app/api/projects/[id]/initiatives/route';
import { PUT as context } from '@/app/api/initiatives/[id]/context/[kind]/route';
import { POST as attach } from '@/app/api/initiatives/[id]/attachments/route';
import { PATCH as confirm } from '@/app/api/attachments/[id]/route';
import { POST as figma } from '@/app/api/initiatives/[id]/figma/route';
import { POST as close } from '@/app/api/initiatives/[id]/close/route';
import { POST as say } from '@/app/api/initiatives/[id]/doubts/[doubtId]/messages/route';
import { PATCH as decide } from '@/app/api/response-cards/[id]/route';
import { ptMessage } from '@/lib/validation';
import { dayLong } from '@/lib/format';
import { z } from 'zod';

const ctx = { params: Promise.resolve({ id: 'x', kind: 'FLUXO', doubtId: 'q' }) };
const req = (body: unknown) => new Request('http://x/api', { method: 'POST', body: JSON.stringify(body) });
const post = (route: (r: Request, c: any) => Promise<Response>) => (body: unknown) => route(req(body), ctx);
const long = (n: number) => 'a'.repeat(n);
const file = { kind: 'FLUXO', name: 'a.png', mime: 'image/png', size: 1 };
const LINK = 'https://www.figma.com/design/AbC123xyz90/';

const cases: [string, (b: unknown) => Promise<Response>, unknown, string][] = [
  ['11 links', post(context), { links: Array(11).fill('a.com') }, 'Cada carta aceita até 10 links. Tire algum para salvar.'],
  ['link longo', post(context), { links: [`a.com/${long(500)}`] }, 'O link pode ter até 500 caracteres. Use um mais curto.'],
  ['texto longo na carta', post(context), { text: long(2001) }, 'O texto da carta pode ter até 2.000 caracteres.'],
  ['carta vazia', post(context), {}, 'Escreva algo ou adicione um link.'],
  ['arquivo vazio', post(attach), { ...file, size: 0 }, 'O arquivo está vazio. Escolha outro.'],
  ['nome de arquivo longo', post(attach), { ...file, name: long(201) }, 'O nome do arquivo pode ter até 200 caracteres. Renomeie e envie de novo.'],
  ['anexo em carta desconhecida', post(attach), { ...file, kind: 'X' }, 'Carta de contexto desconhecida.'],
  ['link do Figma longo', post(figma), { kind: 'FLUXO', url: LINK + long(500) }, 'O link do Figma pode ter até 500 caracteres. Selecione a tela no Figma, copie o link dela e cole aqui.'],
  ['produto longo', post(create), { product: long(161) }, 'O produto pode ter até 160 caracteres.'],
  ['problema longo', post(create), { product: 'a', problem: long(1001) }, 'O problema pode ter até 1.000 caracteres.'],
  ['desfecho ausente', post(close), {}, 'Escolha como a iniciativa terminou.'],
  ['aprendizado longo', post(close), { outcome: 'ENTREGUE', note: long(1001) }, 'O aprendizado pode ter até 1.000 caracteres.'],
  ['resposta longa', post(say), { text: long(2001) }, 'A resposta pode ter até 2.000 caracteres.'],
  ['nota longa', post(decide), { note: long(1001) }, 'A nota pode ter até 1.000 caracteres.'],
  ['decisão desconhecida', post(decide), { decision: 'X' }, 'Escolha entre levar para a mesa e descartar.'],
];

describe('mensagens das rotas de iniciativas', () => {
  it.each(cases)('%s', async (_, run, body, message) => {
    const r = await run(body);
    expect([r.status, (await r.json()).error]).toEqual([400, message]);
    expect(s.writes).toBe(0);
  });
  it('qualquer campo com tipo errado, ausente ou corpo que não é objeto responde 400 sem inglês', async () => {
    const bodies = [null, 1, 'x', [], {}, ...['product', 'problem', 'need', 'text', 'links', 'outcome', 'note', 'decision', 'kind', 'url', 'name', 'mime', 'size'].flatMap((k) => [1.5, -1, {}, [1], true].map((v) => ({ product: 'a', outcome: 'ENTREGUE', text: 'a', url: LINK, note: 'n', ...file, [k]: v })))];
    let refused = 0;
    for (const run of [create, context, attach, figma, close, say, decide].map(post)) for (const b of bodies) {
      const r = await run(b).catch(() => null); // o que passa na validação segue para o banco falso
      if (r?.status !== 400) continue;
      refused++;
      expect(JSON.stringify(await r.json())).not.toMatch(/Invalid|Too (big|small)|expected (string|number|array|object)|Expected|Unrecognized/);
    }
    expect(refused).toBeGreaterThan(60);
  });
  it('arquivo que chegou vazio ao armazenamento é recusado e removido', async () => {
    s.size = 0; s.writes = 0;
    const r = await confirm(req({}), ctx);
    expect([r.status, (await r.json()).error, s.writes]).toEqual([400, 'O arquivo está vazio. Escolha outro.', 1]);
  });
  it('o texto geral cobre os outros campos da plataforma', () => {
    const msg = (schema: z.ZodType, v: unknown) => schema.safeParse(v, { error: ptMessage }).error?.issues[0].message;
    expect(msg(z.string(), undefined)).toBe('Falta preencher um campo.');
    expect(msg(z.string().max(1200), long(1201))).toBe('O texto pode ter até 1.200 caracteres.');
    expect(msg(z.string().min(1), '')).toBe('Preencha o campo em branco.');
    expect(msg(z.array(z.string()).max(2), ['a', 'b', 'c'])).toBe('São aceitos até 2 itens.');
    expect(msg(z.number().positive(), 0)).toBe('O número precisa ser maior que 0.');
    expect(msg(z.string().max(1, 'Do campo.'), 'aa')).toBe('Do campo.'); // a mensagem do campo vence
  });
});

describe('data do parecer', () => {
  it('usa o horário de Brasília: às 22h ainda é o mesmo dia', () => {
    expect(dayLong('2026-12-30T01:00:00.000Z')).toMatch(/^29 .*dez.* 2026$/);
    expect(dayLong('2026-12-30T03:00:00.000Z')).toMatch(/^30 /);
  });
});
