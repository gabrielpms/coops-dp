import { afterEach, describe, expect, it, vi } from 'vitest';
import { projectSchema, signupSchema, hostOf } from '@/lib/validation';

describe('projectSchema (regras do deck de projeto, PRD M3)', () => {
  const ok = { name: 'Nimbo Pay', segment: 'Fintech', skills: ['Pesquisa com usuários'] };
  it('aceita o mínimo: empresa, segmento e 1 skill', () => expect(projectSchema.parse(ok).invites).toEqual([]));
  it('exige nome', () => expect(() => projectSchema.parse({ ...ok, name: '  ' })).toThrow());
  it('aceita segmento escrito pela pessoa (as tags são só atalhos)', () => expect(projectSchema.parse({ ...ok, segment: '  Seguros ' }).segment).toBe('Seguros'));
  it('exige segmento preenchido', () => expect(() => projectSchema.parse({ ...ok, segment: '   ' })).toThrow());
  it('limita o segmento a 60 caracteres', () => expect(() => projectSchema.parse({ ...ok, segment: 'x'.repeat(61) })).toThrow());
  it('exige ao menos 1 skill', () => expect(() => projectSchema.parse({ ...ok, skills: [] })).toThrow());
  it('valida e-mail dos convites', () => expect(() => projectSchema.parse({ ...ok, invites: [{ name: 'A', email: 'x', position: 'IC' }] })).toThrow());
});
describe('signupSchema', () => {
  it('normaliza o e-mail', () => expect(signupSchema.parse({ name: 'A', email: ' A@B.com ', role: 'IC', password: '12345678' }).email).toBe('a@b.com'));
  it('só aceita IC ou MANAGER', () => expect(() => signupSchema.parse({ name: 'A', email: 'a@b.com', role: 'ADMIN', password: '12345678' })).toThrow());
});
describe('hostOf', () => {
  it('extrai o host sem www', () => expect(hostOf('https://www.nubank.com.br/x')).toBe('nubank.com.br'));
  it('aceita link sem protocolo', () => expect(hostOf('figma.com/file')).toBe('figma.com'));
});

import { wishlistSchema } from '@/lib/validation';
describe('wishlistSchema (M1)', () => {
  const ok = { email: 'A@B.com', role: 'Designer IC', consent: true };
  it('aceita o mínimo e normaliza o e-mail', () => expect(wishlistSchema.parse(ok).email).toBe('a@b.com'));
  it('exige o aceite de comunicações', () => expect(() => wishlistSchema.parse({ ...ok, consent: false })).toThrow());
  it('exige e-mail válido', () => expect(() => wishlistSchema.parse({ ...ok, email: 'x' })).toThrow());
  it('só aceita papéis conhecidos', () => expect(() => wishlistSchema.parse({ ...ok, role: 'CEO' })).toThrow());
});

import { hashPassword, verifyPassword } from '@/lib/password';
describe('senha', () => {
  it('confere a senha certa e recusa a errada', () => { const h = hashPassword('senha-forte-123'); expect(verifyPassword('senha-forte-123', h)).toBe(true); expect(verifyPassword('outra-senha', h)).toBe(false); });
  it('gera hashes diferentes para a mesma senha (sal)', () => expect(hashPassword('x1234567')).not.toBe(hashPassword('x1234567')));
  it('conta sem senha nunca autentica', () => { expect(verifyPassword('qualquer', null)).toBe(false); expect(verifyPassword('', undefined)).toBe(false); });
  it('signup exige 8+ caracteres', () => expect(() => signupSchema.parse({ name: 'A', email: 'a@b.com', role: 'IC', password: '1234567' })).toThrow());
});

import { memberSchema, squadSchema } from '@/lib/validation';
describe('time (M5)', () => {
  const m = { name: 'Joana', email: 'J@x.com', password: 'senha-da-joana-1' };
  it('membro: a senha de acesso exige 8+ caracteres', () => { expect(() => memberSchema.parse({ ...m, password: 'curta' })).toThrow(); expect(() => memberSchema.parse({ name: 'Joana', email: 'j@x.com' })).toThrow(); });
  it('membro: exige nome e e-mail válido e normaliza o e-mail', () => { expect(memberSchema.parse(m).email).toBe('j@x.com'); expect(() => memberSchema.parse({ ...m, name: ' ' })).toThrow(); expect(() => memberSchema.parse({ ...m, email: 'x' })).toThrow(); });
  it('membro: data de entrada só no formato AAAA-MM-DD', () => { expect(memberSchema.parse({ ...m, joinedAt: '2024-03-10' }).joinedAt).toBe('2024-03-10'); expect(() => memberSchema.parse({ ...m, joinedAt: '10/03/2024' })).toThrow(); });
  it('squad: exige nome, cor em hex e ids de pessoa', () => { expect(squadSchema.parse({ name: 'Onboarding' }).color).toBe('#B7A6FF'); expect(() => squadSchema.parse({ name: '' })).toThrow(); expect(() => squadSchema.parse({ name: 'A', color: 'roxo' })).toThrow(); expect(() => squadSchema.parse({ name: 'A', members: [{ personId: 'x' }] })).toThrow(); });
});

import { categorySchema, leadershipSchema, projectDataSchema, userPatchSchema } from '@/lib/validation';
describe('administração (M4)', () => {
  it('usuário: e-mail inválido é recusado e o válido é normalizado', () => { expect(() => userPatchSchema.parse({ email: 'x' })).toThrow(); expect(userPatchSchema.parse({ email: 'A@B.com' }).email).toBe('a@b.com'); });
  it('dados do projeto: segmento livre e obrigatório', () => { expect(projectDataSchema.parse({ name: 'N', segment: 'Seguros' }).segment).toBe('Seguros'); expect(() => projectDataSchema.parse({ name: 'N', segment: ' ' })).toThrow(); });
  it('categoria: exige nome e ao menos uma skill', () => { expect(categorySchema.parse({ name: 'C', skills: ['a'] }).skills).toEqual(['a']); expect(() => categorySchema.parse({ name: 'C', skills: [] })).toThrow(); expect(() => categorySchema.parse({ name: '', skills: ['a'] })).toThrow(); });
  it('liderança: nome obrigatório; ids precisam ser uuid', () => { expect(() => leadershipSchema.parse({ name: ' ' })).toThrow(); expect(() => leadershipSchema.parse({ name: 'A', squadIds: ['x'] })).toThrow(); expect(leadershipSchema.parse({ name: 'A' }).memberIds).toEqual([]); });
});

import { deliveryImpactSchema, deliverySchema, powerUpSchema, ratingSchema, studySchema, currentCycle } from '@/lib/validation';
describe('decks da pessoa (M6)', () => {
  it('entrega: título obrigatório, status padrão e links válidos', () => { expect(deliverySchema.parse({ title: 'A' }).status).toBe('ENTREGUE'); expect(() => deliverySchema.parse({ title: ' ' })).toThrow(); expect(() => deliverySchema.parse({ title: 'A', links: ['x'] })).toThrow(); expect(deliverySchema.parse({ title: 'A', links: ['figma.com/file/1'] }).links).toHaveLength(1); });
  it('entrega: impacto não pode ser vazio', () => expect(() => deliveryImpactSchema.parse({ impact: ' ' })).toThrow());
  it('brain gym: tipo conhecido, título e tamanho entre 1 e 60', () => { expect(studySchema.parse({ type: 'LIVRO', title: 'T' }).total).toBe(10); expect(() => studySchema.parse({ type: 'FILME', title: 'T' })).toThrow(); expect(() => studySchema.parse({ type: 'LIVRO', title: 'T', total: 0 })).toThrow(); });
  it('nota: de 1 a 5', () => { const id = '8d1d6b52-0b0c-4d0c-9a52-3b1b6c6f0a11'; expect(ratingSchema.parse({ skillId: id, selfScore: 5 }).selfScore).toBe(5); expect(() => ratingSchema.parse({ skillId: id, selfScore: 6 })).toThrow(); expect(() => ratingSchema.parse({ skillId: id, managerScore: 0 })).toThrow(); });
  it('power up: tipo obrigatório e progresso de 0 a 100', () => { expect(powerUpSchema.parse({ type: 'CURSO', name: 'N' }).progress).toBe(0); expect(() => powerUpSchema.parse({ type: 'X', name: 'N' })).toThrow(); expect(() => powerUpSchema.parse({ type: 'CURSO', name: 'N', progress: 101 })).toThrow(); });
  it('ciclo trimestral', () => { expect(currentCycle(new Date(2026, 10, 3))).toBe('2026-Q4'); expect(currentCycle(new Date(2026, 0, 1))).toBe('2026-Q1'); });
});

import { healthSchema, journeySchema } from '@/lib/validation';
describe('jornada e saúde (M6)', () => {
  it('objetivo exige título e sinal', () => { expect(journeySchema.parse({ kind: 'OBJETIVO', title: 'A', signal: 's' }).kind).toBe('OBJETIVO'); expect(() => journeySchema.parse({ kind: 'OBJETIVO', title: 'A' })).toThrow(); });
  it('foco exige meta maior que o nível de hoje', () => { expect(journeySchema.parse({ kind: 'FOCO', title: 'S', levelFrom: 3, levelTo: 4 }).levelTo).toBe(4); expect(() => journeySchema.parse({ kind: 'FOCO', title: 'S', levelFrom: 4, levelTo: 4 })).toThrow(); expect(() => journeySchema.parse({ kind: 'FOCO', title: 'S' })).toThrow(); });
  it('check-in exige as 4 notas de 1 a 5', () => { expect(healthSchema.parse({ saude: 1, design: 2, produto: 3, negocio: 5 }).note).toBe(''); expect(() => healthSchema.parse({ saude: 0, design: 2, produto: 3, negocio: 5 })).toThrow(); expect(() => healthSchema.parse({ saude: 1, design: 2, produto: 3 })).toThrow(); });
});

import { squadCardSchema } from '@/lib/validation';
import { splitCard } from '@/lib/squadCards';
describe('decks do squad (M7)', () => {
  it('desafio: nome obrigatório, complexidade 1-5 e ações com padrões', () => { const d = squadCardSchema.parse({ deck: 'DESAFIO', title: 'A', acoes: [{ texto: 'x' }] }); expect(d.deck === 'DESAFIO' && d.complexidade).toBe(3); expect(d.deck === 'DESAFIO' && d.acoes[0].done).toBe(false); expect(() => squadCardSchema.parse({ deck: 'DESAFIO', title: ' ' })).toThrow(); expect(() => squadCardSchema.parse({ deck: 'DESAFIO', title: 'A', complexidade: 6 })).toThrow(); });
  it('frente: champion precisa ser uuid ou nulo', () => { expect(() => squadCardSchema.parse({ deck: 'FRENTE', title: 'F', championPersonId: 'x' })).toThrow(); expect(squadCardSchema.parse({ deck: 'FRENTE', title: 'F' })).toMatchObject({ nivel: 1, championPersonId: null }); });
  it('tipo desconhecido é recusado', () => expect(() => squadCardSchema.parse({ deck: 'OUTRO', title: 'x' })).toThrow());
  it('splitCard separa colunas e dados', () => { const s = splitCard(squadCardSchema.parse({ deck: 'DESAFIO', title: 'A', complexidade: 4, cenario: 'c' })); expect(s).toMatchObject({ deck: 'DESAFIO', title: 'A', level: 4, championPersonId: null }); expect((s.data as any).cenario).toBe('c'); expect((s.data as any).title).toBeUndefined(); });
});

import { eventSchema, eventCommentSchema } from '@/lib/validation';
describe('eventos (M6)', () => {
  it('check-in: título obrigatório e listas com padrão vazio', () => { const e = eventSchema.parse({ type: 'CHECKIN', title: 'T' }); expect(e.type === 'CHECKIN' && e.pedidos).toEqual([]); expect(() => eventSchema.parse({ type: 'CHECKIN', title: ' ' })).toThrow(); });
  it('feedback aceita autor e anexos; tipo desconhecido é recusado', () => { expect(eventSchema.parse({ type: 'FEEDBACK', title: 'T', autor: 'A', anexos: ['x.com/a'] }).type).toBe('FEEDBACK'); expect(() => eventSchema.parse({ type: 'ENTREGA', title: 'T' })).toThrow(); });
  it('data só no formato AAAA-MM-DD', () => { expect(() => eventSchema.parse({ type: 'MERITO', title: 'T', date: '03/11/2026' })).toThrow(); expect(eventSchema.parse({ type: 'MERITO', title: 'T', date: '2026-11-03' }).date).toBe('2026-11-03'); });
  it('comentário não pode ser vazio', () => { expect(() => eventCommentSchema.parse({ text: ' ' })).toThrow(); expect(eventCommentSchema.parse({ text: 'ok' }).text).toBe('ok'); });
});

import { initiativeSchema } from '@/lib/validation';
describe('initiativeSchema (M8.1)', () => {
  it('exige só o produto', () => expect(initiativeSchema.parse({ product: ' Abertura de conta ' })).toEqual({ product: 'Abertura de conta', problem: '', need: '' }));
  it('recusa produto vazio', () => expect(() => initiativeSchema.parse({ product: '  ' })).toThrow());
  it('limita o problema a 1000 caracteres', () => expect(() => initiativeSchema.parse({ product: 'x', problem: 'x'.repeat(1001) })).toThrow());
});

import { agentReply, deduceNeed, fullSummary, initialDoubts, understood } from '@/lib/agentStub';
describe('agente de respostas fixas (M8.2)', () => {
  it('nunca passa de 3 dúvidas', () => expect(initialDoubts({ product: 'X' }).length).toBeLessThanOrEqual(3));
  it('pergunta pelo problema quando ele falta', () => expect(initialDoubts({ product: 'X' })[0]).toMatch(/problema/));
  it('com problema e necessidade claros sobram 2 dúvidas', () => expect(initialDoubts({ product: 'X', problem: 'a', need: 'b' })).toHaveLength(2));
  it('a necessidade deduzida marca o que falta confirmar', () => expect(deduceNeed({ product: 'X' })).toContain('[CONFIRMAR'));
  it('mantém a necessidade escrita pela pessoa', () => expect(deduceNeed({ product: 'X', need: ' mais conversão ' })).toBe('mais conversão'));
  it('sempre fecha com "Entendi certo?"', () => expect(agentReply(['as pessoas abandonam'])).toBe('Entendi assim: as pessoas abandonam. Entendi certo?'));
  const long = `${'palavra '.repeat(249)}fimtexto`; // 2.000 caracteres
  it('guarda a resposta de 2.000 caracteres até a última palavra', () => { expect(long).toHaveLength(2000); expect(understood([long])).toBe(`${long}.`); expect(agentReply([long])).toContain(long); });
  it('junta todas as explicações em ordem, com as quebras de linha', () => expect(understood([' um\ndois ', 'três?', ''])).toBe('um\ndois.\n\ntrês?'));
  it('não perde "Entendi assim:" nem "Entendi certo?" escritos pela pessoa', () => expect(understood(['Entendi assim: é isso. Entendi certo?'])).toBe('Entendi assim: é isso. Entendi certo?'));
  // o que a regra antiga gravava
  const old = (t: string) => `${t.trim().replace(/\s+/g, ' ').slice(0, 277)}….`;
  it('troca o resumo cortado antigo pela última mensagem inteira', () => {
    expect(fullSummary(old(long), ['antes', long])).toBe(long);
    const lines = `linha um\n\n${long}`;
    expect(fullSummary(old(lines), [lines])).toBe(lines);
  });
  it('não mexe em resumo que não foi cortado', () => {
    const own = `${'a'.repeat(277)}…`; // reticências da própria pessoa, dentro do limite antigo
    expect(fullSummary(`${own}.`, [own])).toBe(`${own}.`);
    expect(fullSummary('e assim por diante….', ['e assim por diante…'])).toBe('e assim por diante….');
    expect(fullSummary(old(long), [long, 'curta'])).toBe(old(long));
    expect(fullSummary(understood(['antes', long]), ['antes', long])).toBe(`antes.\n\n${long}.`);
    expect(fullSummary('b'.repeat(277) + '….', [long])).toBe('b'.repeat(277) + '….');
    expect(fullSummary(null, [])).toBe('');
  });
});

import { contextCardSchema, closeSchema } from '@/lib/validation';
import { identifyMoment } from '@/lib/agentStub';
describe('mesa da iniciativa (M8.3)', () => {
  it('carta precisa de texto ou link', () => expect(() => contextCardSchema.parse({})).toThrow());
  it('aceita só um link', () => expect(contextCardSchema.parse({ links: ['figma.com/x'] }).links).toHaveLength(1));
  it('recusa link inválido', () => expect(() => contextCardSchema.parse({ text: 'a', links: ['sem ponto'] })).toThrow());
  it('só aceita desfechos conhecidos', () => { expect(closeSchema.parse({ outcome: 'PARCIAL', result: 'CEDO' }).note).toBe(''); expect(() => closeSchema.parse({ outcome: 'X' })).toThrow(); });
  it('mais contexto avança o momento', () => { expect(identifyMoment(0, 0).moment).toBe(1); expect(identifyMoment(3, 2).moment).toBe(3); expect(identifyMoment(9, 3).moment).toBe(4); });
});

import { safeName, objectKey, ALLOWED_MIME, storageConfigured } from '@/lib/storage';
import { attachmentRequestSchema } from '@/lib/validation';
describe('anexos (M8.3)', () => {
  it('limpa o nome do arquivo para o caminho', () => expect(safeName('../Relatório final (v2).pdf')).toBe('_Relatorio_final_v2_.pdf'));
  it('a chave fica dentro da iniciativa', () => expect(objectKey('abc', 'a b.png')).toMatch(/^initiatives\/abc\/[0-9a-f-]{36}-a_b\.png$/));
  it('não aceita executáveis nem HTML', () => { expect(ALLOWED_MIME).not.toContain('text/html'); expect(ALLOWED_MIME).not.toContain('application/x-msdownload'); });
  // o ambiente dos testes de fluxo define S3_*: aqui elas ficam vazias de propósito
  afterEach(() => vi.unstubAllEnvs());
  it('sem variáveis, o armazenamento fica desligado', () => { for (const v of ['S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY']) vi.stubEnv(v, ''); expect(storageConfigured()).toBe(false); });
  it('o pedido exige uma carta de contexto válida', () => { expect(() => attachmentRequestSchema.parse({ kind: 'X', name: 'a', mime: 'image/png', size: 1 })).toThrow(); expect(attachmentRequestSchema.parse({ kind: 'FLUXO', name: 'a', mime: 'image/png', size: 1 }).kind).toBe('FLUXO'); });
});

import { TOOLS, toolsOf, toolById, responseFor, MOMENTS } from '@/lib/tools';
describe('deck de ferramentas (M8.4)', () => {
  it('cada um dos 5 momentos tem de 3 a 6 ferramentas', () => { for (let m = 1; m <= 5; m++) { const n = toolsOf(m).length; expect(n).toBeGreaterThanOrEqual(3); expect(n).toBeLessThanOrEqual(6); } expect(MOMENTS).toHaveLength(6); });
  it('ids de ferramenta são únicos', () => expect(new Set(TOOLS.map((t) => t.id)).size).toBe(TOOLS.length));
  it('o deck de resposta tem 3 cartas e não inventa números', () => { const r = responseFor(toolById('jtbd')!, 'Conta'); expect(r).toHaveLength(3); expect(r.map((c) => c.tag)).toEqual(['SEGURA', 'MÉDIA', 'OUSADA']); expect(r.every((c) => c.metric.startsWith('[CONFIRMAR'))).toBe(true); });
});

describe('squad da pessoa', () => {
  const id = '3f1c9f0e-6a58-4b0e-9d52-0b7d3f6a9c11';
  it('aceita um squad ou null (sem squad) e recusa o resto', async () => {
    const { personSquadSchema } = await import('@/lib/validation');
    expect(personSquadSchema.safeParse({ squadId: id }).success).toBe(true);
    expect(personSquadSchema.safeParse({ squadId: null }).success).toBe(true);
    expect(personSquadSchema.safeParse({ squadId: 'x' }).success).toBe(false);
    expect(personSquadSchema.safeParse({}).success).toBe(false);
  });
});

describe('jornada · objetivo com atividades', () => {
  const base = { kind: 'OBJETIVO' as const, title: 'Liderar a pesquisa do produto' };
  it('exige ao menos uma atividade, cada uma com o seu sinal', () => {
    expect(journeySchema.safeParse({ ...base }).success).toBe(false);
    expect(journeySchema.safeParse({ ...base, activities: [{ title: 'Entrevistar 5 usuários', signal: '' }] }).success).toBe(false);
    expect(journeySchema.safeParse({ ...base, activities: [{ title: 'Entrevistar 5 usuários', signal: '5 relatos publicados' }] }).success).toBe(true);
  });
  it('aceita o sinal único antigo quando não há atividades', () => {
    expect(journeySchema.safeParse({ ...base, signal: 'Entrega no ar' }).success).toBe(true);
  });
  it('aceita até 2000 caracteres no título', () => {
    expect(journeySchema.safeParse({ ...base, title: 'a'.repeat(2000), activities: [{ title: 'x', signal: 'y' }] }).success).toBe(true);
    expect(journeySchema.safeParse({ ...base, title: 'a'.repeat(2001), activities: [{ title: 'x', signal: 'y' }] }).success).toBe(false);
  });
});

import { cycleWeeks } from '@/lib/cycles';
describe('cycleWeeks (semana do ciclo)', () => {
  it('conta a semana dentro do ciclo trimestral', () => {
    expect(cycleWeeks('2026-Q4', new Date(2026, 9, 1))).toMatchObject({ week: 1, total: 14 });
    expect(cycleWeeks('2026-Q4', new Date(2026, 10, 15))?.week).toBe(7);
    expect(cycleWeeks('2026-Q4', new Date(2026, 11, 31))?.week).toBe(14);
  });
  it('não passa do total e ignora id inválido', () => {
    expect(cycleWeeks('2026-Q4', new Date(2027, 2, 1))?.week).toBe(14);
    expect(cycleWeeks('xx')).toBeNull();
  });
});

import { clip, OBJECTIVE_CARD_MAX } from '@/lib/format';
describe('clip (texto de objetivo nos cards)', () => {
  it('limita a 288 caracteres com reticências', () => {
    expect(OBJECTIVE_CARD_MAX).toBe(288);
    expect(clip('a'.repeat(288))).toBe('a'.repeat(288));
    expect(clip('a'.repeat(300))).toBe(`${'a'.repeat(288)}…`);
  });
});

import { WISH_ROLES } from '@/lib/validation';
import { ROLE_OPTIONS } from '@/components/landing/data';
describe('papéis da wish list', () => {
  const ok = { email: 'a@b.com', consent: true as const };
  it('aceita quem faz mentoria', () => expect(wishlistSchema.parse({ ...ok, role: 'Mentor(a)' }).role).toBe('Mentor(a)'));
  it('continua aceitando os papéis já gravados no banco', () => {
    for (const role of ['Designer IC', 'Lead / Manager', 'Head / Diretor(a)', 'Produto / Outro']) expect(wishlistSchema.parse({ ...ok, role }).role).toBe(role);
  });
  it('não aceita inscrição sem papel', () => expect(() => wishlistSchema.parse(ok)).toThrow());
  it('todo papel tem nome e opções próprias', () => {
    expect(Object.keys(ROLE_OPTIONS).sort()).toEqual([...WISH_ROLES].sort());
    for (const o of Object.values(ROLE_OPTIONS)) { expect(o.focus.length).toBeGreaterThan(1); expect(o.pains.length).toBeGreaterThan(1); expect(o.pains.length).toBeLessThanOrEqual(12); }
  });
  it('o convite e o formulário usam as mesmas palavras', () => {
    expect([ROLE_OPTIONS['Lead / Manager'].nome, ROLE_OPTIONS['Mentor(a)'].nome, ROLE_OPTIONS['Designer IC'].nome]).toEqual(['Gerencio um time', 'Faço mentoria', 'Faço design']);
  });
});
