import { db } from './db';
import { healthViewers } from './healthAccess';
import { projectCycle } from './projectCycle';
import { checkinSignal, healthSignal, type Signal } from './signals';

/** Sinais de cada pessoa do projeto para quem está olhando; só entra no mapa quem tem algum. A saúde só é buscada para quem este usuário lidera e com o acordo em dia. */
export async function teamSignals(projectId: string, viewerId: string): Promise<Map<string, Signal[]>> {
  const [people, checkins, viewers, { months }] = await Promise.all([
    db.person.findMany({ where: { projectId, deletedAt: null }, select: { id: true, userId: true, createdAt: true } }),
    db.personEvent.groupBy({ by: ['personId'], where: { type: 'CHECKIN', archivedAt: null, person: { projectId, deletedAt: null } }, _max: { date: true } }),
    healthViewers(projectId),
    projectCycle(projectId),
  ]);
  const others = people.filter((p) => p.userId !== viewerId); // a própria carta não mostra sinal
  const allowed = others.filter((p) => viewers.get(p.id)?.viewer?.id === viewerId).map((p) => p.id);
  const answers = allowed.length ? await db.healthCheckin.findMany({
    where: { personId: { in: allowed }, person: { healthConsentAt: { not: null } } },
    orderBy: { createdAt: 'desc' }, distinct: ['personId'],
    select: { personId: true, cycle: true, saude: true, design: true, produto: true, negocio: true },
  }) : [];
  const lastCheckin = new Map(checkins.map((c) => [c.personId, c._max.date])), lastAnswer = new Map(answers.map((a) => [a.personId, a]));
  return new Map(others.map((p): [string, Signal[]] => [p.id, [healthSignal(lastAnswer.get(p.id) ?? null, months), checkinSignal(lastCheckin.get(p.id) ?? null, p.createdAt)].filter((s) => s !== null)]).filter(([, s]) => s.length));
}
