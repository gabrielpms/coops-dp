import type { Estado } from './checkin';
import { db } from './db';
import { checkinSignal } from './signals';

// Sinais de uso (docs/iniciativas/sinais-de-uso): somas por mês do que já está gravado. Sem nome de pessoa e sem nada de saúde.
export type Part = { n: number; total: number };
export type UsageMonth = {
  /** AAAA-MM, no calendário de Brasília. */
  month: string;
  /** Pessoas com check-in, de quantas estavam no projeto. */
  checkins: Part;
  /** `n`: feitos; `dropped`: não valem mais; `open`: continuam. */
  items: Part & { dropped: number; open: number };
  /** `n`: mais de uma pessoa e resultado registrado. */
  initiatives: Part & { shared: number; withResult: number };
  /** Projetos com check-in no mês. */
  activeProjects: number;
};
export type Usage = { /** Do mais antigo ao atual. */ months: UsageMonth[]; /** Pessoas hoje com 30 dias ou mais sem check-in. */ stale: number; projects: number };
export type UsageScope = { kind: 'projects'; ids: string[] } | { kind: 'all' };

/** O que sai do banco: só projetos ativos, check-ins não arquivados e iniciativas encerradas. */
export type UsageRows = {
  projects: { id: string; ownerId: string }[];
  people: { id: string; projectId: string; userId: string | null; createdAt: Date; deletedAt: Date | null }[];
  checkins: { personId: string; date: Date; data: unknown }[];
  /** Último check-in de cada pessoa, de qualquer época. */
  last: { personId: string; date: Date | null }[];
  initiatives: { closedAt: Date | null; closeOutcome: string | null; closeResult: string | null; people: number }[];
};

export const USAGE_MONTHS = 6;
const COM_RESULTADO = ['VEIO', 'PARTE', 'NAO']; // "Ainda é cedo" ainda não é resultado

const brasilia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
/** Mês de um instante (entrada, saída, encerramento), em Brasília. */
const monthOf = (d: Date) => brasilia.format(d).slice(0, 7);
/** Mês do check-in: o dia gravado em UTC, como em lib/checkin.ts. Em Brasília, o dia 1º informado cairia no mês anterior. */
const checkinMonth = (d: Date) => d.toISOString().slice(0, 7);
const startOf = (month: string, add = 0) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + add, 1)); };

/** Os últimos seis meses, do mais antigo ao atual. */
export function usageMonths(now: Date): string[] {
  const current = monthOf(now);
  return Array.from({ length: USAGE_MONTHS }, (_, i) => checkinMonth(startOf(current, i - USAGE_MONTHS + 1)));
}

/** Estados dos itens retomados. O JSON antigo não tem `retomados`; o que não tem o formato esperado fica de fora. */
function estados(data: unknown): Estado[] {
  const list = (data as { retomados?: unknown } | null)?.retomados;
  return Array.isArray(list) ? list.map((r) => r?.estado).filter((e) => e === 'FEITO' || e === 'NAO_VALE' || e === 'CONTINUA') : [];
}

export function computeUsage(rows: UsageRows, now: Date): Usage {
  const owner = new Map(rows.projects.map((p) => [p.id, p.ownerId]));
  // ninguém faz check-in com quem é dono do projeto
  const people = rows.people.filter((p) => owner.has(p.projectId) && p.userId !== owner.get(p.projectId));
  const projectOf = new Map(people.map((p) => [p.id, p.projectId]));
  const stays = people.map((p) => ({ id: p.id, from: monthOf(p.createdAt), to: p.deletedAt && monthOf(p.deletedAt) }));
  const checkins = rows.checkins.filter((c) => projectOf.has(c.personId)).map((c) => ({ personId: c.personId, month: checkinMonth(c.date), estados: estados(c.data) }));
  const closed = rows.initiatives.filter((i) => i.closeOutcome !== 'CANCELADA')
    .map((i) => ({ month: i.closedAt && monthOf(i.closedAt), shared: i.people > 1, withResult: COM_RESULTADO.includes(i.closeResult ?? '') }));

  const months = usageMonths(now).map((month): UsageMonth => {
    const inMonth = checkins.filter((c) => c.month === month), items = inMonth.flatMap((c) => c.estados), ended = closed.filter((i) => i.month === month);
    const talked = new Set(inMonth.map((c) => c.personId));
    // um check-in pode ter data anterior à entrada da pessoa: ela também entra no total
    const total = stays.filter((p) => talked.has(p.id) || (p.from <= month && (!p.to || p.to >= month))).length;
    const count = (e: Estado) => items.filter((x) => x === e).length;
    return {
      month,
      checkins: { n: talked.size, total },
      items: { n: count('FEITO'), total: items.length, dropped: count('NAO_VALE'), open: count('CONTINUA') },
      initiatives: { n: ended.filter((i) => i.shared && i.withResult).length, total: ended.length, shared: ended.filter((i) => i.shared).length, withResult: ended.filter((i) => i.withResult).length },
      activeProjects: new Set([...talked].map((id) => projectOf.get(id))).size,
    };
  });
  const last = new Map(rows.last.map((l) => [l.personId, l.date]));
  const stale = people.filter((p) => !p.deletedAt && checkinSignal(last.get(p.id) ?? null, p.createdAt, now)).length;
  return { months, stale, projects: rows.projects.length };
}

/** Não confere permissão: quem chama passa só os projetos da pessoa, e `all` só depois de `isCoopsTeam`. */
export async function usageFor(scope: UsageScope, now = new Date()): Promise<Usage> {
  const months = usageMonths(now);
  // meia-noite UTC vem antes da de Brasília: a busca traz algumas horas a mais, e o cálculo separa
  const from = startOf(months[0]), to = startOf(months[USAGE_MONTHS - 1], 1);
  const project = { deletedAt: null, ...(scope.kind === 'projects' ? { id: { in: scope.ids } } : {}) };
  const checkin = { type: 'CHECKIN', archivedAt: null } as const, inPeriod = { ...checkin, date: { gte: from, lt: to } };
  const [projects, people, checkins, last, initiatives] = await Promise.all([
    db.project.findMany({ where: project, select: { id: true, ownerId: true } }),
    db.person.findMany({
      where: { project, OR: [{ deletedAt: null }, { deletedAt: { gte: from } }, { personEvents: { some: inPeriod } }] },
      select: { id: true, projectId: true, userId: true, createdAt: true, deletedAt: true },
    }),
    db.personEvent.findMany({ where: { ...inPeriod, person: { project } }, select: { personId: true, date: true, data: true } }),
    db.personEvent.groupBy({ by: ['personId'], where: { ...checkin, person: { deletedAt: null, project } }, _max: { date: true } }),
    db.initiative.findMany({ where: { project, status: 'ENCERRADA', closedAt: { gte: from } }, select: { closedAt: true, closeOutcome: true, closeResult: true, _count: { select: { participants: true } } } }),
  ]);
  return computeUsage({
    projects, people, checkins,
    last: last.map((l) => ({ personId: l.personId, date: l._max.date })),
    initiatives: initiatives.map(({ _count, ...i }) => ({ ...i, people: _count.participants })),
  }, now);
}

/** Equipe da Coops: e-mails de COOPS_EQUIPE, separados por vírgula. Conta criada pela liderança nunca vale: outra pessoa pode trocar o e-mail e a senha dela. */
export function isCoopsTeam(user: { email: string; managedLogin: boolean }): boolean {
  const key = (s: string) => s.trim().toLowerCase(), email = key(user.email);
  return !user.managedLogin && !!email && (process.env.COOPS_EQUIPE ?? '').split(',').map(key).includes(email);
}
