import { CONTEXT_MAX, POINT_KEY } from './reanalysis';
import { z } from 'zod';
import { ECO_COLORS, ECO_DECKS, ECO_DIRECTIONS, ECO_LIMITS, ECO_RULES, ECO_STAGES } from './ecosystem';
import { todayIso } from './format';
import { nameKey, POSITION_MAX } from './positions';

export const SEGMENTS = ['Fintech', 'Healthtech', 'Varejo', 'Educação', 'Mobilidade', 'SaaS B2B', 'Logística', 'Mídia'] as const;
export const DEFAULT_SKILLS = ['Pesquisa com usuários', 'Interação e protótipo', 'Visual e sistemas', 'Facilitação', 'Visão de negócio'];
export const INDICATOR_SUGGESTIONS = ['Ativação', 'Retenção em 30 dias', 'NPS', 'Conversão', 'Tempo até o primeiro valor', 'Receita recorrente'];
export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const text = (max = 500, tooLong?: string) => z.string().trim().max(max, tooLong);
const upTo = (what: string, max: number) => `${what} pode ter até ${max.toLocaleString('pt-BR')} caracteres.`;

/** Mensagem em português para o que o campo não descreve. O texto escrito no próprio campo tem preferência. */
export const ptMessage: z.core.$ZodErrorMap = (i) => {
  const n = (v: unknown) => Number(v).toLocaleString('pt-BR');
  switch (i.code) {
    case 'invalid_type': return i.input === undefined ? 'Falta preencher um campo.' : 'Um dos campos veio em um formato que não é aceito.';
    case 'too_big': return i.origin === 'string' ? `O texto pode ter até ${n(i.maximum)} caracteres.` : i.origin === 'array' ? `São aceitos até ${n(i.maximum)} itens.` : `O número pode ser no máximo ${n(i.maximum)}.`;
    case 'too_small': return i.origin === 'string' ? (Number(i.minimum) <= 1 ? 'Preencha o campo em branco.' : `O texto precisa ter pelo menos ${n(i.minimum)} caracteres.`) : i.origin === 'array' ? `Inclua pelo menos ${n(i.minimum)}.` : `O número precisa ser ${i.inclusive ? 'no mínimo' : 'maior que'} ${n(i.minimum)}.`;
    case 'invalid_value': case 'invalid_union': return 'Escolha uma das opções.';
    default: return 'Dados inválidos.';
  }
};
const list = z.array(text(200).min(1)).max(50);

export const avatarSchema = z.object({
  skin: z.string().optional(), bg: z.string().optional(), hairStyle: z.string().optional(), shirtStyle: z.string().optional(),
  facialHair: z.string().optional(), glasses: z.boolean().optional(), glassesShape: z.string().optional(),
  earrings: z.boolean().optional(), lashes: z.boolean().optional(), crown: z.boolean().optional(),
  hairColor: z.string().max(9).optional(), eyes: z.string().max(20).optional(), brows: z.string().max(20).optional(), mouth: z.string().max(20).optional(),
  headwear: z.string().max(20).optional(), earringStyle: z.string().max(20).optional(), accessoryColor: z.string().max(9).optional(),
  freckles: z.boolean().optional(), blush: z.boolean().optional(), beautyMark: z.boolean().optional(),
});

export const newPasswordSchema = z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres').max(128, 'A senha pode ter no máximo 128 caracteres');
export const signupSchema = z.object({
  name: text(120).min(1, 'Escreva seu nome'),
  email: text(200).toLowerCase().regex(EMAIL_RE, 'E-mail inválido'),
  phone: text(40).optional().default(''),
  role: z.enum(['IC', 'MANAGER']),
  password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres').max(128, 'A senha pode ter no máximo 128 caracteres'),
  invite: z.string().max(200).optional(), // código do link de convite (lib/invites.ts)
});
export const loginSchema = z.object({ email: text(200).toLowerCase().regex(EMAIL_RE, 'E-mail inválido'), password: z.string().min(1, 'Digite sua senha').max(128) });

export const projectSchema = z.object({
  name: text(120).min(1, 'Escreva o nome da empresa'),
  // Texto livre: as tags de SEGMENTS são só atalhos.
  segment: text(60).min(1, 'Escolha ou escreva o segmento'),
  tagline: text(200).optional().default(''),
  strategy: text(2000).optional().default(''),
  indicators: list.default([]),
  competitors: list.default([]),
  links: list.default([]),
  skills: list.min(1, 'Escolha ao menos uma skill'),
  invites: z.array(z.object({ name: text(120).min(1), email: text(200).toLowerCase().regex(EMAIL_RE), position: z.enum(['IC', 'MANAGER']) })).max(50).default([]),
});
export type ProjectInput = z.infer<typeof projectSchema>;
const skillRenames = (max: number) => z.array(z.object({ id: z.string().uuid(), name: z.string().trim().min(1, 'Escreva o nome da skill.').max(max, `O nome da skill pode ter no máximo ${max} caracteres.`) })).max(200).default([]);
/** Edição do projeto: renomear e tirar skill são pedidos explícitos, pelo `id` (lib/skills.ts). */
export const projectPatchSchema = projectSchema.extend({
  skillRenames: skillRenames(200),
  skillRemovals: z.array(z.object({ id: z.string().uuid(), withRatings: z.boolean() })).max(200).default([]),
});
export type ProjectPatchInput = z.infer<typeof projectPatchSchema>;

export const draftSchema = z.object({ scope: text(80).min(1), entityId: text(80).optional().default(''), payload: z.unknown() });

export function hostOf(url: string): string {
  try { return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).host.replace(/^www\./, ''); } catch { return url; }
}

// ---------- Wish list (M1) ----------
export const WISH_ROLES = ['Designer IC', 'Lead / Manager', 'Mentor(a)', 'Head / Diretor(a)', 'Produto / Outro'] as const; // gravados como texto no banco: não renomear
export type WishRole = (typeof WISH_ROLES)[number];
export const WISH_TEAM_SIZES = ['Só eu', '2 a 5', '6 a 15', '16 a 40', 'Mais de 40'] as const;
export const WISH_CHANNELS = ['E-mail', 'WhatsApp', 'LinkedIn'] as const;
export const wishlistSchema = z.object({
  name: text(120).optional().default(''),
  email: text(200).toLowerCase().regex(EMAIL_RE, 'Precisamos de um e-mail válido.'),
  role: z.enum(WISH_ROLES),
  teamSize: z.enum(WISH_TEAM_SIZES).optional().default('Só eu'),
  focus: text(120).optional().default(''),
  pains: z.array(text(120)).max(12).default([]),
  channels: z.array(z.enum(WISH_CHANNELS)).max(3).default([]),
  beta: z.boolean().default(false),
  consent: z.literal(true, { message: 'Marque o aceite de comunicações para entrar na lista.' }),
});
export type WishlistInput = z.infer<typeof wishlistSchema>;

// ---------- Time (M5) ----------
const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor inválida');
export const SQUAD_COLORS = ['#B7A6FF', '#F3D36B', '#F5A9D6', '#FF8A5B', '#8FE3C8', '#A9D8F5'] as const;
export const memberSchema = z.object({
  name: text(120).min(1, 'Escreva o nome da pessoa'),
  title: text(120).optional().default(''),
  avatar: avatarSchema.optional(),
  mainSkill: text(80).optional().default(''),
  joinedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida').optional().or(z.literal('')).default(''),
  email: text(200).toLowerCase().regex(EMAIL_RE, 'Coloque um e-mail válido para o acesso da pessoa'),
  password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres').max(128, 'A senha pode ter no máximo 128 caracteres'),
  squadId: z.string().uuid().nullable().optional(),
});
export type MemberInput = z.infer<typeof memberSchema>;
export const squadSchema = z.object({
  name: text(80).min(1, 'Escreva o nome do squad'),
  description: text(300).optional().default(''),
  color: hex.default('#B7A6FF'),
  members: z.array(z.object({ personId: z.string().uuid(), crown: z.boolean().default(false) })).max(100).default([]),
});
/** Coloca uma pessoa que já está no projeto em um squad (ou tira de todos com null). */
export const personSquadSchema = z.object({ squadId: z.string().uuid().nullable() });
export type SquadInput = z.infer<typeof squadSchema>;

// ---------- Administração (M4) ----------
/** Edição de um usuário do projeto por um manager: tudo é opcional; senha só muda se enviada. */
export const adminUserPatchSchema = z.object({
  name: text(120).min(1, 'Escreva o nome').optional(),
  title: text(120).optional(),
  phone: text(40).optional(),
  email: text(200).toLowerCase().regex(EMAIL_RE, 'Coloque um e-mail válido').optional(),
  role: z.enum(['IC', 'MANAGER']).optional(),
  avatar: avatarSchema.optional(),
  password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres').max(128, 'A senha pode ter no máximo 128 caracteres').optional(),
  blocked: z.boolean().optional(),
  squadId: z.string().uuid().nullable().optional(),
});
/** Cria o acesso (conta + senha) de uma pessoa do projeto que ainda não tinha conta. */
export const adminAccountSchema = z.object({
  name: text(120).min(1, 'Escreva o nome'),
  title: text(120).optional(),
  email: text(200).toLowerCase().regex(EMAIL_RE, 'Coloque um e-mail válido'),
  role: z.enum(['IC', 'MANAGER']).default('IC'),
  avatar: avatarSchema.optional(),
  password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres').max(128, 'A senha pode ter no máximo 128 caracteres'),
  squadId: z.string().uuid().nullable().optional(),
});
export const userPatchSchema = z.object({
  name: text(120).min(1, 'Escreva seu nome').optional(),
  title: text(120).optional(),
  phone: text(40).optional(),
  avatar: avatarSchema.optional(),
  email: text(200).toLowerCase().regex(EMAIL_RE, 'Coloque um e-mail válido para seguir').optional(),
  currentPassword: z.string().max(128).optional(), // exigida quando o e-mail ou a senha muda
  newPassword: z.string().min(8, 'A nova senha precisa ter pelo menos 8 caracteres').max(128, 'A senha pode ter no máximo 128 caracteres').optional(),
});
// ---------- Dados da pessoa ----------
const currentPassword = z.string({ message: 'Confirme sua senha atual.' }).min(1, 'Confirme sua senha atual.').max(128);
export const deletionSchema = z.object({ currentPassword });
export const ownerSchema = z.object({ userId: z.string({ message: 'Escolha quem recebe o projeto.' }).uuid('Escolha quem recebe o projeto.'), currentPassword });
const NO_REASON = 'Escreva o motivo da recusa.';
export const deletionAnswerSchema = z.discriminatedUnion('approve', [
  z.object({ approve: z.literal(true), projectId: z.string().uuid(), keepRecords: z.boolean({ message: 'Escolha o que fazer com os registros e as entregas.' }) }),
  z.object({ approve: z.literal(false), projectId: z.string().uuid(), reason: z.string({ message: NO_REASON }).trim().min(1, NO_REASON).max(1000, upTo('O motivo', 1000)) }),
], { error: 'Escolha se aprova ou recusa o pedido.' });

export const projectDataSchema = z.object({
  name: text(120).min(1, 'Escreva o nome da empresa'),
  segment: text(60).min(1, 'Escolha ou escreva o segmento'),
  indicators: list.default([]),
  competitors: list.default([]),
});
const ids = z.array(z.string().uuid()).max(200).default([]);
export const leadershipSchema = z.object({
  name: text(120).min(1, 'Escreva o nome para seguir'),
  title: text(120).optional().default(''),
  email: text(200).toLowerCase().regex(EMAIL_RE, 'Coloque um e-mail válido para o acesso da pessoa').optional(),
  password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres').max(128, 'A senha pode ter no máximo 128 caracteres').optional(),
  avatar: avatarSchema.optional(),
  squadIds: ids,
  memberIds: ids,
  self: z.boolean().optional(),
});
export const categorySchema = z.object({
  name: text(80).min(1, 'Escreva o nome da categoria'),
  skills: z.array(text(80).min(1)).min(1, 'Adicione pelo menos uma skill').max(50),
});
export const categoryPatchSchema = categorySchema.extend({ skillRenames: skillRenames(80) });
const NO_POSITION_NAME = 'Escreva o nome da posição para seguir.', NO_LEVELS = 'Escolha pelo menos um nível para seguir.', NO_LEVEL_NAME = 'Escreva o nome do nível.';
const responsibilities = z.string().trim().max(POSITION_MAX.text, `As responsabilidades podem ter no máximo ${POSITION_MAX.text} caracteres.`).optional().default('');
/** Posição do time com a escada de níveis, na ordem de carreira. O `id` do nível só é usado ao editar. */
export const positionSchema = z.object({
  name: z.string({ message: NO_POSITION_NAME }).trim().min(1, NO_POSITION_NAME).max(POSITION_MAX.name, `O nome da posição pode ter no máximo ${POSITION_MAX.name} caracteres.`),
  responsibilities,
  levels: z.array(z.object({
    id: text(80).min(1).optional(),
    name: z.string({ message: NO_LEVEL_NAME }).trim().min(1, NO_LEVEL_NAME).max(POSITION_MAX.levelName, `O nome do nível pode ter no máximo ${POSITION_MAX.levelName} caracteres.`),
    responsibilities,
  }), { message: NO_LEVELS }).min(1, NO_LEVELS).max(POSITION_MAX.levels, `Uma posição pode ter no máximo ${POSITION_MAX.levels} níveis.`)
    .refine((ls) => new Set(ls.map((l) => nameKey(l.name))).size === ls.length, 'Já existe um nível com esse nome.'),
});
export type PositionInput = z.infer<typeof positionSchema>;
export const LEVEL_GONE = 'Esse nível não existe mais. Recarregue a página e tente de novo.';
/** Nível de uma pessoa; a posição vem dele. `null` tira os dois. */
export const personPositionSchema = z.object({ levelId: z.string().uuid(LEVEL_GONE).nullable() });
const BAD_DAY = 'Data inválida', JOINED_MIN = '1950-01-01';
/** O dia existe no calendário: 2026-02-31 tem o formato certo, mas não existe. */
const realDay = (v: string) => { const t = /^\d{4}-\d{2}-\d{2}$/.test(v) ? Date.parse(`${v}T00:00:00Z`) : NaN; return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === v; };
/** Dia em que a pessoa entrou na empresa, até hoje em Brasília. `null` tira a data. */
export const personJoinedSchema = z.object({
  joinedAt: z.string(BAD_DAY).refine((v) => realDay(v) && v >= JOINED_MIN, BAD_DAY).refine((v) => v <= todayIso(), 'Escolha uma data até hoje.').nullable(),
});
export const CATEGORY_SUGGESTIONS = ['Pesquisa e descoberta', 'Interação e prototipação', 'Visual e sistemas', 'Escrita e conteúdo', 'Dados e experimentação', 'Negócio e liderança'];
export const LEADER_TITLES = ['Head de Design', 'Design Manager', 'Design Lead', 'Diretor(a) de Design'];

// ---------- Decks da pessoa (M6) ----------
export const DELIVERY_STATUS = ['ENTREGUE', 'EM_ANDAMENTO', 'PAUSADA'] as const;
export const STUDY_TYPES = ['CURSO', 'LIVRO', 'VIDEO', 'ARTIGO', 'PODCAST', 'LINK'] as const;
export const POWERUP_TYPES = ['MENTORIA', 'CURSO', 'PROJETO'] as const;
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida');
export const urlText = text(500, 'O link pode ter até 500 caracteres. Use um mais curto.').refine((v) => { try { new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`); return /\./.test(v); } catch { return false; } }, 'Esse link não parece válido. Confere e tenta de novo.');
export const deliverySchema = z.object({
  title: text(160).min(1, 'Dê um título à entrega para seguir.'),
  description: text(1000).optional().default(''),
  initiativeId: z.string().uuid().nullable().optional().default(null),
  status: z.enum(DELIVERY_STATUS).default('ENTREGUE'),
  role: text(300).optional().default(''),
  impact: text(1000).optional().default(''),
  date: day.optional(),
  links: z.array(urlText).max(10).default([]),
});
export const deliveryImpactSchema = z.object({ impact: text(1000).min(1, 'Escreva o impacto para salvar.') });
export const studySchema = z.object({
  type: z.enum(STUDY_TYPES),
  title: text(200).min(1, 'Dê um título ao conteúdo para seguir.'),
  url: urlText.optional().or(z.literal('')).default(''),
  skillId: z.string().uuid().nullable().optional().default(null),
  total: z.number().int().min(1).max(60).default(10),
});
/** Conteúdo que o manager sugere: os mesmos campos do conteúdo, mais o motivo. */
export const suggestionSchema = studySchema.extend({
  reason: text(500, 'O motivo pode ter até 500 caracteres.').optional().default(''),
  /** sugerida a partir de uma skill, que passa a ser obrigatória */
  fromSkill: z.boolean().optional(),
}).refine((b) => !b.fromSkill || !!b.skillId, { path: ['skillId'], message: 'Escolha a skill para seguir.' });
export const suggestionAnswerSchema = z.object({ answer: z.enum(['ACEITAR', 'RECUSAR']) });
export const studyPatchSchema = z.object({ progress: z.number().int().min(0).max(60).optional(), notes: text(2000).optional() });
export const ratingSchema = z.object({ skillId: z.string().uuid(), selfScore: z.number().int().min(1).max(5).nullable().optional(), managerScore: z.number().int().min(1).max(5).nullable().optional() });
export const powerUpSchema = z.object({
  type: z.enum(POWERUP_TYPES, { message: 'Escolha um tipo para seguir.' }),
  name: text(160).min(1, 'Preencha para seguir.'),
  skill: text(80).optional().default(''),
  frequency: text(60).optional().default(''),
  progress: z.number().int().min(0).max(100).default(0),
});

/** Ciclo atual (trimestral por padrão; configurável por projeto é pergunta em aberto do PRD). */
export const currentCycle = (d = new Date()) => `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`;

// ---------- Jornada e Saúde (M6) ----------
const journeyActivity = z.object({ title: text(500).min(1, 'Escreva a atividade.'), signal: text(2000).min(1, 'Escreva o sinal desta atividade.'), status: z.enum(['NAO', 'PARCIAL', 'ATINGIDA']).optional() });
export const journeySchema = z.object({
  kind: z.enum(['OBJETIVO', 'FOCO']),
  title: text(2000).min(1, 'Escreva para seguir.'),
  why: text(2000).optional().default(''),
  signal: text(2000).optional().default(''),
  measure: text(2000).optional().default(''),
  activities: z.array(journeyActivity).max(20).optional().default([]),
  levelFrom: z.number().int().min(1).max(5).optional(),
  levelTo: z.number().int().min(1).max(5).optional(),
  practice: text(2000).optional().default(''),
}).refine((v) => v.kind !== 'OBJETIVO' || v.activities.length > 0 || !!v.signal.trim(), { message: 'Cadastre ao menos uma atividade, cada uma com o seu sinal.', path: ['activities'] })
  .refine((v) => v.kind !== 'FOCO' || (v.levelFrom !== undefined && v.levelTo !== undefined && v.levelTo > v.levelFrom), { message: 'A meta precisa ser maior que o nível de hoje.', path: ['levelTo'] });
// progresso manual (0-5) só vale para objetivos antigos, sem atividades; nos novos, marca-se o estado de uma atividade
export const journeyPatchSchema = z.object({
  progress: z.number().int().min(0).max(5).optional(),
  activity: z.object({ index: z.number().int().min(0).max(19), status: z.enum(['NAO', 'PARCIAL', 'ATINGIDA']) }).optional(),
}).refine((v) => v.progress !== undefined || v.activity !== undefined, { message: 'Nada para salvar.' });
// virada do ciclo: `measure` ausente mantém o prazo da carta original; vazio limpa
export const journeyCarrySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('CONTINUAR'), measure: text(2000).optional() }),
  z.object({ action: z.literal('ENCERRAR') }),
  z.object({ action: z.literal('DESFAZER') }),
], { error: 'Escolha se a carta continua ou se encerra.' });
const score = z.number().int().min(1, 'Responda as quatro perguntas').max(5);
export const healthSchema = z.object({ saude: score, design: score, produto: score, negocio: score, note: text(1000).optional().default('') });
export const HEALTH_DIMS = [
  { id: 'saude', title: 'Saúde no período', help: 'Energia, carga e bem-estar nas últimas semanas.', lo: 'Esgotada', hi: 'Com energia', tip: 'Sua saúde está baixa. Quer marcar um papo com o manager sobre carga?' },
  { id: 'design', title: 'Estratégia do time de design', help: 'Sabe para onde o time de design está indo?', lo: 'Nada claro', hi: 'Muito claro', tip: 'A estratégia de design ficou pouco clara. Posso sugerir ao manager um ritual de alinhamento.' },
  { id: 'produto', title: 'Estratégia do produto', help: 'Entende as prioridades e o porquê do roadmap?', lo: 'Nada claro', hi: 'Muito claro', tip: 'Que tal pedir ao PM um resumo das prioridades do trimestre?' },
  { id: 'negocio', title: 'Estratégia de negócio', help: 'Conecta o trabalho às metas da empresa?', lo: 'Nada claro', hi: 'Muito claro', tip: 'A estratégia de negócio está pouco clara. Quer levar isso para o próximo 1:1?' },
] as const;

// ---------- Decks do squad (M7) ----------
export const EVIDENCE_TYPES = ['Dado', 'Pesquisa', 'Fala de usuário', 'Link'] as const;
const evidence = z.object({ tipo: z.enum(EVIDENCE_TYPES), texto: text(500).min(1) });
const action = z.object({ texto: text(300).min(1), dono: text(80).optional().default(''), prazo: text(40).optional().default(''), done: z.boolean().optional().default(false) });
const lvl = z.number().int().min(1).max(5);
const nameOf = (msg: string) => text(160).min(1, msg);
export const squadCardSchema = z.discriminatedUnion('deck', [
  z.object({ deck: z.literal('DESAFIO'), title: nameOf('Dê um nome ao desafio para salvar.'), cenario: text(1500).optional().default(''), complexidade: lvl.default(3), evidencias: z.array(evidence).max(20).default([]), abordagem: text(1500).optional().default(''), acoes: z.array(action).max(30).default([]) }),
  z.object({ deck: z.literal('FRENTE'), title: nameOf('Dê um nome à frente para seguir.'), oque: text(1500).optional().default(''), impacto: text(1000).optional().default(''), nivel: lvl.default(1), evidencias: z.array(evidence).max(20).default([]), acoes: z.array(action).max(30).default([]), championPersonId: z.string().uuid().nullable().optional().default(null) }),
  z.object({ deck: z.literal('ESTRATEGIA'), title: nameOf('Dê um título ao item de estratégia.'), texto: text(2000).optional().default(''), agora: text(1500).optional().default(''), futuro: text(1500).optional().default(''), h1: text(1000).optional().default(''), h2: text(1000).optional().default(''), h3: text(1000).optional().default(''), acoes: z.array(action).max(30).default([]) }),
  z.object({ deck: z.literal('INDICADOR'), title: nameOf('Dê um nome ao indicador.'), porque: text(1500).optional().default(''), meta: text(120).optional().default(''), progresso: z.number().int().min(0).max(100).default(0), evidencias: z.array(evidence).max(20).default([]), acoes: z.array(action).max(30).default([]), valor: text(40).optional().default(''), variacao: z.enum(['sobe', 'desce', 'estavel']).default('estavel'), challengeId: z.string().uuid().nullable().optional().default(null) }),
  z.object({ deck: z.literal('ALAVANCA'), title: nameOf('Dê um nome à alavanca.'), objetivo: text(2000).optional().default(''), descricao: text(1500).optional().default(''), status: z.enum(['COMECANDO', 'EM_TESTE', 'EM_USO', 'CONCLUIDA']).default('COMECANDO'), resultados: text(1500).optional().default('') }),
]);
export type SquadCardInput = z.infer<typeof squadCardSchema>;
export const cardStatusSchema = z.object({ status: z.enum(['ABERTA', 'ENCERRADA']) });
export const SQUAD_DECK_SLUGS = { desafios: 'DESAFIO', frentes: 'FRENTE', estrategia: 'ESTRATEGIA', indicadores: 'INDICADOR', alavancas: 'ALAVANCA' } as const;

// ---------- Registros da pessoa (M6) ----------
/** Quantos itens cada lista do check-in aceita de uma vez. Os que continuam do último check-in não entram na conta. */
export const CHECKIN_LIST_MAX = 20;
export const checkinListFull = (lista: string) => `A lista “${lista}” aceita até ${CHECKIN_LIST_MAX} itens.`;
const items = (lista: string) => z.array(text(300).min(1)).max(CHECKIN_LIST_MAX, checkinListFull(lista)).default([]);
const evBase = { title: text(160).min(1, 'Dê um título ao registro para seguir.'), date: day.optional(), body: text(2000).optional().default('') };
/** O que o manager marcou na carta de retomada. O texto não vem do navegador: o servidor lê do último check-in (lib/checkin.ts). */
const retoma = z.object({
  eventId: z.string().min(1).max(80),
  itens: z.array(z.object({ lista: z.enum(['PEDIDO', 'COMBINADO']), i: z.number().int().min(0), estado: z.enum(['CONTINUA', 'FEITO', 'NAO_VALE']) }), { message: 'Dados inválidos' }).max(200, 'Dados inválidos'),
}, { message: 'Dados inválidos' });
export const eventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('CHECKIN'), ...evBase, pedidos: items('Pedidos'), radar: items('Radar'), combinados: items('Combinados'), proximo: items('Próximo encontro'), retoma: retoma.optional() }),
  z.object({ type: z.literal('FEEDBACK'), ...evBase, autor: text(120).optional().default(''), anexos: z.array(text(300).min(1)).max(10).default([]) }),
  z.object({ type: z.literal('PROMOCAO'), ...evBase, de: text(120).optional().default(''), para: text(120).optional().default(''), msg: text(1000).optional().default('') }),
  z.object({ type: z.literal('MERITO'), ...evBase, msg: text(1000).optional().default('') }),
  z.object({ type: z.literal('MUDANCA_TIME'), ...evBase, de: text(120).optional().default(''), para: text(120).optional().default(''), msg: text(1000).optional().default('') }),
]);
export type EventInput = z.infer<typeof eventSchema>;
export const eventCommentSchema = z.object({ text: text(1000).min(1, 'Escreva o comentário para publicar.') });
export const EVENT_TYPE_LABEL = { CHECKIN: 'Check-in', FEEDBACK: 'Feedback', ENTREGA: 'Entrega', PROMOCAO: 'Promoção', MERITO: 'Mérito', MUDANCA_TIME: 'Mudança de time' } as const;

// ---------- Iniciativas (M8.1) ----------
const mesaIds = z.array(z.string().uuid('Dados inválidos.')).max(100, 'Marque no máximo 100 pessoas.').refine((v) => new Set(v).size === v.length, 'A mesma pessoa foi marcada mais de uma vez.');
const initiativeTexts = {
  product: text(160, upTo('O produto', 160)).min(1, 'Diga qual é o produto da iniciativa para seguir.'),
  problem: text(1000, upTo('O problema', 1000)),
  need: text(1000, upTo('A necessidade', 1000)),
};
export const initiativeSchema = z.object({
  product: initiativeTexts.product,
  problem: initiativeTexts.problem.optional().default(''),
  need: initiativeTexts.need.optional().default(''),
  /** Ausente (aba antiga): vale quem cria. Lista vazia é respeitada. */
  participants: mesaIds.optional(),
});
export type InitiativeInput = z.infer<typeof initiativeSchema>;
/** Editar: só os textos que a pessoa mudou. O ausente continua ausente, para duas edições ao mesmo tempo não se desfazerem. */
export const initiativePatchSchema = z.object(initiativeTexts).partial()
  .refine((v) => Object.values(v).some((x) => x !== undefined), 'Mude algum texto para salvar.');
export type InitiativePatch = z.infer<typeof initiativePatchSchema>;
/** "Editar participantes": só o que a pessoa marcou e desmarcou, para duas edições ao mesmo tempo não se desfazerem. */
export const participantsPatchSchema = z.object({ add: mesaIds, remove: mesaIds })
  .refine((v) => !v.add.some((id) => v.remove.includes(id)), 'A mesma pessoa foi marcada e desmarcada.');
export const COMMENT_MAX = 1000;
/** Comentário na iniciativa. A conversa (`thread`) é conferida por `conversaDaIniciativa` (lib/initiativeTeam.ts). */
export const initiativeCommentSchema = z.object({ thread: z.string().max(120, 'Essa conversa não é desta iniciativa.'), text: text(COMMENT_MAX, upTo('O comentário', COMMENT_MAX)).min(1, 'Escreva o comentário para enviar.') });

// ---------- Reanálise de um ponto do parecer ----------
const contextText = text(CONTEXT_MAX, upTo('O contexto', CONTEXT_MAX)).min(1, 'Escreva o contexto para salvar.');
export const PONTO_INVALIDO = 'Esse ponto não existe neste parecer. Atualize a página.';
export const analysisNoteSchema = z.object({ runId: z.string().min(1).max(100), point: z.string().regex(POINT_KEY, PONTO_INVALIDO), text: contextText });
export const analysisNotePatchSchema = z.object({ text: contextText });

// ---------- Mesa da iniciativa (M8.3) ----------
export const CONTEXT_KINDS = ['IMPACTO', 'OBJETIVO', 'USUARIOS', 'METRICAS', 'SABEMOS', 'REGRAS', 'REFERENCIAS', 'TENTATIVAS', 'FLUXO'] as const;
export const CONTEXT_META: Record<(typeof CONTEXT_KINDS)[number], { title: string; hint: string; bg: string }> = {
  IMPACTO: { title: 'Impacto para o negócio', hint: 'O que muda para o negócio se der certo.', bg: '#F3D36B' },
  OBJETIVO: { title: 'Objetivo e expectativa', hint: 'Onde queremos chegar e o que se espera.', bg: '#B7A6FF' },
  USUARIOS: { title: 'Usuários', hint: 'Quem usa e em que situação.', bg: '#A9D8F5' },
  METRICAS: { title: 'Métricas', hint: 'Os números que mostram se funcionou.', bg: '#9BE3C3' },
  SABEMOS: { title: 'O que sabemos dos usuários', hint: 'Pesquisas, dados e relatos que já temos.', bg: '#F5A9D6' },
  REGRAS: { title: 'Regras de negócio', hint: 'Restrições legais, técnicas e de operação.', bg: '#F5F2EC' },
  REFERENCIAS: { title: 'Referências visuais', hint: 'Concorrentes e inspirações.', bg: '#F5A9D6' },
  TENTATIVAS: { title: 'Tentativas anteriores', hint: 'O que já foi tentado e o que aprendemos.', bg: '#F3D36B' },
  FLUXO: { title: 'Fluxo ou protótipo', hint: 'O fluxo atual ou um protótipo existente.', bg: '#A9D8F5' },
};
export const contextCardSchema = z.object({ text: text(2000, upTo('O texto da carta', 2000)).optional().default(''), links: z.array(urlText).max(10, 'Cada carta aceita até 10 links. Tire algum para salvar.').default([]) })
  .refine((v) => v.text || v.links.length, 'Escreva algo ou adicione um link.');
export const CLOSE_OUTCOMES = ['ENTREGUE', 'PARCIAL', 'CANCELADA'] as const;
export const CLOSE_RESULTS = ['VEIO', 'PARTE', 'NAO', 'CEDO'] as const;
export type CloseOutcome = (typeof CLOSE_OUTCOMES)[number];
export type CloseResult = (typeof CLOSE_RESULTS)[number];
const closeNote = text(1000, upTo('O aprendizado', 1000)).optional().default('');
const closeResult = z.enum(CLOSE_RESULTS, { message: 'Diga se o resultado veio para seguir.' });
const closeDone = {
  note: closeNote,
  participants: mesaIds.default([]),
  delivery: text(160, upTo('O nome da entrega', 160)).default(''),
  result: closeResult,
  impact: text(1000, upTo('O que mudou', 1000)).optional().default(''),
};
/** Encerramento. Em "Cancelada" só valem o desfecho e o aprendizado: o resto é ignorado, mesmo se vier. */
export const closeSchema = z.discriminatedUnion('outcome', [
  z.object({ outcome: z.literal('ENTREGUE'), ...closeDone }),
  z.object({ outcome: z.literal('PARCIAL'), ...closeDone }),
  z.object({ outcome: z.literal('CANCELADA'), note: closeNote }),
], { error: 'Escolha como a iniciativa terminou.' })
  .refine((v) => v.outcome === 'CANCELADA' || !v.participants.length || !!v.delivery, { message: 'Dê um nome à entrega para seguir.', path: ['delivery'] })
  .transform((v) => (v.outcome === 'CANCELADA' ? { ...v, participants: [] as string[], delivery: '', result: null, impact: '' } : v));
export type CloseInput = z.infer<typeof closeSchema>;
/** "Contar o resultado", com a iniciativa já encerrada. */
export const closeResultSchema = z.object({ result: closeResult, impact: text(1000, upTo('O que mudou', 1000)).optional().default('') });

export const figmaTokenSchema = z.object({ token: z.string().trim().min(20, 'Cole o token inteiro').max(300).regex(/^[A-Za-z0-9_.-]+$/, 'Esse token tem caracteres que o Figma não usa') });
const contextKind = z.enum(CONTEXT_KINDS, 'Carta de contexto desconhecida.');
export const figmaImportSchema = z.object({ kind: contextKind, url: z.string('Cole o link do Figma').trim().min(1, 'Cole o link do Figma').max(500, 'O link do Figma pode ter até 500 caracteres. Selecione a tela no Figma, copie o link dela e cole aqui.') });

// ---------- Anexos (M8.3) ----------
export const attachmentRequestSchema = z.object({
  kind: contextKind, name: text(200, 'O nome do arquivo pode ter até 200 caracteres. Renomeie e envie de novo.').min(1, 'O arquivo está sem nome. Renomeie e envie de novo.'),
  mime: text(120).min(1), size: z.number().int().positive('O arquivo está vazio. Escolha outro.'),
});

// ---------- Integração com a Anthropic (Administração › Integrações) ----------
/** Chave da API (formato sk-ant-…) e modelo do agente; os dois são opcionais para dar para trocar um sem o outro. */
export const anthropicSettingsSchema = z.object({
  apiKey: z.string().trim().regex(/^sk-ant-[A-Za-z0-9_-]{20,300}$/, 'Essa não parece uma chave da Anthropic (ela começa com sk-ant-)').optional(),
  model: z.enum(['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-fable-5-2']).optional(),
});

// ---------- Novidades ----------
export const notificationReadSchema = z.union([
  z.strictObject({ ids: z.array(z.string().min(1).max(120)).min(1).max(50) }),
  z.strictObject({ all: z.literal(true) }),
], { error: 'Escolha as novidades que quer marcar como lidas.' });

// ---------- Ecossistema ----------
const eco = (max: number, field: string) => z.string().trim().max(max, `${field} pode ter no máximo ${max} caracteres.`);
export const ecoProductSchema = z.object({
  name: eco(ECO_LIMITS.name, 'O nome').min(1, 'Dê um nome ao produto para seguir.'),
  tagline: eco(ECO_LIMITS.tagline, 'A frase').optional().default(''),
  stage: z.enum(ECO_STAGES, { message: 'Escolha o momento do produto.' }),
  color: z.enum(ECO_COLORS, { message: 'Escolha a cor do produto.' }),
  // sem repetição e sempre na ordem da plataforma
  decks: z.array(z.enum(ECO_DECKS, { message: 'Esse deck não existe.' })).min(1, 'Ligue pelo menos um deck.').transform((v) => ECO_DECKS.filter((d) => v.includes(d))),
});
export type EcoProductInput = z.infer<typeof ecoProductSchema>;

/** Carta do ecossistema: confere os campos do deck (ECO_RULES) e zera o que não é dele. */
export const ecoCardSchema = z.object({
  deck: z.enum(ECO_DECKS, { message: 'Esse deck não existe.' }),
  title: eco(ECO_LIMITS.title, 'O título').min(1, 'Escreva o título da carta para seguir.'),
  description: eco(ECO_LIMITS.description, 'A descrição').optional().default(''),
  kind: z.string().trim().optional().default(''),
  level: z.string().trim().optional().default(''),
  value: eco(ECO_LIMITS.value, 'O valor').optional().default(''),
  target: eco(ECO_LIMITS.target, 'A meta').optional().default(''),
  // sem valor padrão: ausente fica ausente, e editar por uma aba antiga não apaga a direção gravada
  direction: z.enum(['', ...ECO_DIRECTIONS], { message: 'Escolha se ele melhora subindo ou caindo.' }).optional(),
  scoreNow: z.number().nullable().optional().default(null),
  scoreTarget: z.number().nullable().optional().default(null),
}).transform((v, ctx) => {
  const rule = ECO_RULES[v.deck];
  const bad = (field: string, message: string) => ctx.addIssue({ code: 'custom', message, path: [field] });
  const isScore = (n: number | null) => n !== null && Number.isInteger(n) && n >= 1 && n <= 5;
  if (rule.kinds && !rule.kinds.includes(v.kind)) bad('kind', 'Escolha uma das opções do deck.');
  if (rule.levels && !rule.levels.includes(v.level)) bad('level', v.deck === 'apostas' ? 'Escolha a confiança.' : 'Escolha o impacto.');
  if (rule.score && !isScore(v.scoreNow)) bad('scoreNow', 'Dê a nota de hoje, de 1 a 5.');
  if (rule.score && !isScore(v.scoreTarget)) bad('scoreTarget', 'Dê a nota do alvo, de 1 a 5.');
  return {
    deck: v.deck, title: v.title, description: v.description, kind: rule.kinds ? v.kind : '', level: rule.levels ? v.level : '',
    value: rule.value ? v.value : '', target: rule.target ? v.target : '', direction: rule.direction ? v.direction : '' as const,
    scoreNow: rule.score ? v.scoreNow : null, scoreTarget: rule.score ? v.scoreTarget : null,
  };
});
export type EcoCardInput = z.infer<typeof ecoCardSchema>;
