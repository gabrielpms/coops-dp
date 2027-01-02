'use client';
import { useWaitLabel } from '@/components/net/Waiting';
import { useEffect, useRef, useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { TextArea } from '@/components/ds/Field';
import { label } from '@/components/ds/tokens';
import { plural } from '@/lib/format';
import { CATEGORIA_DE, CONTEXT_MAX, type Reanalise } from '@/lib/reanalysis';
import { esperando, etiqueta, reavaliando, rodadaDe, type Alvo, type NomeDoPonto } from './estado';
import { CATEGORIAS } from './textos';
import type { Gravou } from './useReanalise';

// A mesma caixa e a mesma área do pedido de components/initiative/ClaudeAnalysisSheet.tsx.
const box = { background: 'var(--ink-800)', border: '1px solid var(--ink-600)', borderRadius: 'var(--r-14)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' } as const;
const passo = { fontSize: 'var(--fs-14)', lineHeight: 1.5, color: 'var(--ink-300)' } as const;
const Rotulo = ({ children }: { children: string }) => <span style={{ ...label(11, '0.08em'), color: 'var(--lilac-300)' }}>{children}</span>;

/** Um contexto que ficou de um parecer anterior, sem salvar. `id` é a chave do rascunho; `ponto`, a do ponto naquele parecer. */
export type Antigo = { id: string; ponto: string; texto: string };

/** Escrever o contexto de um ponto. O texto mora em quem abre a folha: fechar sem salvar ou falhar ao salvar não perde nada. */
export function ContextoSheet({ alvo, texto, antigos, onTexto, onUsar, onDescartar, onSalvar, onApagar, onNovo, onFeito, onClose }: {
  alvo: Alvo; texto: string; antigos: Antigo[]; onTexto: (t: string) => void; onUsar: (a: Antigo) => void; onDescartar: (a: Antigo) => void; onSalvar: () => Promise<Gravou>; /** só com um contexto salvo e sem resposta */ onApagar: (() => Promise<Gravou>) | null; /** guarda o texto e abre o parecer que substituiu este; `false` se não deu para guardar */ onNovo: () => Promise<boolean>; onFeito: () => void; onClose: () => void;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState<'salvar' | 'apagar' | 'abrir' | null>(null);
  const [velho, setVelho] = useState(false); // alguém analisou de novo: aqui não dá mais para salvar
  const espera = useWaitLabel(!!fazendo, fazendo === 'apagar' ? 'Apagando…' : fazendo === 'abrir' ? 'Abrindo…' : 'Salvando…');
  const campo = useRef<HTMLTextAreaElement>(null), acao = useRef<HTMLButtonElement>(null), ocupado = useRef(false), tentou = useRef(false), vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  const grava = async (qual: 'salvar' | 'apagar', f: () => Promise<Gravou>) => {
    if (ocupado.current) return;
    if (qual === 'salvar' && !texto.trim()) { setErro('Escreva o contexto para salvar.'); campo.current?.focus(); return; }
    ocupado.current = true; setFazendo(qual); setErro(null);
    const r = await f();
    ocupado.current = false;
    if (!vivo.current) return; // fechou no meio: a gravação vale, e a carta já mostra
    setFazendo(null);
    if (r.ok) onFeito(); else if (r.antigo) { setVelho(true); acao.current?.focus(); } else setErro(r.erro);
  };
  const abrir = async () => {
    if (ocupado.current) return;
    ocupado.current = tentou.current = true; setFazendo('abrir'); setErro(null);
    if (await onNovo()) return; // a página nova chega no lugar desta
    ocupado.current = false;
    if (vivo.current) { setFazendo(null); setErro('Sem conexão. O seu texto continua aqui. Tente de novo.'); }
  };
  const escolher = (f: (a: Antigo) => void, a: Antigo) => { f(a); setErro(null); campo.current?.focus(); };
  return (
    <BottomSheet portal tag={`REANÁLISE · ${alvo.nome.toUpperCase()}`} title="Contexto para a reanálise" sub={null} onClose={() => (velho && !tentou.current ? void abrir() : onClose())}>
      <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.5, overflowWrap: 'anywhere' }}>{alvo.titulo}</p>
      <TextArea ref={campo} tone="desk" aria-label="Contexto para a reanálise" aria-invalid={!!erro || undefined} aria-describedby={erro || velho ? 'rean-erro' : 'rean-dica'} readOnly={!!fazendo} maxLength={CONTEXT_MAX} placeholder="Escreva o contexto" value={texto} onChange={(e) => { onTexto(e.target.value); setErro(null); }} style={{ minHeight: 130 }} />
      {erro || velho ? <span id="rean-erro" role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, lineHeight: 1.5, color: 'var(--deck-jornada)' }}>{erro ?? 'Alguém analisou esta iniciativa de novo enquanto você escrevia. O seu texto está guardado: abra o parecer novo e escolha o ponto em que ele vale.'}</span>
        : <span id="rean-dica" style={passo}>Serve um dado de uso, uma regra, uma decisão já tomada ou algo que não aparece nas telas.</span>}
      {!texto && !velho && antigos.map((a) => (
        <div key={a.id} style={box}>
          <Rotulo>DO PARECER ANTERIOR, NÃO SALVO</Rotulo>
          <span style={passo}>Escrito em {CATEGORIAS[CATEGORIA_DE[a.ponto[0]]].nome}. Só você vê.</span>
          <p style={{ margin: 0, fontSize: 'var(--fs-15)', lineHeight: 1.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{a.texto}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
            <Button variant="accent" size="compact" onClick={() => escolher(onUsar, a)}>Usar este texto</Button>
            <Button variant="ghost" size="compact" onClick={() => escolher(onDescartar, a)}>Descartar</Button>
          </div>
        </div>
      ))}
      <div style={box}>
        <Rotulo>O QUE ACONTECE DEPOIS</Rotulo>
        <span style={passo}>O contexto fica salvo neste ponto, e quem participa da iniciativa vê. Depois, você leva o pedido ao seu Claude. Ele pode manter, ajustar ou descartar o ponto, e explica o motivo aqui.</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
        <Button ref={acao} variant="accent" aria-disabled={!!fazendo} onClick={() => void (velho ? abrir() : grava('salvar', onSalvar))}>{fazendo === 'salvar' || fazendo === 'abrir' ? espera : velho ? 'Abrir o parecer novo' : 'Salvar contexto'}</Button>
        {onApagar && !velho && <Button variant="ghost" aria-disabled={!!fazendo} onClick={() => void grava('apagar', onApagar)}>{fazendo === 'apagar' ? espera : 'Apagar contexto'}</Button>}
      </div>
    </BottomSheet>
  );
}

/** Levar o pedido ao Claude da pessoa e acompanhar, no arranjo de ClaudeAnalysisSheet. Quem abre a folha busca o parecer a cada 3 s. */
export function PedidoSheet({ initiative, rean, nome, semRede, onConnect, onVer, onClose }: {
  initiative: { id: string; product: string }; rean: Reanalise; nome: NomeDoPonto; semRede: boolean; onConnect: () => void; /** a resposta chegou e a pessoa quer ver */ onVer: () => void; onClose: () => void;
}) {
  // os pontos do pedido: os que esperavam quando a folha abriu e os que entraram depois
  const vistos = useRef(new Set<string>());
  for (const id of [...esperando(rean), ...reavaliando(rean)]) vistos.current.add(id);
  const pontos = [...vistos.current].filter((id) => rodadaDe(rean, id)).map(nome).filter((x): x is Alvo => !!x), n = pontos.length;
  const estados = pontos.map((p) => rodadaDe(rean, p.id)!.estado);
  const fase = estados.includes('REAVALIANDO') ? 'rodando' : estados.some((e) => e === 'MANTIDO' || e === 'AJUSTADO' || e === 'DESCARTADO') ? 'pronto' : 'pedir';
  const [tokens, setTokens] = useState<number | null>(null);
  useEffect(() => { fetch('/api/me/integrations/mcp').then((r) => r.json()).then((d) => setTokens(Array.isArray(d.tokens) ? d.tokens.length : null)).catch(() => {}); }, []);
  const [copiado, setCopiado] = useState(false);
  const pedido = `Reavalie ${n === 1 ? 'o ponto' : `os ${n} pontos`} com contexto novo da iniciativa "${initiative.product}" (id ${initiative.id}) da plataforma Coops, usando o MCP "coops": comece chamando obter_reanalise.`;
  const copiar = async () => { try { await navigator.clipboard.writeText(pedido); setCopiado(true); setTimeout(() => setCopiado(false), 1800); } catch { /* o texto é selecionável */ } };
  return (
    <BottomSheet portal tag="REANÁLISE · SEU CLAUDE" title={fase === 'pronto' ? 'A reanálise chegou' : 'Pedir a reanálise ao seu Claude'} sub="Só estes pontos são reavaliados. O resto do parecer fica como está, a não ser que o contexto o afete." onClose={onClose}>
      {fase === 'pedir' && tokens === 0 && (
        <div style={{ ...box, borderColor: 'var(--deck-jornada)' }} role="status">
          <b style={{ fontSize: 'var(--fs-16)' }}>O seu Claude ainda não está conectado à plataforma.</b>
          <span style={passo}>Gere um token pessoal e conecte uma vez; depois é só pedir a reanálise.</span>
          <Button variant="accent" onClick={onConnect} style={{ alignSelf: 'flex-start' }}>Conectar o meu Claude</Button>
        </div>
      )}
      <div style={box}>
        <Rotulo>{`${n} ${plural(n, 'PONTO', 'PONTOS')} COM CONTEXTO`}</Rotulo>
        {n > 0 ? <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', fontSize: 'var(--fs-15)', lineHeight: 1.45, overflowWrap: 'anywhere' }}>{pontos.map((p) => <li key={p.id}><b>{p.nome}:</b> {p.titulo}{fase === 'pronto' && <span style={{ color: 'var(--deck-agente)', fontWeight: 600 }}> {etiqueta(rean, p.id)?.toLowerCase()}</span>}</li>)}</ul>
          : <span style={passo}>Nenhum ponto espera a reanálise. Para pedir, abra um ponto e toque em “Adicionar contexto”.</span>}
      </div>
      {fase === 'pedir' && n > 0 && <div style={box}>
        <Rotulo>1 · NO SEU CLAUDE, PEÇA</Rotulo>
        <div style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 'var(--fs-13)', background: 'var(--ink-900)', border: '1px solid var(--ink-600)', borderRadius: 'var(--r-10)', padding: '10px 12px', userSelect: 'all', wordBreak: 'break-word' }}>{pedido}</div>
        <Button variant="accent" onClick={copiar} style={{ alignSelf: 'flex-start' }}>{copiado ? 'Copiado' : 'Copiar o pedido'}</Button>
      </div>}
      {n > 0 && <div style={box} aria-live="polite">
        <Rotulo>{fase === 'pedir' ? '2 · ACOMPANHE' : 'ACOMPANHE'}</Rotulo>
        <span style={{ fontSize: 'var(--fs-15)', color: 'var(--ink-300)' }}>{semRede ? 'Sem conexão com a plataforma. Tentando de novo…' : fase === 'pedir' ? 'Esperando o seu Claude começar. Esta tela se atualiza sozinha.' : fase === 'rodando' ? 'O Claude está reavaliando os pontos.' : 'Cada ponto mostra a resposta e o que mudou.'}</span>
        {fase !== 'pronto' && <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>Pode fechar e voltar depois: o contexto continua salvo, e a resposta aparece em cada ponto.</span>}
      </div>}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-8)' }}>
        {fase === 'pronto' && <Button variant="accent" color="var(--deck-agente)" onClick={onVer}>Ver o que mudou</Button>}
        <Button variant="ghost" onClick={onClose}>{fase === 'pronto' || !n ? 'Fechar' : 'Fechar e continuar depois'}</Button>
      </div>
    </BottomSheet>
  );
}
