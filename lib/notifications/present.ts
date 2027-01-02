import type { NotificationMeta, NotificationType } from './types';

export type PresentInput = {
  /** O da novidade. Com ele, a carta de um registro abre o próprio registro (arrival.ts); o endereço nunca leva o id do registro. */
  id?: string;
  type: string; projectId: string; actorName: string; personId: string | null; targetId: string | null;
  title: string | null; meta: unknown; count: number;
};

const EVENT: Record<string, string> = { CHECKIN: 'um check-in', FEEDBACK: 'um feedback', MUDANCA_TIME: 'uma mudança de time' };
/** Onde cada aviso se resolve (as mesmas ações de lib/alerts/generate.ts). */
const RESOLVE: Record<string, (projectId: string) => string> = {
  'open-integrations': () => '/admin/integracoes',
  'open-team': (id) => `/p/${id}/time`,
  'open-admin': (id) => `/admin/${id}`,
};

const MAX = 90;
const cut = (t: string) => (t.length > MAX ? `${t.slice(0, MAX - 1).trimEnd()}…` : t);

/** Monta a carta. Função pura: não consulta nada. Textos: docs/iniciativas/novidades/especificacao.md, "Textos das cartas". */
export function present(n: PresentInput): { title: string; detail: string | null; href: string } {
  const meta = (n.meta ?? {}) as NotificationMeta;
  const who = n.actorName, many = n.count > 1;
  const detail = meta.reserved || !n.title ? null : cut(n.title);
  const latest = (article: string) => `${article} mais recente é de ${who}${detail ? ` · ${detail}` : ''}`;
  const event = meta.reserved ? undefined : EVENT[meta.eventType ?? ''];
  const project = `/p/${n.projectId}`;
  // a conta de quem era o deck foi excluída: a carta abre o time
  const deck = (d: string) => (n.personId ? `${project}/pessoas/${n.personId}/${d}` : `${project}/time`);

  const record = deck('eventos') + (n.personId && n.id ? `?novidade=${n.id}` : '');

  switch (n.type as NotificationType) {
    case 'EVENTO':
      return { title: `${who} registrou ${event ?? 'algo em Eventos'}`, detail: detail ?? 'Abra Eventos para ver o que é.', href: record };
    case 'COMENTARIO':
      return many
        ? { title: `${n.count} comentários novos em ${event ?? 'Eventos'}`, detail: latest('O'), href: record }
        : { title: `${who} comentou ${event ? `em ${event}` : 'algo em Eventos'}`, detail: detail ?? 'Abra Eventos para ler.', href: record };
    case 'NOTA_SKILL':
      return { title: many ? 'Suas skills têm notas novas' : `${who} deu nota em uma skill sua`, detail: many ? latest('A') : detail, href: deck('skills') };
    case 'JORNADA':
      return { title: many ? `${n.count} cartas novas na sua jornada` : `${who} criou ${meta.kind === 'FOCO' ? 'um foco' : 'um objetivo'} na sua jornada`, detail: many ? latest('A') : detail, href: deck('jornada') };
    case 'INICIATIVA':
      if (meta.kind === 'EXCLUIDA') return { title: `${who} excluiu uma iniciativa`, detail, href: `${project}/iniciativas` };
      if (meta.kind === 'PARTICIPANTE') return { title: `${who} chamou você para uma iniciativa`, detail, href: `${project}/iniciativas/${n.targetId}` };
      if (meta.kind === 'COMENTARIO') return {
        title: many ? `${n.count} comentários novos em uma iniciativa` : `${who} comentou em uma iniciativa`, detail: many ? latest('O') : detail,
        href: `${project}/iniciativas/${n.targetId}/mesa${meta.thread ? `?conversa=${meta.thread}` : ''}`,
      };
      // o que houve com a entrega vem antes: no corte, só o nome da iniciativa perde o fim
      if (meta.kind === 'ENTREGA_SAIU' || meta.kind === 'ENTREGA_PAUSADA') {
        const saiu = meta.kind === 'ENTREGA_SAIU', fato = saiu ? 'A entrega saiu do seu perfil' : 'A sua entrega ficou pausada';
        return { title: `${who} cancelou uma iniciativa`, detail: cut(n.title ? `${fato} · ${n.title}` : fato), href: saiu ? `${project}/iniciativas/${n.targetId}/mesa` : deck('entregas') };
      }
      return { title: `${who} abriu uma iniciativa`, detail, href: `${project}/iniciativas/${n.targetId}` };
    case 'ENTREGA':
      return { title: meta.kind === 'INICIATIVA' ? `${who} colocou uma entrega no seu perfil` : meta.kind === 'CONCLUIDA' ? `${who} concluiu uma entrega do seu perfil` : `${who} registrou uma entrega`, detail, href: deck('entregas') };
    case 'PEDIDO':
      return { title: many ? `${n.count} pedidos de ajuda com o mesmo aviso` : `${who} pediu a sua ajuda com um aviso`, detail: many ? latest('O') : detail, href: RESOLVE[meta.action ?? '']?.(n.projectId) ?? project + '/time' };
    case 'SAUDE':
      return n.title
        ? { title: `${n.title} passou a ver as suas respostas de saúde`, detail: `Inclui as que você já deu. Mudança feita por ${who}.`, href: deck('saude') }
        : { title: 'As suas respostas de saúde ficaram só com você', detail: `Mudança feita por ${who}.`, href: deck('saude') };
    case 'ACESSO':
      return { title: `${who} criou uma senha provisória para você`, detail: 'Suas sessões e as conexões do Claude foram encerradas. Se você não pediu, fale com a sua liderança.', href: '/admin' };
    case 'CONTA':
      if (meta.kind === 'RECUSA') return { title: `${who} recusou o pedido de exclusão da sua conta`, detail: 'Leia o motivo em Meus dados.', href: '/admin?dados=1' };
      if (meta.kind === 'DESISTENCIA') return { title: `${who} desistiu de excluir a conta`, detail: 'Você não precisa fazer nada.', href: `${project}/time` };
      return { title: `${who} pediu a exclusão da conta`, detail: 'Abra o pedido para aprovar ou recusar.', href: `/admin/exclusao/${n.targetId}` };
    case 'SUGESTAO':
      if (meta.kind === 'ACEITA') return { title: many ? `${who} pôs na fila ${n.count} sugestões suas` : `${who} pôs na fila a sua sugestão`, detail: many && detail ? `A mais recente: ${detail}` : detail, href: deck('brain-gym') };
      return { title: many ? `${n.count} sugestões novas no seu Brain gym` : `${who} sugeriu um conteúdo para você`, detail: many ? latest('A') : detail, href: deck('brain-gym') };
    case 'POSICAO':
      return { title: `${who} atualizou a sua posição e o seu nível`, detail: 'Abra o seu perfil para ver.', href: n.personId ? `${project}/pessoas/${n.personId}` : `${project}/time` };
    default:
      return { title: `${who} fez algo no projeto`, detail: null, href: '/hub' };
  }
}
