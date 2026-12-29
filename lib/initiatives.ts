import { db } from './db';
import { accessibleWhere } from './projects';
import { fail, requireUser, isResponse } from './api/http';
import type { SessionUser } from './session';
import type { NextResponse } from 'next/server';
import type { InitiativeStatus } from '@prisma/client';

export const isClosed = (i: { status: InitiativeStatus }) => i.status === 'ENCERRADA';
/** Iniciativa encerrada só se lê ou se reabre. A tela reconhece o caso pelo `code`. */
export const closedFail = () => fail(409, 'Esta iniciativa foi encerrada. Reabra para fazer mudanças.', { code: 'CLOSED' });

/** Iniciativa de um projeto a que a pessoa tem acesso. Quem tem acesso ao projeto, IC ou manager, lê e conduz. */
export async function initiativeAccess(id: string): Promise<{ user: SessionUser; initiative: { id: string; projectId: string; product: string; status: InitiativeStatus; tableOpenedAt: Date | null } } | NextResponse> {
  const user = await requireUser();
  if (isResponse(user)) return user;
  const initiative = await db.initiative.findFirst({ where: { id, project: accessibleWhere(user.id) }, select: { id: true, projectId: true, product: true, status: true, tableOpenedAt: true } });
  if (!initiative) return fail(404, 'Iniciativa não encontrada');
  return { user, initiative };
}

/** O mesmo acesso, para as rotas que mudam a iniciativa: encerrada responde 409. */
export async function openInitiativeAccess(id: string): ReturnType<typeof initiativeAccess> {
  const ctx = await initiativeAccess(id);
  return !isResponse(ctx) && isClosed(ctx.initiative) ? closedFail() : ctx;
}
