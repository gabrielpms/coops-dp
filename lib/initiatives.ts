import { db } from './db';
import { accessibleWhere } from './projects';
import { fail, requireUser, isResponse } from './api/http';
import type { SessionUser } from './session';
import type { NextResponse } from 'next/server';
import type { InitiativeStatus } from '@prisma/client';

export const isClosed = (i: { status: InitiativeStatus }) => i.status === 'ENCERRADA';
/** A iniciativa some só quando alguém a exclui. A mesma frase nas rotas, no encerramento e no conector do Claude. */
export const NAO_ENCONTRADA = 'Iniciativa não encontrada. Ela pode ter sido excluída.';
/** Excluir apaga o trabalho do time e não tem volta: só quem abriu e os managers. As antigas não têm autor. Quem chama já conferiu o acesso ao projeto. */
export const canDelete = (user: Pick<SessionUser, 'id' | 'role'>, i: { createdById: string | null }) => user.role === 'MANAGER' || i.createdById === user.id;
/** Iniciativa encerrada só se lê ou se reabre. A tela reconhece o caso pelo `code`. */
export const closedFail = () => fail(409, 'Esta iniciativa foi encerrada. Reabra para fazer mudanças.', { code: 'CLOSED' });

/** A dúvida saiu com a iniciativa aberta: alguém preencheu o problema em "Editar". A tela reconhece o caso pelo `code`. */
export const DUVIDA_RESPONDIDA = 'Essa dúvida já foi respondida por outra pessoa. Atualizamos a tela para você.';
export const doubtGone = () => fail(404, DUVIDA_RESPONDIDA, { code: 'DOUBT_GONE' });

/** Iniciativa de um projeto a que a pessoa tem acesso. Quem tem acesso ao projeto, IC ou manager, lê e conduz. */
export async function initiativeAccess(id: string): Promise<{ user: SessionUser; initiative: { id: string; projectId: string; product: string; status: InitiativeStatus; tableOpenedAt: Date | null; createdById: string | null } } | NextResponse> {
  const user = await requireUser();
  if (isResponse(user)) return user;
  const initiative = await db.initiative.findFirst({ where: { id, project: accessibleWhere(user.id) }, select: { id: true, projectId: true, product: true, status: true, tableOpenedAt: true, createdById: true } });
  if (!initiative) return fail(404, NAO_ENCONTRADA);
  return { user, initiative };
}

/** O mesmo acesso, para as rotas que mudam a iniciativa: encerrada responde 409. */
export async function openInitiativeAccess(id: string): ReturnType<typeof initiativeAccess> {
  const ctx = await initiativeAccess(id);
  return !isResponse(ctx) && isClosed(ctx.initiative) ? closedFail() : ctx;
}
