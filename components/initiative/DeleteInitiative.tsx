'use client';
import { useEffect, useRef, useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { draftsSettled } from '@/components/wizard/draftWrites';
import { plural } from '@/lib/format';
import { request } from '@/components/net/request';
import { useWaitLabel, WaitStatus } from '@/components/net/Waiting';
import { Spinner } from '@/components/ds/ScreenLoader';

/** O que é apagado junto com a iniciativa. */
export type Holds = { cards: number; files: number; paths: number; comments: number; /** a pessoa respondeu a alguma dúvida do agente */ answers: boolean; analysis: boolean };

/** "3 cartas de contexto, 2 arquivos e a análise": só o que existe. Vazio quando não há nada. */
export function holdsText({ cards, files, paths, comments, answers, analysis }: Holds) {
  const n = (x: number, one: string, many: string) => (x > 0 ? [`${x} ${plural(x, one, many)}`] : []);
  const parts = [...n(cards, 'carta de contexto', 'cartas de contexto'), ...n(files, 'arquivo', 'arquivos'), ...n(paths, 'caminho', 'caminhos'), ...n(comments, 'comentário', 'comentários'), ...(answers ? ['as respostas ao agente'] : []), ...(analysis ? ['a análise'] : [])];
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}` : parts[0] ?? '';
}

type Props = {
  projectId: string; initiativeId: string; product: string; holds: Holds; /** mesa aberta e em andamento: dá para finalizar em vez de excluir */ canFinish: boolean;
  /** Para de guardar os rascunhos da tela, para nenhum voltar depois de a iniciativa sumir. `false`: não deu tempo. */ hold: () => Promise<boolean>; /** não excluiu: eles voltam a ser guardados */ release: () => void;
};

function DeleteSheet({ projectId, initiativeId, product, holds, canFinish, hold, release, onClose }: Props & { onClose: () => void }) {
  const { go } = useCoopsRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancel = useRef<HTMLButtonElement>(null), working = useRef(false);
  useEffect(() => { cancel.current?.focus(); }, []); // depois da folha, que ao abrir põe o foco nela mesma
  const close = () => { if (!working.current) onClose(); }; // já a caminho: fechar daria a entender que foi cancelado
  const remove = async () => {
    if (working.current) return;
    working.current = true; setBusy(true); setError(null);
    let gone = false;
    try {
      if ((await Promise.all([hold(), draftsSettled()])).includes(false)) throw new Error('rascunho'); // ao mesmo tempo, para valer um limite só
      const r = await request(`/api/initiatives/${initiativeId}`, { method: 'DELETE' });
      // a folha fica até a lista chegar; o endereço da iniciativa sai do histórico
      if (r.ok) { go(`/p/${projectId}/iniciativas?excluida=1`, { replace: true }); return; }
      gone = r.status === 404;
      setError((await r.json().catch(() => ({}))).error ?? 'Não deu para excluir. Tente de novo.');
    } catch { setError('Sem conexão. Tente de novo.'); }
    if (!gone) release();
    working.current = false; setBusy(false);
  };
  const what = holdsText(holds), wait = useWaitLabel(busy, 'Excluindo…');
  return (
    <BottomSheet tag="INICIATIVA · EXCLUIR" title="Excluir esta iniciativa?" sub={null} onClose={close}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', fontSize: 'var(--fs-16)', lineHeight: 1.45, overflowWrap: 'anywhere' }}>
        <p style={{ margin: 0 }}>“{product}” {what ? `sai da lista de todo o time, com ${what}.` : 'ainda está vazia e sai da lista de todo o time.'} Não dá para desfazer.</p>
        <p style={{ margin: 0 }}>Entregas concluídas continuam no perfil de cada pessoa.</p>
        {canFinish && <p style={{ margin: 0, color: 'var(--ink-300)' }}>Se ela só parou, finalize como Cancelada: o que o time aprendeu fica guardado.</p>}
      </div>
      {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
      {busy && <WaitStatus>{wait}</WaitStatus>}
      <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        <Button ref={cancel} variant="ghost" size="md" aria-disabled={busy} onClick={close}>Cancelar</Button>
        <Button variant="primary" size="md" aria-disabled={busy} onClick={remove} style={{ cursor: busy ? 'wait' : 'pointer' }}>{busy && <Spinner />}{busy ? wait : 'Excluir iniciativa'}</Button>
      </div>
    </BottomSheet>
  );
}

/** Botão "Excluir iniciativa" e a confirmação, na mesa e no "Confere se entendi?". Só para quem pode excluir. */
export function DeleteInitiative({ onOpen, ...props }: Props & { /** a página busca a contagem atual */ onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  return (<>
    <Button variant="ghost" size="md" aria-haspopup="dialog" onClick={() => { setOpen(true); onOpen(); }}>Excluir iniciativa</Button>
    {open && <DeleteSheet {...props} onClose={() => setOpen(false)} />}
  </>);
}
