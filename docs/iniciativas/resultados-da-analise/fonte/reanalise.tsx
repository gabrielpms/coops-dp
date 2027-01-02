'use client';
import { useState, type ReactNode } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { TextArea } from '@/components/ds/Field';
import { label } from '@/components/ds/tokens';
import { dayLong, plural } from '@/lib/format';
import type { Categoria } from './textos';

/* Reanálise de um ponto: o contexto que a pessoa dá, o pedido que ela leva ao Claude e a resposta que volta. */
export type Estado = 'SALVO' | 'REAVALIANDO' | 'MANTIDO' | 'AJUSTADO' | 'DESCARTADO' | 'FALHOU';
/** `[campo, como era, como ficou]`. Sem o terceiro, o texto novo já está na carta. */
export type Mudanca = [campo: string, antes: string, agora?: string];
export type Rodada = { contexto: string; autor: string; meu: boolean; quando: string; estado: Estado; resposta?: { texto: string; quando: string; mudou?: Mudanca[] } };
export type Ponto = { rodadas: Rodada[]; /** mudou por causa de outro ponto */ origem?: { de: string; texto: string; mudou: Mudanca[] } };
export type Reanalise = {
  /** chave do ponto: p0, h0, m0, e0 */ pontos: Record<string, Ponto>;
  /** nota e conclusão de antes, quando a reanálise mudou */ notas?: Partial<Record<Categoria, number>>; conclusoes?: Partial<Record<Categoria, { antes: string; de: string }>>;
  /** iniciativa encerrada: só leitura */ encerrada?: boolean;
};
export type Alvo = { id: string; nome: string; titulo: string; categoria: Categoria };
export type ReanaliseProps = {
  rean: Reanalise; /** nome de um ponto, para o pedido: "Achado 1" */ alvo: (id: string) => Alvo | null;
  salvar: (id: string, texto: string) => void; apagar: (id: string) => void;
  /** só no protótipo */ simular: { comecar: () => void; terminar: () => void };
};

export const rodadaDe = (r: Reanalise, id: string) => r.pontos[id]?.rodadas.at(-1);
const PRE: Record<Categoria, string> = { prioridades: 'p', usabilidade: 'h', metricas: 'm', estrategia: 'e' };
const com = (r: Reanalise, es: Estado[], k?: Categoria) => Object.keys(r.pontos).filter((id) => (!k || id.startsWith(PRE[k])) && es.includes(rodadaDe(r, id)?.estado as Estado));
/** Falta pedir: o que foi salvo e o que não foi concluído. */
export const esperando = (r: Reanalise, k?: Categoria) => (r.encerrada ? [] : com(r, ['SALVO', 'FALHOU'], k));
export const reavaliando = (r: Reanalise, k?: Categoria) => com(r, ['REAVALIANDO'], k);
/** Tudo o que tem contexto ou mudou por causa de outro ponto. */
export const tocados = (r: Reanalise, k?: Categoria) => Object.keys(r.pontos).filter((id) => !k || id.startsWith(PRE[k]));
export const descartado = (r: Reanalise, id: string) => rodadaDe(r, id)?.estado === 'DESCARTADO';

/** Etiqueta do estado. Prioridade é feminino; achado, ponto e gap, masculino. */
export function etiqueta(r: Reanalise, id: string) {
  const o = id.startsWith('p') ? 'A' : 'O', e = rodadaDe(r, id)?.estado;
  if (!e) return r.pontos[id]?.origem ? `AJUSTAD${o}` : null;
  return { SALVO: 'CONTEXTO SALVO', REAVALIANDO: 'REAVALIANDO', MANTIDO: `MANTID${o}`, AJUSTADO: `AJUSTAD${o}`, DESCARTADO: `DESCARTAD${o}`, FALHOU: 'NÃO CONCLUÍDA' }[e];
}
/** Uma linha para o rodapé da carta na lista. */
export function resumoDoEstado(r: Reanalise, id: string) {
  const p = r.pontos[id], x = rodadaDe(r, id);
  const mudou = x ? x.resposta?.mudou : p?.origem?.mudou, curta = mudou?.find((m) => m[2]);
  if (!p) return null;
  if (!x) return `Pela reanálise do ${p.origem!.de.toLowerCase()}`;
  return { SALVO: r.encerrada ? 'Ficou sem reanálise' : 'Falta pedir a reanálise', REAVALIANDO: 'O Claude está trabalhando', MANTIDO: 'Continua como estava', AJUSTADO: curta ? `${curta[0]} era ${curta[1]}` : 'Texto ajustado', DESCARTADO: 'Fora das contagens', FALHOU: r.encerrada ? 'Ficou sem reanálise' : 'O contexto continua salvo' }[x.estado];
}

/* ---------- na carta em foco ---------- */
const Mudou = ({ l }: { l: Mudanca[] }) => <>{l.map(([c, a, d]) => <p key={c}>{d ? <><b>{c}:</b> antes {a}, agora {d}.</> : <><b>{c} de antes:</b> {a}</>}</p>)}</>;
const Msg = ({ quem, quando, children }: { quem: string; quando?: string; children: ReactNode }) => <article className="co-msg"><header><b>{quem}</b>{quando && <time dateTime={quando}>{dayLong(quando)}</time>}</header>{children}</article>;
const Conversa = ({ children }: { children: ReactNode }) => <div className="co-talk" data-tone="card"><div className="co-talk-log">{children}</div></div>;
const Troca = ({ x, encerrada }: { x: Rodada; encerrada?: boolean }) => (<>
  <Msg quem={x.autor} quando={x.quando}><p>{x.contexto}</p></Msg>
  {x.resposta && <Msg quem="Claude" quando={x.resposta.quando}>{x.resposta.mudou && <Mudou l={x.resposta.mudou.filter((m) => m[2])} />}<p>{x.resposta.texto}</p>{x.resposta.mudou && <Mudou l={x.resposta.mudou.filter((m) => !m[2])} />}</Msg>}
  {!x.resposta && <span className="co-talk-quiet" role="status">{encerrada ? 'A iniciativa foi encerrada antes da reanálise. O contexto fica guardado aqui.' : x.estado === 'REAVALIANDO' ? 'O Claude está reavaliando este ponto. Pode fechar e voltar depois.' : x.estado === 'FALHOU' ? 'A reanálise não foi concluída. O contexto continua salvo, e você pode pedir de novo.' : 'O contexto está salvo. Falta pedir a reanálise ao seu Claude.'}</span>}
</>);
/** A última rodada, no alto da carta: é o que a pessoa voltou para ver. */
export function UltimaRodada({ r, id }: { r: Reanalise; id: string }) {
  const p = r.pontos[id], x = rodadaDe(r, id);
  if (!p) return null;
  return (<>
    {p.origem && <div className="eco-fx-desc"><span style={label(11, '0')}>AJUSTE PELA REANÁLISE DO {p.origem.de.toUpperCase()}</span><Conversa><Msg quem="Claude"><p>{p.origem.texto}</p><Mudou l={p.origem.mudou} /></Msg></Conversa></div>}
    {x && <div className="eco-fx-desc"><span style={label(11, '0')}>{x.resposta ? 'REANÁLISE' : 'CONTEXTO PARA A REANÁLISE'}</span><Conversa><Troca x={x} encerrada={r.encerrada} /></Conversa></div>}
  </>);
}
/** As rodadas de antes, no fim da carta. */
export function RodadasAnteriores({ r, id }: { r: Reanalise; id: string }) {
  const l = (r.pontos[id]?.rodadas ?? []).slice(0, -1).reverse();
  return l.length ? <div className="eco-fx-desc"><span style={label(11, '0')}>{plural(l.length, 'RODADA ANTERIOR', 'RODADAS ANTERIORES')}</span><Conversa>{l.map((x, i) => <Troca key={i} x={x} />)}</Conversa></div> : null;
}

/* ---------- folhas ---------- */
// A mesma caixa e a mesma área do pedido de components/initiative/ClaudeAnalysisSheet.tsx.
const box = { background: 'var(--ink-800)', border: '1px solid var(--ink-600)', borderRadius: 'var(--r-14)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' } as const;
const passo = { fontSize: 'var(--fs-14)', lineHeight: 1.5, color: 'var(--ink-300)' } as const;
const MAX = 1000;

/** Escrever o contexto de um ponto. */
export function ContextoSheet({ alvo, atual, texto, onTexto, onSalvar, onApagar, onClose }: { alvo: Alvo; /** contexto salvo que ainda não foi reavaliado */ atual?: string; texto: string; onTexto: (t: string) => void; onSalvar: () => void; onApagar: (() => void) | null; onClose: () => void }) {
  const [erro, setErro] = useState(false);
  return (
    <BottomSheet portal tag={`REANÁLISE · ${alvo.nome.toUpperCase()}`} title="O que a análise não sabia?" sub={null} onClose={onClose}>
      <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.5 }}>{alvo.titulo}</p>
      <TextArea tone="desk" aria-label="O que a análise não sabia" aria-invalid={erro || undefined} aria-describedby={erro ? 'rean-erro' : 'rean-dica'} maxLength={MAX} placeholder="Escreva o contexto" value={texto} onChange={(e) => { onTexto(e.target.value); setErro(false); }} style={{ minHeight: 130 }} />
      {erro ? <span id="rean-erro" role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>Escreva o contexto para salvar.</span>
        : <span id="rean-dica" style={passo}>Serve um dado de uso, uma regra, uma decisão já tomada ou algo que não aparece nas telas.</span>}
      <div style={box}>
        <span style={{ ...label(11, '0.08em'), color: 'var(--lilac-300)' }}>O QUE ACONTECE DEPOIS</span>
        <span style={passo}>O contexto fica salvo neste ponto, e quem participa da iniciativa vê. Depois, você leva o pedido ao seu Claude. Ele pode manter, ajustar ou descartar o ponto, e explica o motivo aqui.</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
        <Button variant="accent" onClick={() => { if (texto.trim()) onSalvar(); else setErro(true); }}>Salvar contexto</Button>
        {atual && onApagar && <Button variant="ghost" onClick={onApagar}>Apagar contexto</Button>}
      </div>
    </BottomSheet>
  );
}

/** Levar o pedido ao Claude da pessoa e acompanhar, no arranjo de ClaudeAnalysisSheet. */
export function PedidoSheet({ produto, rean, alvo, simular, onVer, onClose }: Omit<ReanaliseProps, 'salvar' | 'apagar'> & { produto: string; onVer: () => void; onClose: () => void }) {
  const [fase, setFase] = useState<'pedir' | 'rodando' | 'pronto'>(() => (esperando(rean).length ? 'pedir' : 'rodando'));
  const [ids] = useState(() => (esperando(rean).length ? esperando(rean) : reavaliando(rean)));
  const [copiado, setCopiado] = useState(false);
  const pontos = ids.map(alvo).filter((x): x is Alvo => !!x), n = pontos.length;
  const pedido = `Reavalie ${n === 1 ? 'o ponto' : `os ${n} pontos`} com contexto novo da iniciativa "${produto}" (id exemplo) da plataforma Coops, usando o MCP "coops": comece chamando obter_reanalise.`;
  const copiar = async () => { try { await navigator.clipboard.writeText(pedido); setCopiado(true); setTimeout(() => setCopiado(false), 1800); } catch { /* o texto é selecionável */ } };
  const lista = (<ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', fontSize: 'var(--fs-15)', lineHeight: 1.45 }}>{pontos.map((p) => <li key={p.id}><b>{p.nome}:</b> {p.titulo}{fase === 'pronto' && <span style={{ color: 'var(--deck-agente)', fontWeight: 600 }}> {etiqueta(rean, p.id)?.toLowerCase()}</span>}</li>)}</ul>);
  return (
    <BottomSheet portal tag="REANÁLISE · SEU CLAUDE" title={fase === 'pronto' ? 'A reanálise chegou' : 'Pedir a reanálise ao seu Claude'} sub="Só estes pontos são reavaliados. O resto do parecer fica como está, a não ser que o contexto o afete." onClose={onClose}>
      <div style={box}><span style={{ ...label(11, '0.08em'), color: 'var(--lilac-300)' }}>{n} {plural(n, 'PONTO', 'PONTOS')} COM CONTEXTO</span>{lista}</div>
      {fase === 'pedir' && <div style={box}>
        <span style={{ ...label(11, '0.08em'), color: 'var(--lilac-300)' }}>1 · NO SEU CLAUDE, PEÇA</span>
        <div style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 'var(--fs-13)', background: 'var(--ink-900)', border: '1px solid var(--ink-600)', borderRadius: 'var(--r-10)', padding: '10px 12px', userSelect: 'all', wordBreak: 'break-word' }}>{pedido}</div>
        <Button variant="accent" onClick={copiar} style={{ alignSelf: 'flex-start' }}>{copiado ? 'Copiado' : 'Copiar o pedido'}</Button>
      </div>}
      <div style={box} aria-live="polite">
        <span style={{ ...label(11, '0.08em'), color: 'var(--lilac-300)' }}>{fase === 'pedir' ? '2 · ACOMPANHE' : 'ACOMPANHE'}</span>
        <span style={{ fontSize: 'var(--fs-15)', color: 'var(--ink-300)' }}>{fase === 'pedir' ? 'Esperando o seu Claude começar. Esta tela se atualiza sozinha.' : fase === 'rodando' ? 'O seu Claude está reavaliando os pontos.' : 'Cada ponto mostra a resposta e o que mudou.'}</span>
        {fase !== 'pronto' && <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>Pode fechar e voltar depois: o contexto continua salvo, e a resposta aparece em cada ponto.</span>}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-8)' }}>
        {fase === 'pronto' && <Button variant="accent" color="var(--deck-agente)" onClick={onVer}>Ver o que mudou</Button>}
        <Button variant="ghost" onClick={onClose}>{fase === 'pronto' ? 'Fechar' : 'Fechar e continuar depois'}</Button>
      </div>
      {/* só no protótipo */}
      {fase !== 'pronto' && <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-8)' }}>
        <span style={{ flex: '1 1 200px', fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>Protótipo: aqui a resposta é simulada.</span>
        <Button variant="ghost" size="compact" onClick={() => { if (fase === 'pedir') { simular.comecar(); setFase('rodando'); } else { simular.terminar(); setFase('pronto'); } }}>{fase === 'pedir' ? 'Simular o início' : 'Simular a resposta'}</Button>
      </div>}
    </BottomSheet>
  );
}
