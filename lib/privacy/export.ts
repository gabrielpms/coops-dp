import { db } from '../db';
import { present } from '../notifications/present';
import type { NotificationMeta } from '../notifications/types';
import { toolById } from '../tools';
import { EVENT_TYPE_LABEL } from '../validation';
import { GONE_NAME } from './erase';

// Tudo o que é da própria pessoa, em todos os projetos, inclusive os de que saiu. De outras pessoas, só o nome de quem registrou ou comentou.
// Senha, chave e token nunca entram: cada campo é escolhido aqui, e nada vai inteiro do banco para o arquivo.

const day = (d: Date | null) => d?.toISOString().slice(0, 10) ?? null;
/** O que ela escreveu em decks sobre si mesma ou em iniciativas. Os demais podem ter dados de outra pessoa: vai só o nome do deck e a data. */
const OWN_DRAFT = /^(health|study|delivery|powerup|journey:.+|event:.+)$/, TEXT_DRAFT = /^(initiative|initiative-edit|initiative:.+)$/;
/** O deck de um rascunho, sem o id da skill que vem no fim do nome da sugestão. */
const draftDeck = (scope: string) => scope.replace(/^(study-suggestion):.+$/, '$1');
/** Tira do rascunho a marcação de quem participa e o que tiver nome de segredo. */
export function cleanDraft(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(cleanDraft);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([k]) => !/senha|password|token|key|secret|participants/i.test(k)).map(([k, x]) => [k, cleanDraft(x)]));
  return v;
}

export async function loadMyData(userId: string) {
  const u = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      name: true, email: true, phone: true, title: true, role: true, avatar: true, createdAt: true, updatedAt: true, passwordChangedAt: true, anthropicKey: true, anthropicModel: true, anthropicSkillsOff: true, figmaToken: true,
      projectsOwned: { orderBy: { createdAt: 'asc' }, select: { id: true, name: true, createdAt: true } },
      mcpTokens: { orderBy: { createdAt: 'asc' }, select: { name: true, createdAt: true, lastUsedAt: true, revokedAt: true } },
      drafts: { orderBy: { updatedAt: 'desc' }, select: { scope: true, entityId: true, payload: true, updatedAt: true } },
      deletion: { select: { createdAt: true, answers: { select: { projectId: true, approved: true, reason: true, answeredAt: true } } } },
    },
  });
  const cards = await db.person.findMany({
    where: { userId }, orderBy: { createdAt: 'asc' },
    include: {
      project: { select: { id: true, name: true } }, position: { select: { name: true } }, level: { select: { name: true } }, leads: { select: { createdAt: true, deletedAt: true } }, squads: { select: { crown: true, squad: { select: { name: true } } } }, squadCards: { select: { title: true, squad: { select: { name: true } } } },
      health: { orderBy: { createdAt: 'asc' } }, journey: { orderBy: { createdAt: 'asc' } }, ratings: { orderBy: { createdAt: 'asc' }, include: { skill: { select: { name: true } } } },
      studyItems: { orderBy: { createdAt: 'asc' }, include: { skill: { select: { name: true } } } }, powerUps: { orderBy: { createdAt: 'asc' } },
      // a retirada fica de fora: quem a enviou voltou atrás, e ela já não aparece para ninguém
      suggestions: { where: { status: { not: 'RETIRADA' } }, orderBy: { createdAt: 'asc' }, include: { skill: { select: { name: true } } } },
      deliveries: { orderBy: { date: 'asc' }, include: { links: { select: { url: true } }, initiative: { select: { product: true } } } },
      personEvents: { orderBy: { date: 'asc' }, include: { comments: { orderBy: { createdAt: 'asc' } } } },
      initiatives: { orderBy: { createdAt: 'asc' }, select: { createdAt: true, initiative: { select: { product: true } } } },
    },
  });
  const mine = new Set(cards.map((c) => c.id)), emails = [...new Set([u.email, ...cards.flatMap((c) => c.email ?? [])])];
  const at = { orderBy: { createdAt: 'asc' } } as const, project = { select: { projectId: true, product: true } } as const;
  const [opened, talk, contexts, notes, files, choices, runs, squadCards, products, ecoCards, news, invites, dismissed, seenSquad, seenEco, authors] = await Promise.all([
    db.initiative.findMany({ where: { createdById: userId }, ...at, select: { projectId: true, product: true, problem: true, need: true, createdAt: true } }),
    db.initiativeComment.findMany({ where: { authorId: userId }, ...at, select: { text: true, createdAt: true, initiative: project } }),
    db.analysisNote.findMany({ where: { authorId: userId }, ...at, select: { title: true, text: true, createdAt: true, initiative: project } }),
    db.eventComment.findMany({ where: { authorId: userId, event: { personId: { notIn: [...mine] } } }, ...at, select: { text: true, createdAt: true, event: { select: { person: { select: { projectId: true } } } } } }),
    db.attachment.findMany({ where: { uploadedById: userId }, ...at, select: { name: true, size: true, createdAt: true, initiative: project } }),
    db.responseCard.findMany({ where: { decidedById: userId }, orderBy: { updatedAt: 'asc' }, select: { title: true, decision: true, note: true, play: { select: { toolId: true, initiative: project } } } }),
    db.agentRun.findMany({ where: { createdById: userId }, ...at, select: { createdAt: true, initiative: project } }),
    db.squadCard.findMany({ where: { createdById: userId }, ...at, select: { title: true, createdAt: true, squad: { select: { projectId: true } } } }),
    db.ecoProduct.findMany({ where: { createdById: userId }, ...at, select: { name: true, createdAt: true, projectId: true } }),
    db.ecoCard.findMany({ where: { createdById: userId }, ...at, select: { title: true, createdAt: true, product: { select: { projectId: true } } } }),
    db.notification.findMany({ where: { userId }, orderBy: { lastAt: 'asc' } }),
    db.invite.findMany({ where: { email: { in: emails }, status: 'ACCEPTED', projectId: { in: cards.map((c) => c.projectId) } }, ...at, select: { projectId: true, name: true, email: true, position: true, createdAt: true } }),
    db.alertDismissal.findMany({ where: { userId }, orderBy: { dismissedAt: 'asc' }, select: { projectId: true, alertId: true, dismissedAt: true } }),
    db.squadDeckSeen.findMany({ where: { userId }, select: { deck: true, seenAt: true, squad: { select: { projectId: true, name: true } } } }),
    db.ecoDeckSeen.findMany({ where: { userId }, select: { deck: true, seenAt: true, product: { select: { projectId: true, name: true } } } }),
    db.user.findMany({ where: { id: { in: [...new Set(cards.flatMap((c) => [...c.personEvents.map((e) => e.createdById), ...c.suggestions.map((s) => s.createdById), ...c.studyItems.map((s) => s.suggestedById)].flatMap((id) => id ?? [])))] } }, select: { id: true, name: true } }),
  ]);
  const author = (id: string | null) => (id ? authors.find((a) => a.id === id)?.name ?? GONE_NAME : null);

  // todo projeto em que ela deixou alguma coisa, mesmo sem carta nele
  const ids = [...new Set([...cards.map((c) => c.projectId), ...u.projectsOwned.map((p) => p.id), ...[opened, products, invites, news, dismissed].flatMap((l) => l.map((x) => x.projectId)),
    ...[talk, contexts, files, runs].flatMap((l) => l.map((x) => x.initiative.projectId)), ...choices.map((c) => c.play.initiative.projectId), ...notes.map((n) => n.event.person.projectId), ...squadCards.map((c) => c.squad.projectId), ...ecoCards.map((c) => c.product.projectId), ...seenSquad.map((s) => s.squad.projectId), ...seenEco.map((s) => s.product.projectId)])];
  const names = new Map((await db.project.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })).map((p) => [p.id, p.name]));

  const carta = (c: (typeof cards)[number]) => ({
    nome: c.name, cargo: c.title, posicao: c.position?.name ?? null, nivel: c.level?.name ?? null, email: c.email, skillPrincipal: c.mainSkill, avatar: c.avatar, entrouNoTimeEm: day(c.joinedAt), cartaCriadaEm: c.createdAt, saiuEm: c.deletedAt,
    lidera: !!c.leads && !c.leads.deletedAt, squads: c.squads.map((s) => ({ squad: s.squad.name, referencia: s.crown })), cartasDoSquadComoReferencia: c.squadCards.map((s) => ({ squad: s.squad.name, titulo: s.title })),
    acordoDaSaudeEm: c.healthConsentAt,
    saude: c.health.map((h) => ({ ciclo: h.cycle, saudeNoPeriodo: h.saude, estrategiaDeDesign: h.design, estrategiaDoProduto: h.produto, estrategiaDeNegocio: h.negocio, comentario: h.note, respondidoEm: h.createdAt })),
    jornada: c.journey.map((g) => ({ tipo: g.kind === 'FOCO' ? 'Foco' : 'Objetivo', titulo: g.title, ciclo: g.cycle, porque: g.why, sinal: g.signal, atividades: (g.activities as { title?: string; signal?: string }[] | null ?? []).map((a) => ({ titulo: a?.title ?? null, sinal: a?.signal ?? null })), medida: g.measure, nivelDeHoje: g.levelFrom, nivelDaMeta: g.levelTo, pratica: g.practice, progresso: g.progress, decisao: g.outcome, criadoEm: g.createdAt, removidoEm: g.deletedAt })),
    notasDeSkill: c.ratings.map((r) => ({ skill: r.skill.name, ciclo: r.cycle, autoavaliacao: r.selfScore, notaDoManager: r.managerScore, atualizadoEm: r.updatedAt })),
    estudos: c.studyItems.map((s) => ({ titulo: s.title, tipo: s.type, link: s.url, skill: s.skill?.name ?? null, progresso: s.progress, total: s.total, anotacoes: s.notes, sugeridoPor: s.suggestionId ? author(s.suggestedById) ?? GONE_NAME : null, criadoEm: s.createdAt, concluidoEm: s.completedAt, removidoEm: s.deletedAt })),
    sugestoesDeConteudo: c.suggestions.map((s) => ({ titulo: s.title, tipo: s.type, link: s.url, skill: s.skill?.name ?? null, total: s.total, motivo: s.reason, sugeridoPor: author(s.createdById) ?? GONE_NAME, situacao: s.status, criadoEm: s.createdAt, respondidoEm: s.answeredAt })),
    powerUps: c.powerUps.map((p) => ({ nome: p.name, tipo: p.type, skill: p.skill, frequencia: p.frequency, progresso: p.progress, criadoEm: p.createdAt, concluidoEm: p.completedAt, removidoEm: p.deletedAt })),
    entregas: c.deliveries.map((d) => ({ titulo: d.title, descricao: d.description, situacao: d.status, papel: d.role, impacto: d.impact, data: day(d.date), iniciativa: d.initiative?.product ?? null, links: d.links.map((l) => l.url), removidoEm: d.deletedAt })),
    registros: c.personEvents.map((e) => ({
      tipo: EVENT_TYPE_LABEL[e.type], titulo: e.title, data: day(e.date), registradoPor: author(e.createdById), conteudo: withoutRefs(e.data), arquivadoEm: e.archivedAt,
      comentarios: e.comments.map((x) => ({ autor: x.authorName, texto: x.text, em: x.createdAt })),
    })),
    participouDasIniciativas: c.initiatives.map((i) => ({ iniciativa: i.initiative.product, desde: i.createdAt })),
  });

  return {
    geradoEm: new Date(),
    conta: {
      nome: u.name, email: u.email, telefone: u.phone, cargo: u.title, papel: u.role === 'MANAGER' ? 'Manager' : 'IC', avatar: u.avatar, criadaEm: u.createdAt, atualizadaEm: u.updatedAt, ultimaTrocaDeSenhaEm: u.passwordChangedAt,
      integracoes: { anthropicLigada: !!u.anthropicKey, modelo: u.anthropicModel, skillsDesligadas: u.anthropicSkillsOff, figmaLigado: !!u.figmaToken },
      conexoesDoClaude: u.mcpTokens.map((t) => ({ nome: t.name, criadaEm: t.createdAt, ultimoUsoEm: t.lastUsedAt, encerradaEm: t.revokedAt })),
      pedidoDeExclusao: u.deletion && { pedidoEm: u.deletion.createdAt, respostas: u.deletion.answers.map((a) => ({ projeto: names.get(a.projectId) ?? null, resposta: a.approved ? 'Aprovado' : 'Recusado', motivo: a.reason, em: a.answeredAt })) },
      rascunhos: u.drafts.map((d) => ({ deck: draftDeck(d.scope), atualizadoEm: d.updatedAt, conteudo: (OWN_DRAFT.test(d.scope) && mine.has(d.entityId)) || TEXT_DRAFT.test(d.scope) ? cleanDraft((d.payload as { form?: unknown } | null)?.form ?? d.payload) : null })),
    },
    projetos: ids.map((id) => {
      const here = <T,>(list: T[], of: (x: T) => string) => list.filter((x) => of(x) === id);
      return {
        nome: names.get(id) ?? '', criadoPorVoceEm: u.projectsOwned.find((p) => p.id === id)?.createdAt ?? null,
        // quem saiu e voltou tem duas cartas no mesmo projeto
        cartas: here(cards, (c) => c.projectId).map(carta),
        convitesAceitos: here(invites, (i) => i.projectId).map((i) => ({ nome: i.name, email: i.email, papel: i.position === 'MANAGER' ? 'Manager' : 'IC', em: i.createdAt })),
        iniciativasQueAbriu: here(opened, (i) => i.projectId).map((i) => ({ produto: i.product, problema: i.problem, necessidade: i.need, em: i.createdAt })),
        comentariosEmIniciativas: here(talk, (c) => c.initiative.projectId).map((c) => ({ iniciativa: c.initiative.product, texto: c.text, em: c.createdAt })),
        contextosParaReanalise: here(contexts, (c) => c.initiative.projectId).map((c) => ({ iniciativa: c.initiative.product, ponto: c.title, texto: c.text, em: c.createdAt })),
        comentariosEmRegistrosDeOutrasPessoas: here(notes, (n) => n.event.person.projectId).map((n) => ({ texto: n.text, em: n.createdAt })),
        decisoes: here(choices, (c) => c.play.initiative.projectId).map((c) => ({ iniciativa: c.play.initiative.product, ferramenta: toolById(c.play.toolId)?.title ?? null, caminho: c.title, decisao: c.decision === 'KEPT' ? 'Escolhido' : 'Descartado', nota: c.note })),
        arquivosEnviados: here(files, (f) => f.initiative.projectId).map((f) => ({ arquivo: f.name, bytes: f.size, iniciativa: f.initiative.product, em: f.createdAt })),
        analisesPedidas: here(runs, (r) => r.initiative.projectId).map((r) => ({ iniciativa: r.initiative.product, em: r.createdAt })),
        cartasCriadasParaOTime: [...here(squadCards, (c) => c.squad.projectId).map((c) => ({ onde: 'Squad', titulo: c.title, em: c.createdAt })), ...here(products, (p) => p.projectId).map((p) => ({ onde: 'Produto', titulo: p.name, em: p.createdAt })), ...here(ecoCards, (c) => c.product.projectId).map((c) => ({ onde: 'Ecossistema', titulo: c.title, em: c.createdAt }))],
        novidadesRecebidas: here(news, (n) => n.projectId).filter((n) => n.type !== 'CONTA' || (n.meta as NotificationMeta | null)?.kind === 'RECUSA').map((n) => {
          const p = present(n), others = n.type === 'PEDIDO' || (!!n.personId && !mine.has(n.personId)); // o detalhe pode citar o que é de outra pessoa
          return { titulo: p.title, detalhe: others ? null : p.detail, em: n.lastAt, lidaEm: n.readAt };
        }),
        avisosDispensados: here(dismissed, (d) => d.projectId).map((d) => ({ aviso: d.alertId, em: d.dismissedAt })),
        decksAbertos: [...here(seenSquad, (s) => s.squad.projectId).map((s) => ({ onde: s.squad.name, deck: s.deck, em: s.seenAt })), ...here(seenEco, (s) => s.product.projectId).map((s) => ({ onde: s.product.name, deck: s.deck, em: s.seenAt }))],
      };
    }),
  };
}
export type MyData = Awaited<ReturnType<typeof loadMyData>>;

/** O conteúdo do registro, sem o id do check-in anterior. */
const withoutRefs = (data: unknown) => Object.fromEntries(Object.entries((data ?? {}) as Record<string, unknown>).filter(([k]) => k !== 'retomaDe'));
