import { db } from '@/lib/db';
import { openSecret } from '@/lib/secret';
import type { Alert } from './rules';

const DAY = 24 * 60 * 60 * 1000;
export const INVITE_STALE_DAYS = 3;

/** Avisos ativos do projeto, gerados do estado real (o aviso some quando a causa some). */
export async function projectAlerts(projectId: string, now = Date.now()): Promise<Alert[]> {
  const p = await db.project.findUnique({
    where: { id: projectId },
    select: {
      createdAt: true,
      owner: { select: { anthropicKey: true } },
      _count: { select: { skills: true } },
      invites: { where: { status: 'PENDING' }, select: { id: true, name: true, createdAt: true } },
    },
  });
  if (!p) return [];
  const out: Alert[] = [];

  if (!openSecret(p.owner.anthropicKey)) {
    out.push({
      id: 'integration:anthropic', severity: 'block', category: 'Integrações', icon: 'plug',
      title: 'O agente não analisa iniciativas enquanto a chave não estiver conectada',
      body: 'Conecte a chave da Anthropic para voltar a rodar análises. Até lá, você ainda pode montar a mesa e anexar material.',
      action: { label: 'Conectar chave', key: 'open-integrations' }, resolver: 'manager', triggers: ['run-analysis'], createdAt: p.createdAt.getTime(),
    });
  }

  for (const i of p.invites) {
    if (now - i.createdAt.getTime() < INVITE_STALE_DAYS * DAY) continue;
    out.push({
      id: `invite:${i.id}`, severity: 'warn', category: 'Time', icon: 'people', groupKey: 'invite-pending',
      title: `${i.name} ainda não entrou no projeto`,
      body: 'O convite está pendente há mais de 3 dias. Reenvie ou confira o e-mail.',
      action: { label: 'Ver o time', key: 'open-team' }, resolver: 'manager', createdAt: i.createdAt.getTime(),
    });
  }

  if (p._count.skills === 0) {
    out.push({
      id: 'usage:no-skills', severity: 'info', category: 'Uso', icon: 'info',
      title: 'As notas de skills ficam vazias até o projeto ter skills',
      body: 'Defina as skills do projeto na Administração para o time começar a se avaliar.',
      action: { label: 'Definir skills', key: 'open-admin' }, resolver: 'manager', createdAt: p.createdAt.getTime(),
    });
  }
  return out;
}

/** Dispensados da pessoa neste projeto → { [alertId]: epochMs }. */
export async function dismissedFor(userId: string, projectId: string) {
  const rows = await db.alertDismissal.findMany({ where: { userId, projectId }, select: { alertId: true, dismissedAt: true } });
  return Object.fromEntries(rows.map((r) => [r.alertId, r.dismissedAt.getTime()])) as Record<string, number>;
}
