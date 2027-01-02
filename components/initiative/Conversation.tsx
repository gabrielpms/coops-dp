'use client';
import { useEffect, useRef, useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { TextArea } from '@/components/ds/Field';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { ago, dayLong, plural } from '@/lib/format';
import type { Comentario } from '@/lib/initiativeThreads';
import type { Conversations } from './useConversations';
import { request } from '@/components/net/request';

const MAX = 1000;
const LOAD_FAIL = 'Não deu para abrir a conversa.';
type Reply = { ok: boolean; status: number; data: { comments?: Comentario[]; comment?: Comentario; error?: string; code?: string } };

async function call(url: string, method: string, body?: object): Promise<Reply> {
  try {
    const r = await request(url, { method, cache: 'no-store', headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
    return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
  } catch { return { ok: false, status: 0, data: { error: 'Sem conexão. Tente de novo.' } }; }
}

/**
 * A conversa de uma carta: os comentários, do mais antigo ao mais novo, e o campo para escrever. Usada na folha (`desk`, fundo escuro)
 * e na aba do deck de ferramentas (`card`, carta clara). Quem monta passa `key={thread}`: cada conversa é uma montagem.
 */
export function Conversation({ initiativeId, thread, closed, talks, onClosed, onReady, tone = 'desk' }: {
  initiativeId: string; thread: string; closed: boolean; talks: Conversations; /** a API disse que a iniciativa já foi encerrada */ onClosed: () => void; /** a conversa apareceu, ou não deu para abri-la */ onReady?: (root: HTMLElement) => void; tone?: 'desk' | 'card';
}) {
  const api = `/api/initiatives/${initiativeId}/comments`;
  const [list, setList] = useState<Comentario[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [working, setBusy] = useState(false);
  const busy = working || talks.sending(thread);
  const [error, setError] = useState<string | null>(null); // do campo
  const [ended, setEnded] = useState<string | null>(null); // encerrada com a conversa aberta: diz por que não gravou, e o texto continua à vista
  const [asking, setAsking] = useState<string | null>(null); // comentário esperando a confirmação de "Apagar"
  const [askError, setAskError] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null), field = useRef<HTMLTextAreaElement>(null), log = useRef<HTMLDivElement>(null);
  const alive = useRef(true), sending = useRef(false), changes = useRef(0);
  const text = talks.draft(thread);
  const desk = tone === 'desk';
  const alertColor = desk ? 'var(--deck-jornada)' : undefined;

  const show = (l: Comentario[]) => { setList(l); talks.setCount(thread, l.length); };
  const load = async (quiet = false) => {
    if (!quiet) { setLoadFailed(false); setList(null); }
    const at = ++changes.current;
    const r = await call(`${api}?thread=${encodeURIComponent(thread)}`, 'GET');
    if (!alive.current || at !== changes.current) return; // outra busca começou, ou algo foi enviado ou apagado enquanto a lista vinha: ela já nasceu velha
    if (r.ok && r.data.comments) show(r.data.comments); else if (!quiet) setLoadFailed(true);
  };
  useEffect(() => { alive.current = true; void load(); return () => { alive.current = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Na folha, uma conversa longa abre no fim: é onde estão o comentário mais novo e o campo.
  const loaded = list !== null;
  useEffect(() => { const sheet = desk && loaded && root.current?.closest('[role=dialog]'); if (sheet) sheet.scrollTop = sheet.scrollHeight; }, [loaded, desk]);
  useEffect(() => { if ((loaded || loadFailed) && root.current) onReady?.(root.current); }, [loaded, loadFailed]); // eslint-disable-line react-hooks/exhaustive-deps
  const late = talks.late(thread);
  const lateAtOpen = useRef(late);
  useEffect(() => { if (late !== lateAtOpen.current) void load(true); }, [late]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!closed) setEnded(null); }, [closed]);
  /** A folha fechou no meio de uma gravação: a contagem do botão vem do servidor. */
  const settle = async () => {
    const r = await call(`${api}?thread=${encodeURIComponent(thread)}`, 'GET');
    if (r.data.comments) talks.setCount(thread, r.data.comments.length);
    talks.settle(thread);
  };

  const refused = (r: Reply) => { if (r.data.code !== 'CLOSED') return false; setEnded(r.data.error ?? null); onClosed(); return true; };
  const send = async () => {
    if (sending.current || talks.sending(thread)) return;
    if (!text.trim()) { setError('Escreva um comentário para enviar.'); field.current?.focus(); return; }
    sending.current = true; setBusy(true); setError(null); setEnded(null); talks.setSending(thread, true);
    const r = await call(api, 'POST', { thread, text: text.trim() });
    sending.current = false; talks.setSending(thread, false);
    if (r.ok && r.data.comment) { changes.current++; talks.write(thread, ''); } // mesmo com a folha já fechada, o que foi enviado sai do rascunho
    if (!alive.current) { void settle(); return; }
    setBusy(false);
    if (!r.ok || !r.data.comment) { if (!refused(r)) setError(r.data.error ?? 'Não deu para enviar. Tente de novo.'); return; }
    if (list) show([...list, r.data.comment]);
    field.current?.focus();
    void load(!!list); // e o que as outras pessoas escreveram enquanto isso
  };
  const remove = async (id: string) => {
    if (sending.current) return;
    sending.current = true; setBusy(true); setAskError(null);
    const r = await call(`${api}/${id}`, 'DELETE');
    sending.current = false;
    if (!alive.current) { void settle(); return; }
    setBusy(false);
    if (!r.ok && r.status !== 404) { if (refused(r)) setAsking(null); else setAskError(r.data.error ?? 'Não deu para apagar. Tente de novo.'); return; } // 404: já tinha sido apagado
    changes.current++; setAsking(null);
    show((list ?? []).filter((c) => c.id !== id));
    log.current?.focus({ preventScroll: true });
    void load(true);
  };
  const giveUp = (id: string) => { setAsking(null); setAskError(null); requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-erase="${id}"]`)?.focus()); };

  return (
    <div ref={root} className="co-talk" data-tone={tone}>
      {loadFailed ? <InlineNotice action={{ label: 'Tentar de novo', onClick: () => { root.current?.closest<HTMLElement>('[role=dialog]')?.focus({ preventScroll: true }); void load(); } }}>{LOAD_FAIL}</InlineNotice>
        : !list ? <span role="status" className="co-talk-quiet">Abrindo a conversa…</span>
        : (
          <div ref={log} role="log" aria-label="Comentários" tabIndex={-1} className="co-talk-log">
            {list.length === 0 && <span className="co-talk-quiet">Ninguém comentou ainda.</span>}
            {list.map((c) => (
              <article key={c.id} className="co-msg">
                <header><b>{c.author}</b><time dateTime={c.createdAt} title={dayLong(c.createdAt)}>{ago(c.createdAt)}</time></header>
                <p>{c.text}</p>
                {c.mine && !closed && (asking === c.id ? (
                  <div role="group" aria-label="Apagar este comentário?" className="co-msg-ask">
                    <span>Apagar este comentário?</span>
                    <Button variant={desk ? 'primary' : 'dark'} size="compact" aria-disabled={busy} onClick={() => void remove(c.id)}>{busy ? 'Apagando…' : 'Apagar'}</Button>
                    <Button variant={desk ? 'ghost' : 'outline'} size="compact" autoFocus onClick={() => giveUp(c.id)}>Cancelar</Button>
                    {askError && <span role="alert" style={{ color: alertColor }}>{askError}</span>}
                  </div>
                ) : <button type="button" data-erase={c.id} className="co-msg-erase" aria-label={`Apagar o seu comentário de ${ago(c.createdAt)}`} onClick={() => { setAskError(null); setAsking(c.id); }}>Apagar</button>)}
              </article>
            ))}
          </div>
        )}
      <span className="co-talk-quiet">A conversa fica com o time. Não vai para a análise do Claude.</span>
      {(!closed || (ended && text)) && (
        <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="co-talk-form">
          <TextArea ref={field} tone={tone} compact={!desk} aria-label="Escreva um comentário" placeholder="Escreva um comentário" maxLength={MAX} readOnly={closed || (busy && !asking)} aria-invalid={!!error || undefined} value={text} onChange={(e) => { talks.write(thread, e.target.value); setError(null); }} style={{ minHeight: 90 }} />
          {error && <span role="alert" style={{ color: alertColor }}>{error}</span>}
          {!closed && <Button variant={desk ? 'primary' : 'dark'} size="md" type="submit" aria-disabled={busy} style={{ alignSelf: 'flex-start', cursor: busy ? 'wait' : 'pointer' }}>{busy && !asking ? 'Enviando…' : 'Comentar'}</Button>}
        </form>
      )}
      {ended && <span role="alert" style={{ color: alertColor }}>{ended}</span>}
    </div>
  );
}

/** Folha "MESA · CONVERSA". Ao fechar, o foco vai ao botão da conversa, também quando ela abriu na chegada (`?conversa=`). */
export function ConversationSheet({ title, onClose, ...talk }: { title: string; onClose: () => void } & Omit<Parameters<typeof Conversation>[0], 'tone' | 'onReady'>) {
  // procurado só ao fechar: a carta fora da mesa sai da tela quando perde o último comentário, e aí o foco vai à conversa da iniciativa
  const { thread } = talk;
  const [back] = useState(() => ({ get current() { const all = [...document.querySelectorAll<HTMLElement>('[data-talk]')]; return all.find((e) => e.dataset.talk === thread) ?? all[0] ?? null; } }));
  return (
    <BottomSheet tag="MESA · CONVERSA" title={title} sub={null} returnFocus={back} onClose={() => { talk.talks.flush(); onClose(); }}>
      <Conversation key={talk.thread} {...talk} />
    </BottomSheet>
  );
}

/** "Comentar", "1 comentário" ou "N comentários". Na encerrada, só existe se há o que ler. */
export function CommentButton({ thread, title, talks, closed, onOpen }: { thread: string; /** nome da carta */ title: string; talks: Conversations; closed: boolean; onOpen: (thread: string) => void }) {
  const n = talks.count(thread);
  if (closed && !n) return null;
  const text = n ? `${n} ${plural(n, 'comentário', 'comentários')}` : 'Comentar';
  return <Button variant="outline" size="sm" data-talk={thread} aria-haspopup="dialog" aria-label={`${text} em ${title}`} onClick={() => onOpen(thread)}>{text}</Button>;
}
