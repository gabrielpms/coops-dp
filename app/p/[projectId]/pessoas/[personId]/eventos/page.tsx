import { db } from '@/lib/db';
import { loadPersonPage } from '@/lib/person';
import { readDraft } from '@/lib/drafts';
import { retomadaDe } from '@/lib/checkin';
import { selfRecorded } from '@/lib/feedback';
import { arrivalOf } from '@/lib/notifications/arrival';
import { EventosClient, type EventView } from './EventosClient';

export const dynamic = 'force-dynamic';
const KINDS = ['CHECKIN', 'FEEDBACK', 'PROMOCAO', 'MERITO', 'MUDANCA_TIME'] as const;

export default async function EventosPage({ params, searchParams }: { params: Promise<{ projectId: string; personId: string }>; searchParams: Promise<{ novidade?: string | string[] }> }) {
  const { projectId, personId } = await params;
  const { novidade } = await searchParams;
  const { user, person, isOwn, isManager, invited } = await loadPersonPage(projectId, personId);
  const [events, deliveries, drafts, arrival] = await Promise.all([
    db.personEvent.findMany({ where: { personId }, orderBy: { date: 'desc' }, include: { comments: { orderBy: { createdAt: 'asc' } } } }),
    db.delivery.findMany({ where: { personId, deletedAt: null, status: 'ENTREGUE' }, orderBy: { date: 'desc' }, select: { id: true, title: true, description: true, date: true } }),
    isManager ? Promise.all(KINDS.map((k) => readDraft<any>(user.id, `event:${k}`, personId))) : isOwn ? Promise.all([null, null, null, null, null].map((_, i) => (i === 1 ? readDraft<any>(user.id, 'event:FEEDBACK', personId) : null))) : [null, null, null, null, null],
    typeof novidade === 'string' && novidade ? arrivalOf(user.id, personId, novidade) : null,
  ]);
  // O líder da pessoa: quem lidera quem ela reporta; sem isso, quem lidera o squad dela; sem líder, ela mesma (quem lidera a si).
  const leaderRow = (await db.leadershipMember.findFirst({ where: { personId, leadership: { deletedAt: null, person: { deletedAt: null } } }, orderBy: { leadership: { createdAt: 'asc' } }, select: { leadership: { select: { person: { select: { avatar: true } } } } } }))?.leadership.person
    ?? (await db.leadershipSquad.findFirst({ where: { squad: { deletedAt: null, members: { some: { personId } } }, leadership: { deletedAt: null, person: { deletedAt: null } } }, orderBy: { leadership: { createdAt: 'asc' } }, select: { leadership: { select: { person: { select: { avatar: true } } } } } }))?.leadership.person;
  const authors = await db.user.findMany({ where: { id: { in: [...new Set(events.map((e) => e.createdById).filter((x): x is string => !!x))] } }, select: { id: true, name: true, role: true } });
  // Entregas aparecem como eventos (derivados: não são gravados aqui)
  const list: EventView[] = [
    ...events.map((e) => ({ id: e.id, type: e.type as EventView['type'], title: e.title, date: e.date.toISOString().slice(0, 10), data: (e.data as any) ?? {}, archived: !!e.archivedAt, mine: e.createdById === user.id, selfRecorded: selfRecorded(e, person, user.id), author: (() => { const a = authors.find((x) => x.id === e.createdById); return a ? `${a.name}${a.role === 'MANAGER' ? ' · manager' : ''}` : ''; })(), comments: e.comments.map((c) => ({ id: c.id, authorName: c.authorName, text: c.text, createdAt: c.createdAt.toISOString() })) })),
    ...deliveries.map((d) => ({ id: `d-${d.id}`, type: 'ENTREGA' as const, title: d.title, date: d.date.toISOString().slice(0, 10), data: { body: d.description ?? '' }, archived: false, mine: false, selfRecorded: null, author: '', comments: [] })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1));
  return (
    <EventosClient
      user={{ name: user.name, email: user.email, role: user.role, avatar: user.avatar as any }}
      person={{ id: person.id, name: person.name, avatar: (person.avatar as any) ?? null, invited }} leaderAvatar={(leaderRow?.avatar as any) ?? null} projectId={projectId} isOwn={isOwn} isManager={isManager} events={list} arrival={arrival} retomada={isManager ? retomadaDe(events) : null}
      drafts={Object.fromEntries(KINDS.map((k, i) => [k, (drafts as any[])[i] ?? null]))}
    />
  );
}
