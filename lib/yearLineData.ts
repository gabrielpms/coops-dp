import { db } from './db';
import { yearLine, yearMonths, type YearLine } from './yearLine';

/** Os últimos 12 meses da pessoa. Quem chama já conferiu o acesso ao perfil; `canSeeHealth` vem de lib/healthAccess.ts. */
export async function personYear(personId: string, { isOwn, canSeeHealth }: { isOwn: boolean; canSeeHealth: boolean }): Promise<YearLine> {
  const now = new Date(), from = `${yearMonths(now)[0]}-01`;
  const recorded = { gte: new Date(from), lte: now }; // datas de registro: meia-noite UTC
  // sem acesso, ou a liderança sem o acordo da pessoa, a consulta de saúde nem acontece
  const health = async () => {
    if (!canSeeHealth) return null;
    if (!isOwn && !(await db.person.findFirst({ where: { id: personId, healthConsentAt: { not: null } }, select: { id: true } }))) return null;
    return db.healthCheckin.findMany({
      where: { personId, createdAt: { gte: new Date(`${from}T00:00:00-03:00`) }, ...(isOwn ? {} : { person: { healthConsentAt: { not: null } } }) },
      select: { id: true, createdAt: true, saude: true, design: true, produto: true, negocio: true, note: true },
    });
  };
  const live = { personId, deletedAt: null };
  const [healthRows, powerUps, studies, promotions, checkin] = await Promise.all([
    health(),
    // sem limite de data: um power up antigo ainda diz qual estudo é o mesmo curso
    db.powerUp.findMany({ where: live, select: { id: true, createdAt: true, completedAt: true, progress: true, type: true, name: true, frequency: true } }),
    db.studyItem.findMany({ where: live, select: { id: true, createdAt: true, completedAt: true, progress: true, total: true, type: true, title: true, powerUpId: true } }),
    db.personEvent.findMany({ where: { personId, type: 'PROMOCAO', archivedAt: null, date: recorded }, select: { id: true, date: true, createdAt: true, title: true, data: true } }),
    db.personEvent.findFirst({ where: { personId, type: 'CHECKIN', archivedAt: null, date: recorded }, orderBy: { date: 'desc' }, select: { date: true } }),
  ]);
  return yearLine({ health: healthRows, powerUps, studies, promotions, lastCheckin: checkin?.date ?? null }, now);
}
