import { db } from './db';
import { accessibleWhere } from './projects';
import { fail, requireUser, isResponse } from './api/http';
import type { SessionUser } from './session';
import type { NextResponse } from 'next/server';

/** Iniciativa de um projeto a que a pessoa tem acesso. Quem tem acesso ao projeto, IC ou manager, lê e conduz. */
export async function initiativeAccess(id: string): Promise<{ user: SessionUser; initiative: { id: string; projectId: string; product: string; tableOpenedAt: Date | null } } | NextResponse> {
  const user = await requireUser();
  if (isResponse(user)) return user;
  const initiative = await db.initiative.findFirst({ where: { id, project: accessibleWhere(user.id) }, select: { id: true, projectId: true, product: true, tableOpenedAt: true } });
  if (!initiative) return fail(404, 'Iniciativa não encontrada');
  return { user, initiative };
}
