'use client';
import { useEffect, useRef, useState } from 'react';

export type Decision = 'KEPT' | 'DISCARDED';
type Saved = { id: string; decision: Decision | null; note: string };
/** Nota que ainda não está no servidor. `error` é null enquanto nada falhou; '' quando falhou sem um motivo a dizer. */
type NoteDraft = { text: string; error: string | null; saving: boolean };
type Reply = { ok: true } | { ok: false; closed: boolean; reason: string };

const WAIT_MS = 20_000; // sem resposta até aqui, a gravação conta como falha e a pessoa é avisada
const without = <T,>(r: Record<string, T>, ids: string[]) => Object.fromEntries(Object.entries(r).filter(([k]) => !ids.includes(k)));

/**
 * Decisões e notas do deck de resposta. As gravações saem uma de cada vez, na ordem em que a pessoa fez,
 * então uma resposta atrasada nunca deixa valer o texto antigo. O que falha fica aqui, marcado, até gravar;
 * as notas também ficam na aba do navegador, para sobreviver a sair da tela (é na mesa que se reabre a iniciativa).
 */
export function useCardSaves({ cards, closed, storageKey, onClosed }: { cards: Saved[]; closed: boolean; storageKey: string; onClosed: (message: string) => void }) {
  const [trying, setTrying] = useState<Record<string, Decision>>({}); // decisões otimistas, ainda sem resposta
  const [decided, setDecided] = useState<Record<string, Decision | null>>({}); // decisões já gravadas nesta tela
  const [failed, setFailed] = useState<Record<string, { decision: Decision; reason: string }>>({});
  const [drafts, setDrafts] = useState<Record<string, NoteDraft>>({});
  const [noted, setNoted] = useState<Record<string, string>>({}); // notas já gravadas nesta tela
  const draftsNow = useRef(drafts), notedNow = useRef(noted), cardsNow = useRef(cards);
  cardsNow.current = cards;
  const turn = useRef<Record<string, number>>({});
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const misses = useRef(0); // quantas decisões não gravaram até agora
  const closedNow = useRef(onClosed);
  closedNow.current = onClosed;

  const inLine = <T,>(job: () => Promise<T>): Promise<T> => { const p = line.current.then(job); line.current = p.catch(() => {}); return p; };
  const send = async (url: string, method: string, body?: object): Promise<Reply> => {
    const res = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(WAIT_MS) }).catch(() => null);
    if (res?.ok) return { ok: true };
    const data = await res?.json().catch(() => null);
    const isClosed = data?.code === 'CLOSED';
    if (isClosed) closedNow.current(data.error);
    return { ok: false, closed: isClosed, reason: isClosed ? '' : data?.error ?? (res ? '' : 'Sem conexão.') };
  };

  const putDraft = (id: string, d: NoteDraft | null) => {
    draftsNow.current = d ? { ...draftsNow.current, [id]: d } : without(draftsNow.current, [id]);
    setDrafts(draftsNow.current);
    try {
      const texts = Object.fromEntries(Object.entries(draftsNow.current).map(([k, v]) => [k, v.text]));
      if (Object.keys(texts).length) sessionStorage.setItem(storageKey, JSON.stringify(texts)); else sessionStorage.removeItem(storageKey);
    } catch { /* sem armazenamento, a nota vale enquanto a tela estiver aberta */ }
  };
  const putNoted = (n: Record<string, string>) => { notedNow.current = n; setNoted(n); };
  const savedNote = (id: string) => notedNow.current[id] ?? cardsNow.current.find((c) => c.id === id)?.note ?? '';

  useEffect(() => {
    try {
      const texts = JSON.parse(sessionStorage.getItem(storageKey) ?? '{}') as Record<string, string>;
      for (const [id, text] of Object.entries(texts)) if (cardsNow.current.some((c) => c.id === id)) putDraft(id, text.trim() === savedNote(id) ? null : { text, error: '', saving: false });
    } catch { /* nada guardado */ }
  }, [storageKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // Encerrada: nada mais muda por aqui, então vale o que veio do servidor. As notas não salvas ficam.
  useEffect(() => { if (closed) { setTrying({}); setDecided({}); setFailed({}); putNoted({}); } }, [closed]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Grava a decisão; `false` quando não gravou e a carta voltou à decisão que tinha. */
  const decide = (id: string, decision: Decision) => {
    const mine = (turn.current[id] ?? 0) + 1;
    turn.current[id] = mine;
    setTrying((t) => ({ ...t, [id]: decision }));
    setFailed((f) => without(f, [id]));
    return inLine(async () => {
      const r = await send(`/api/response-cards/${id}`, 'PATCH', { decision });
      if (r.ok) setDecided((d) => ({ ...d, [id]: decision })); else misses.current++;
      if (turn.current[id] !== mine) return true; // já há outra decisão para esta carta: é ela que vale
      setTrying((t) => without(t, [id]));
      if (!r.ok && !r.closed) setFailed((f) => ({ ...f, [id]: { decision, reason: r.reason } }));
      return r.ok;
    });
  };

  const typeNote = (id: string, text: string) => putDraft(id, { text, error: draftsNow.current[id]?.error ?? null, saving: false });
  const saveNote = (id: string) => {
    const d = draftsNow.current[id];
    if (!d || d.saving) return;
    putDraft(id, { ...d, saving: true });
    void inLine(async () => {
      const now = draftsNow.current[id];
      if (!now) return;
      const text = now.text.trim();
      // depois de uma falha não dá para saber o que chegou ao servidor, então grava mesmo que o texto seja o de antes
      const r: Reply = now.error === null && text === savedNote(id) ? { ok: true } : await send(`/api/response-cards/${id}`, 'PATCH', { note: text });
      if (r.ok) putNoted({ ...notedNow.current, [id]: text });
      const after = draftsNow.current[id];
      if (!after) return;
      const same = after.text.trim() === text;
      if (r.ok) { if (same) putDraft(id, null); return; } // editada enquanto gravava: o aviso é do texto novo, e fica
      putDraft(id, { text: after.text, error: r.reason, saving: same ? false : after.saving });
    });
  };

  /** "Revisar de novo": espera as decisões em andamento e volta todas a pendentes. Devolve o motivo da falha, ou null. */
  const restart = (playId: string, ids: string[]) => inLine(async () => {
    const r = await send(`/api/plays/${playId}`, 'DELETE');
    if (!r.ok) return r;
    setDecided((d) => ({ ...d, ...Object.fromEntries(ids.map((id) => [id, null])) }));
    setTrying((t) => without(t, ids)); setFailed((f) => without(f, ids));
    return r;
  });

  /** `mine`: a decisão que aparece foi tomada nesta tela. */
  const view = <C extends Saved>(c: C) => ({ ...c, mine: !!(trying[c.id] ?? decided[c.id]), decision: trying[c.id] ?? (c.id in decided ? decided[c.id] : c.decision), note: drafts[c.id]?.text ?? noted[c.id] ?? c.note });
  /** Espera o que ainda está gravando. `false` quando uma das decisões esperadas não gravou. */
  const settled = async () => {
    const before = misses.current;
    for (let last: Promise<unknown> | null = null; last !== line.current;) { last = line.current; await last; }
    return misses.current === before;
  };

  return { view, decide, failed, drafts, noted, typeNote, saveNote, restart, settled };
}
