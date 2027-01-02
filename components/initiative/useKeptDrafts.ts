'use client';
import { useEffect, useRef, useState } from 'react';
import { inTime, trackDraft } from '@/components/wizard/draftWrites';

const WAIT_MS = 600, RETRY_MS = 5000;

/**
 * O que a pessoa escreveu e ainda não salvou nesta iniciativa, por carta ou dúvida. Fica na conta dela (a mesma tabela dos decks
 * de perguntas), então sobrevive a fechar a folha, a um erro e a recarregar, e ninguém mais vê.
 */
export function useKeptDrafts<T>(scope: string, initiativeId: string) {
  const [drafts, setDrafts] = useState<Record<string, T>>({});
  const [ready, setReady] = useState(false);
  const now = useRef(drafts), touched = useRef(new Set<string>()), loaded = useRef(false), dirty = useRef(false), held = useRef(false), gone = useRef(false); // gone: a iniciativa foi excluída
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const stop = useRef(new AbortController()); // aborta a busca e a gravação que pararam
  const cancel = () => { stop.current.abort(); stop.current = new AbortController(); };
  const query = `/api/drafts?scope=${scope}&entityId=${initiativeId}`;

  const load = async () => {
    if (loaded.current) return;
    const r = await fetch(query, { cache: 'no-store', signal: stop.current.signal });
    if (!r.ok) throw new Error('rascunho');
    const saved = ((await r.json()).draft?.payload ?? {}) as Record<string, T>;
    if (loaded.current) return;
    loaded.current = true;
    // o que já foi mexido nesta tela vale mais do que o guardado
    now.current = { ...Object.fromEntries(Object.entries(saved).filter(([k]) => !touched.current.has(k))), ...now.current };
    setDrafts(now.current); setReady(true);
  };
  const send = (leaving = false) => {
    if (held.current || gone.current || !dirty.current || (leaving && !loaded.current)) return Promise.resolve();
    dirty.current = false;
    const empty = !Object.keys(now.current).length;
    return trackDraft(fetch(empty ? query : '/api/drafts', { method: empty ? 'DELETE' : 'PUT', keepalive: leaving, signal: stop.current.signal, headers: { 'content-type': 'application/json' }, body: empty ? undefined : JSON.stringify({ scope, entityId: initiativeId, payload: now.current }) }), cancel)
      .then((r) => { if (r.status === 404) gone.current = true; else if (!r.ok) throw new Error('rascunho'); });
  };
  /** Uma gravação de cada vez: a resposta atrasada nunca deixa valer o texto antigo. Sem conexão, tenta de novo sozinho. */
  const flush = () => {
    clearTimeout(timer.current);
    if (held.current) return;
    line.current = line.current.then(load).then(() => send()).catch(() => { dirty.current = true; clearTimeout(timer.current); timer.current = setTimeout(flush, RETRY_MS); });
  };
  /** Guarda o rascunho de uma carta; `null` apaga, depois de salvar ou quando voltou ao que está na mesa. */
  const put = (key: string, value: T | null) => {
    if (value === null && loaded.current && !(key in now.current)) return;
    touched.current.add(key);
    const { [key]: _, ...rest } = now.current;
    now.current = value === null ? rest : { ...rest, [key]: value };
    setDrafts(now.current);
    dirty.current = true;
    clearTimeout(timer.current);
    if (value === null) flush(); else timer.current = setTimeout(flush, WAIT_MS);
  };

  /** Grava o que falta e espera terminar. `false`: não gravou, e o rascunho continua só nesta tela. */
  const settle = async () => { if (dirty.current) flush(); return (await inTime(line.current, cancel)) && !dirty.current; };
  /** Antes de excluir a iniciativa: grava o que falta, espera e para. Sem isso, um rascunho chegaria depois de ela sumir. `false`: não deu tempo. */
  const hold = async () => { if (dirty.current) flush(); const ok = await inTime(line.current, cancel); held.current = true; clearTimeout(timer.current); return ok; };
  const release = () => { held.current = false; if (dirty.current || !loaded.current) flush(); };

  useEffect(() => {
    line.current = line.current.then(load).catch(() => {}); // sem conexão agora: a primeira gravação busca de novo
    const leave = () => void send(true)?.catch(() => { dirty.current = true; });
    window.addEventListener('pagehide', leave);
    return () => { window.removeEventListener('pagehide', leave); clearTimeout(timer.current); leave(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { drafts, ready, put, flush, settle, hold, release };
}
