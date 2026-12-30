import type { AvatarConfig } from '@/components/avatar/Avatar';
import { CONTEXT_KINDS } from './validation';

// Conversas da iniciativa: a chave de cada uma e os tipos das telas. Sem banco, usado pelos dois lados.

/** `id` é o da carta da pessoa no projeto (Person). */
export type Participante = { id: string; name: string; avatar: AvatarConfig | null };
/** Conversa → quantos comentários. Sem comentários, a chave não aparece. */
export type Contagens = Record<string, number>;
/** Um comentário, como a API devolve. */
export type Comentario = { id: string; author: string; mine: boolean; text: string; createdAt: string };

type Kind = (typeof CONTEXT_KINDS)[number];
export type Conversa = { tipo: 'INICIATIVA' } | { tipo: 'CONTEXTO'; kind: Kind } | { tipo: 'CAMINHO'; cardId: string };

export const CONVERSA_GERAL = 'INICIATIVA';
export const conversaDoContexto = (kind: string) => `CONTEXTO:${kind}`;
export const conversaDoCaminho = (cardId: string) => `CAMINHO:${cardId}`;

/** Lê a chave; nulo se não é uma conversa possível. Não confere se o caminho é desta iniciativa: isso é do servidor. */
export function lerConversa(thread: unknown): Conversa | null {
  if (typeof thread !== 'string') return null;
  if (thread === CONVERSA_GERAL) return { tipo: 'INICIATIVA' };
  const [, tipo, id] = /^(CONTEXTO|CAMINHO):([A-Za-z0-9-]{1,80})$/.exec(thread) ?? [];
  if (tipo === 'CAMINHO') return { tipo, cardId: id };
  const kind = CONTEXT_KINDS.find((k) => k === id);
  return tipo === 'CONTEXTO' && kind ? { tipo, kind } : null;
}

/** Onde a conversa abre: na Conferência, se a mesa ainda não abriu; no deck, se é de um caminho que não foi para a mesa; nos outros casos, na mesa. */
export function enderecoDaConversa(home: string, i: { status: string; tableOpenedAt: Date | null; moment: number | null }, thread: string | null, caminho: { cardId: string; toolId?: string; naMesa?: boolean } | null): string {
  const conversa = thread ? `?conversa=${thread}` : '';
  if (!i.tableOpenedAt && i.status !== 'ENCERRADA') return home + conversa;
  if (caminho && !caminho.naMesa && i.tableOpenedAt && i.moment) return `${home}/momento?deck=${caminho.toolId}&carta=${caminho.cardId}&aba=conversa`;
  return `${home}/mesa${conversa}`;
}
