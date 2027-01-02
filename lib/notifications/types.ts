export const NOTIFICATION_TYPES = ['EVENTO', 'COMENTARIO', 'NOTA_SKILL', 'JORNADA', 'INICIATIVA', 'ENTREGA', 'PEDIDO', 'SAUDE', 'ACESSO', 'CONTA', 'SUGESTAO', 'POSICAO'] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** Guardado em `Notification.meta`. Serve para montar a carta no servidor; não sai na API. */
export type NotificationMeta = {
  /** Promoção ou mérito: a carta não diz o tipo nem o título. */
  reserved?: boolean;
  /** EVENTO e COMENTARIO: tipo do registro. Nunca gravado quando é reservado. */
  eventType?: string;
  /** JORNADA: OBJETIVO ou FOCO. ENTREGA: do encerramento de uma iniciativa, INICIATIVA quando a entrega é nova e CONCLUIDA quando já estava em andamento. INICIATIVA: PARTICIPANTE, COMENTARIO, EXCLUIDA (sem `targetId`) ou, no cancelamento, ENTREGA_SAIU e ENTREGA_PAUSADA, conforme o que houve com a entrega da pessoa; sem nada, abriu uma. CONTA: PEDIDO, DESISTENCIA ou RECUSA. SUGESTAO: ACEITA quando a pessoa pôs na fila; sem nada, a sugestão chegou. */
  kind?: string;
  /** Comentário em iniciativa: a conversa do mais recente (lib/initiativeThreads.ts). */
  thread?: string;
  /** PEDIDO: ação que resolve o aviso (`Alert.action.key`). */
  action?: string;
  /** Itens distintos do grupo (ex.: skills, sugestões), para que repetir o mesmo não some de novo. */
  items?: string[];
};

/** O que `GET /api/notifications` devolve em cada item. */
export type NotificationItem = {
  id: string; type: NotificationType; title: string; detail: string | null;
  project: { id: string; name: string }; href: string; at: string; read: boolean;
};
export type NotificationList = { unread: number; items: NotificationItem[] };
