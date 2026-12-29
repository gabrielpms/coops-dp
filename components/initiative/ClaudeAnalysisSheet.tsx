'use client';
import { Button, ButtonLink } from '@/components/ds/Button';
import { useEffect, useRef, useState } from 'react';
import type { LeftReason } from './MaterialClaude';
import { CLAUDE_MAX_FILES } from '@/lib/material';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { label } from '../ds/tokens';

type Run = { id: string; source: string; status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED'; createdAt: string; error: string | null; steps: { id: string; label: string; status: 'PENDING' | 'DONE' | 'FAILED' }[]; progress: { done: number; total: number } };
const box = { background: 'var(--ink-800)', border: '1px solid var(--ink-600)', borderRadius: 'var(--r-14)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' } as const;
const POLL_MS = 3000;

/** A análise roda no Claude da pessoa (MCP): aqui ela copia o pedido e acompanha os passos que o Claude vai enviando. */
export function ClaudeAnalysisSheet({ api, initiativeId, product, analyzed, files, unread, blocked, onClose, onConnect, onDone }: { api: string; initiativeId: string; product: string; /** já existe um parecer: o pedido precisa mandar recomeçar */ analyzed: boolean; /** quantos arquivos há na mesa */ files: number; /** os que o Claude não abre, pelo nome */ unread: { name: string; reason: LeftReason }[]; /** todas as frentes desligadas: não há o que analisar */ blocked: { isOwner: boolean; ownerName: string } | null; onClose: () => void; onConnect: () => void; onDone: () => void }) {
  const opened = useRef(Date.now());
  const [tokens, setTokens] = useState<number | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [copied, setCopied] = useState(false);
  const [lost, setLost] = useState(false);
  const prompt = `Analise a iniciativa "${product}" (id ${initiativeId}) da plataforma Coops, usando o MCP "coops": comece chamando obter_briefing${analyzed && !run ? ' com recomecar=true' : ''}.`;

  useEffect(() => { fetch('/api/me/integrations/mcp').then((r) => r.json()).then((d) => setTokens(Array.isArray(d.tokens) ? d.tokens.length : 0)).catch(() => setTokens(null)); }, []);
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const r = await fetch(`${api}/analysis`, { cache: 'no-store' });
        const d = await r.json().catch(() => ({}));
        if (stop) return;
        setLost(!r.ok);
        const cur: Run | null = d.run ?? null;
        // vale uma análise do MCP em andamento, ou uma que começou depois de abrir este painel (as antigas não contam)
        setRun(cur && cur.source === 'MCP' && (['QUEUED', 'RUNNING'].includes(cur.status) || new Date(cur.createdAt).getTime() >= opened.current - 2000) ? cur : null);
      } catch { if (!stop) setLost(true); }
    };
    void tick();
    const t = setInterval(tick, POLL_MS);
    return () => { stop = true; clearInterval(t); };
  }, [api]);

  const copy = async () => { try { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* o texto é selecionável */ } };
  const done = run?.status === 'DONE';
  const pct = run ? Math.round((run.progress.done / Math.max(1, run.progress.total)) * 100) : 0;

  return (
    <BottomSheet tag="ANÁLISE · SEU CLAUDE" title="Analisar com o seu Claude" sub="As skills da plataforma rodam no seu Claude. O parecer aparece aqui, na mesa." onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
        {blocked && !run && (
          <div style={{ ...box, borderColor: 'var(--deck-jornada)' }} role="status">
            <b style={{ fontSize: 'var(--fs-16)' }}>A análise está bloqueada: todas as frentes estão desligadas.</b>
            <span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>{blocked.isOwner ? 'Ligue ao menos uma frente (heurística, métricas ou estratégia) em Integrações e volte aqui.' : `Peça a ${blocked.ownerName}, que cuida do projeto, para ligar ao menos uma frente em Integrações.`} Até lá, dá para montar a mesa e anexar material.</span>
            {blocked.isOwner && <ButtonLink variant="accent" href="/admin/integracoes" style={{ alignSelf: 'flex-start' }}>Abrir Integrações</ButtonLink>}
          </div>
        )}
        {(!blocked || run) && (<>
        {tokens === 0 && (
          <div style={{ ...box, borderColor: 'var(--deck-jornada)' }} role="status">
            <b style={{ fontSize: 'var(--fs-16)' }}>O seu Claude ainda não está conectado à plataforma.</b>
            <span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>Gere um token pessoal e conecte uma vez; depois é só pedir a análise.</span>
            <Button variant="accent" onClick={onConnect} style={{ alignSelf: 'flex-start' }}>Conectar o meu Claude</Button>
          </div>
        )}
        {unread.length > 0 && (
          <div style={{ ...box, borderColor: 'var(--deck-skills)' }}>
            <b style={{ fontSize: 'var(--fs-16)' }}>{files === 1 ? 'O arquivo da mesa fica' : `${unread.length} de ${files} arquivos ${unread.length === 1 ? 'fica' : 'ficam'}`} de fora da análise</b>
            <span style={{ fontSize: 'var(--fs-14)', overflowWrap: 'anywhere' }}>{unread.map((f) => f.name).join(', ')}</span>
            {unread.some((f) => f.reason !== 'LIMITE') && <span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>O Claude lê texto, e imagem e PDF de até 3 MB. Para incluir, exporte em PDF ou divida o PDF em partes menores e suba de novo na mesa.</span>}
            {unread.some((f) => f.reason === 'LIMITE') && <span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>Cada análise leva até {CLAUDE_MAX_FILES} arquivos, e as telas entram antes dos textos. Para trocar os que vão, tire da mesa os que não precisam ir.</span>}
          </div>
        )}
        <div style={box}>
          <span style={{ ...label(11, '0.08em'), color: 'var(--lilac-300)' }}>1 · NO SEU CLAUDE, PEÇA</span>
          <div style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 'var(--fs-13)', background: 'var(--ink-900)', border: '1px solid var(--ink-600)', borderRadius: 'var(--r-10)', padding: '10px 12px', userSelect: 'all', wordBreak: 'break-word' }}>{prompt}</div>
          <div style={{ display: 'flex', gap: 'var(--sp-8)', flexWrap: 'wrap' }}>
            <Button variant="dark" onClick={copy}>{copied ? 'Copiado' : 'Copiar o pedido'}</Button>
            {tokens !== 0 && <Button variant="ghost" onClick={onConnect}>Gerenciar conexão</Button>}
          </div>
        </div>
        <div style={box} aria-live="polite">
          <span style={{ ...label(11, '0.08em'), color: 'var(--lilac-300)' }}>2 · ACOMPANHE {run ? `· ${run.progress.done} DE ${run.progress.total} PASSOS` : ''}</span>
          {!run ? <span style={{ fontSize: 'var(--fs-15)', color: 'var(--ink-300)' }}>{lost ? 'Sem conexão com a plataforma. Tentando de novo…' : 'Esperando o seu Claude começar. Esta tela se atualiza sozinha.'}</span> : (<>
            <div role="progressbar" aria-label="Progresso da análise" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ height: 8, borderRadius: 'var(--r-pill)', background: 'var(--ink-700)', border: '1px solid var(--ink-600)', overflow: 'hidden' }}><div style={{ height: '100%', width: `${pct}%`, background: 'var(--deck-agente)', borderRadius: 'var(--r-pill)', transition: 'width 400ms ease' }} /></div>
            {run.steps.map((s, i) => {
              const cur = s.status !== 'DONE' && run.steps.findIndex((x) => x.status !== 'DONE') === i;
              return (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-12)', fontSize: 'var(--fs-15)', fontWeight: cur ? 700 : 400, color: s.status === 'DONE' || cur ? 'var(--paper)' : 'var(--ink-300)' }}>
                  <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: '50%', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--fs-12)', color: 'var(--ink-900)', background: s.status === 'DONE' ? 'var(--deck-agente)' : 'transparent', border: `2px solid ${s.status === 'DONE' ? 'var(--deck-agente)' : cur ? 'var(--lilac-300)' : 'var(--ink-400)'}` }}>{s.status === 'DONE' ? '✓' : ''}</span>
                  {s.label}{cur && <span style={{ ...label(11, '0.04em'), color: 'var(--ink-300)' }}>· o seu Claude está trabalhando</span>}
                </div>
              );
            })}
            {run.status === 'FAILED' && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{run.error ?? 'A análise falhou. Peça de novo ao seu Claude.'}</span>}
          </>)}
          {!done && <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>Pode fechar e voltar depois: a análise continua de onde parou. Para recomeçar do zero, peça ao Claude com “recomeçar”.</span>}
        </div>
        </>)}
        <div style={{ display: 'flex', gap: 'var(--sp-8)', flexWrap: 'wrap' }}>
          {done && <Button variant="accent" color="var(--deck-agente)" onClick={onDone}>Ver o parecer</Button>}
          <Button variant="ghost" onClick={onClose}>{done || (blocked && !run) ? 'Fechar' : 'Fechar e continuar depois'}</Button>
        </div>
      </div>
    </BottomSheet>
  );
}
