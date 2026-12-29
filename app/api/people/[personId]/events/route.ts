import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { eventSchema, type EventInput } from '@/lib/validation';
import { aplicarMarcas, continuam, retomadaDe } from '@/lib/checkin';
import { personAccess } from '@/lib/person';
import { notifyEvent } from '@/lib/notifications/events';

const DESATUALIZADO = 'Saiu um check-in novo enquanto você escrevia. Confira o que ficou em aberto.';
type Checkin = Extract<EventInput, { type: 'CHECKIN' }>;

type Ctx = { params: Promise<{ personId: string }> };

// O manager registra os eventos (check-in, promoção, mérito, mudança); feedback: manager ou a própria pessoa.
export async function POST(req: Request, { params }: Ctx) {
  const { personId } = await params;
  const ctx = await personAccess(personId);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, eventSchema);
  if (isResponse(body)) return body;
  if (!ctx.isManager && !(ctx.isOwn && body.type === 'FEEDBACK')) return fail(403, 'Só o manager registra este tipo de evento');
  const e = body.type === 'CHECKIN' ? await registrarCheckin(personId, ctx.user.id, body) : await registrar(personId, ctx.user.id, body);
  if (isResponse(e)) return e;
  await db.draft.deleteMany({ where: { userId: ctx.user.id, scope: `event:${body.type}`, entityId: personId } });
  // feedback que a própria pessoa registra não vira novidade
  if (ctx.isManager) await notifyEvent(ctx.user, ctx.person, e);
  return json({ event: { id: e.id } }, 201);
}

function registrar(personId: string, userId: string, { type, title, date, ...data }: Exclude<EventInput, Checkin>) {
  return db.personEvent.create({ data: { personId, type, title, date: date ? new Date(date) : new Date(), data, createdById: userId } });
}

/** O check-in continua o anterior: o que ficou em aberto entra no novo, antes do que é novo, com o resultado de cada item. */
function registrarCheckin(personId: string, userId: string, { type, title, date, retoma, ...data }: Checkin) {
  return db.$transaction(async (tx) => {
    // um check-in por pessoa de cada vez: quem chega junto espera aqui e encontra o que o primeiro gravou
    const pessoa = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Person" WHERE "id" = ${personId} AND "deletedAt" IS NULL FOR UPDATE`;
    if (!pessoa.length) return fail(404, 'Pessoa não encontrada');
    const anterior = retomadaDe(await tx.personEvent.findMany({ where: { personId, type, archivedAt: null }, select: { id: true, type: true, date: true, createdAt: true, archivedAt: true, data: true } }));
    if (retoma && retoma.eventId !== anterior?.eventId) return fail(409, DESATUALIZADO);
    const retomados = aplicarMarcas(anterior?.itens ?? [], retoma?.itens ?? []);
    if (!retomados) return fail(400, 'Dados inválidos');
    const now = new Date();
    return tx.personEvent.create({
      data: {
        personId, type, title, date: date ? new Date(date) : now, createdById: userId,
        createdAt: now, // depois da trava, para a ordem dos check-ins do mesmo dia ser a ordem em que foram gravados
        data: {
          ...data,
          pedidos: [...continuam(retomados, 'PEDIDO'), ...data.pedidos],
          combinados: [...continuam(retomados, 'COMBINADO'), ...data.combinados],
          ...(anterior ? { retomaDe: anterior.eventId, retomados } : {}),
        },
      },
    });
  }, { maxWait: 5000, timeout: 10000 });
}
