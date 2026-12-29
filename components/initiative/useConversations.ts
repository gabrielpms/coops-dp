'use client';
import { useEffect, useState } from 'react';
import type { Contagens } from '@/lib/initiativeThreads';
import { useKeptDrafts } from './useKeptDrafts';

/**
 * O que as conversas de uma tela têm em comum: quantos comentários cada uma tem e o que a pessoa escreveu e não enviou.
 * A contagem muda aqui assim que a conversa abre, recebe ou perde um comentário; quando a página traz outra, vale a da página.
 */
export function useConversations(initiativeId: string, counts: Contagens) {
  const { drafts, put, flush } = useKeptDrafts<string>('initiative:comments', initiativeId);
  const [seen, setSeen] = useState<Contagens>({});
  const server = JSON.stringify(counts);
  useEffect(() => { setSeen({}); }, [server]);
  return {
    count: (thread: string) => seen[thread] ?? counts[thread] ?? 0,
    setCount: (thread: string, n: number) => setSeen((s) => ({ ...s, [thread]: n })),
    draft: (thread: string) => drafts[thread] ?? '',
    write: (thread: string, text: string) => put(thread, text || null),
    flush,
  };
}
export type Conversations = ReturnType<typeof useConversations>;
