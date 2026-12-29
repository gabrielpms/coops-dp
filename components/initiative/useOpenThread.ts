'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CONTEXT_META } from '@/lib/validation';
import { conversaDoCaminho, lerConversa } from '@/lib/initiativeThreads';

/** A conversa aberta na folha. `arriving` vem do endereço (`?conversa=`), que sai dele ao fechar: recarregar não reabre, e a mesma Novidade volta a abrir. */
export function useOpenThread(arriving: string | null) {
  const router = useRouter(); // sem a cortina: a página é a mesma
  const path = usePathname();
  const [talk, setTalk] = useState(arriving);
  useEffect(() => { if (arriving) setTalk(arriving); }, [arriving]); // a pessoa já estava na tela quando tocou na Novidade
  return { talk, openTalk: setTalk, closeTalk: () => { setTalk(null); if (window.location.search) router.replace(path, { scroll: false }); } };
}

/** O nome da carta de que a conversa trata. */
export function threadTitle(thread: string, paths: { id: string; title: string }[] = []) {
  const t = lerConversa(thread);
  return (t?.tipo === 'CONTEXTO' ? CONTEXT_META[t.kind].title : t?.tipo === 'CAMINHO' ? paths.find((p) => conversaDoCaminho(p.id) === thread)?.title : null) ?? 'Conversa da iniciativa';
}
