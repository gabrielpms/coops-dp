'use client';
import { useEffect, useState } from 'react';
import type { Contagens } from '@/lib/initiativeThreads';
import { useKeptDrafts } from './useKeptDrafts';

/**
 * O que as conversas de uma tela têm em comum: quantos comentários cada uma tem e o que a pessoa escreveu e não enviou.
 * A contagem muda aqui assim que a conversa abre, recebe ou perde um comentário; quando a página traz outra, vale a da página.
 */
export function useConversations(initiativeId: string, counts: Contagens) {
  const { drafts, put, flush, hold, release } = useKeptDrafts<string>('initiative:comments', initiativeId);
  const [seen, setSeen] = useState<Contagens>({});
  const [sending, setSending] = useState<Record<string, boolean>>({});
  const [late, setLate] = useState<Record<string, number>>({});
  const server = JSON.stringify(counts);
  useEffect(() => { setSeen({}); }, [server]);
  return {
    count: (thread: string) => seen[thread] ?? counts[thread] ?? 0,
    setCount: (thread: string, n: number) => setSeen((s) => ({ ...s, [thread]: n })),
    draft: (thread: string) => drafts[thread] ?? '',
    write: (thread: string, text: string) => put(thread, text || null),
    flush, hold, release,
    /** Um envio continua valendo com a folha fechada: ao reabrir antes de ele terminar, o campo espera. */
    sending: (thread: string) => !!sending[thread],
    setSending: (thread: string, on: boolean) => setSending((s) => ({ ...s, [thread]: on })),
    /** Quantas gravações terminaram depois de a folha fechar: quem a reabriu busca a conversa de novo. */
    late: (thread: string) => late[thread] ?? 0,
    settle: (thread: string) => setLate((s) => ({ ...s, [thread]: (s[thread] ?? 0) + 1 })),
  };
}
export type Conversations = ReturnType<typeof useConversations>;
