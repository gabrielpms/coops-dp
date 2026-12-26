import { db } from '@/lib/db';
import { projectReadiness } from '@/lib/agent/readiness';
import { hasMcpConnection } from '@/lib/mcp/token';
import type { Alert } from './rules';

const DAY = 24 * 60 * 60 * 1000;
export const INVITE_STALE_DAYS = 3;

/** Avisos ativos do projeto para quem está vendo, gerados do estado real (o aviso some quando a causa some). */
export async function projectAlerts(projectId: string, viewer: { id: string; role: 'IC' | 'MANAGER' }, now = Date.now()): Promise<Alert[]> {
  const p = await db.project.findUnique({
    where: { id: projectId },
    select: {
      createdAt: true,
      _count: { select: { skills: true } },
      invites: { where: { status: 'PENDING' }, select: { id: true, name: true, createdAt: true } },
    },
  });
  if (!p) return [];
  const out: Alert[] = [];

  const ready = await projectReadiness(projectId, viewer.id);
  if (!ready.agent.ok) {
    out.push({
      id: 'integration:fronts', pages: ['iniciativas'], severity: 'block', category: 'Integrações', icon: 'plug', groupKey: 'analysis-fronts',
      title: 'As iniciativas não podem ser analisadas agora',
      body: `${ready.agent.reason} Ligue ao menos uma em Integrações. Até lá, você ainda pode montar a mesa e anexar material.`,
      action: { label: 'Ligar uma frente', key: 'open-integrations' }, resolver: 'manager', triggers: ['run-analysis'], createdAt: p.createdAt.getTime(),
    });
  } else if (!(await hasMcpConnection(viewer.id))) {
    // a análise roda no Claude de cada pessoa: a conexão que falta é a de quem está vendo, IC ou manager
    out.push({
      id: 'integration:claude', pages: ['iniciativas'], severity: 'warn', category: 'Integrações', icon: 'plug', groupKey: 'claude-connection',
      title: 'Conecte o seu Claude para analisar iniciativas',
      body: 'A análise roda no seu Claude, sem chave da Anthropic. Até conectar, você ainda pode montar a mesa e anexar material.',
      action: { label: 'Conectar o meu Claude', key: 'open-integrations' }, resolver: 'self', triggers: ['run-analysis'], createdAt: p.createdAt.getTime(),
    });
  }
  if (!ready.figma.ok) {
    out.push({
      id: 'integration:figma', pages: ['iniciativas'], severity: 'warn', category: 'Integrações', icon: 'plug', groupKey: 'integration',
      title: 'Não dá para importar telas por link do Figma',
      body: 'Suba as telas em PNG ou PDF na mesa. Um link do Figma sozinho não é lido pelo agente.',
      action: { label: 'Conectar Figma', key: 'open-integrations' }, resolver: 'manager', triggers: ['paste-figma-link'], createdAt: p.createdAt.getTime(),
    });
  }

  for (const i of p.invites) {
    if (now - i.createdAt.getTime() < INVITE_STALE_DAYS * DAY) continue;
    out.push({
      id: `invite:${i.id}`, pages: ['time'], severity: 'warn', category: 'Time', icon: 'people', groupKey: 'invite-pending',
      title: `${i.name} ainda não entrou no projeto`,
      body: 'O convite está pendente há mais de 3 dias. Copie o link em Administração › Usuários e envie de novo.',
      action: { label: 'Abrir a administração', key: 'open-admin' }, resolver: 'manager', createdAt: i.createdAt.getTime(),
    });
  }

  if (p._count.skills === 0) {
    out.push({
      id: 'usage:no-skills', pages: ['skills'], severity: 'info', category: 'Uso', icon: 'info',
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
