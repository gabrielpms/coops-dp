'use client';
import { useState, type MouseEvent } from 'react';
import { McpDeck } from '@/components/admin/McpDeck';
import { AppHeader } from '@/components/ds/AppHeader';
import { Card, CardFoot, CardKicker, CardTitle, CardTop } from '@/components/ds/Card';
import { FilterPill } from '@/components/ds/FilterPill';
import { useFocusReturn } from '@/components/ds/FocusNav';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { EcoIcon } from '@/components/ds/icons/EcosystemIcons';
import { label } from '@/components/ds/tokens';
import { SectionHead, clamp, columnStyle, gridStyle, pageStyle } from '@/components/ecosystem/parts';
import { useKeptDrafts } from '@/components/initiative/useKeptDrafts';
import { AvisoEsperando } from '@/components/parecer/AvisoEsperando';
import { Bloco, LOOK, Texto, VEREDITO, alvoDe, cartas, type Carta } from '@/components/parecer/cartas';
import { descartado, doPonto, esperando, etiqueta, resumoDoEstado, rodadaDe, tocado } from '@/components/parecer/estado';
import { ContextoSheet, PedidoSheet, type Antigo } from '@/components/parecer/folhas';
import { ParecerFocus, type Acao } from '@/components/parecer/ParecerFocus';
import { CATEGORIAS, KEYS, conclusao, rodou, totalDe } from '@/components/parecer/textos';
import { useReanalise } from '@/components/parecer/useReanalise';
import type { Categoria } from '@/lib/reanalysis';
import type { ParecerProps } from '../parecer';

const TODOS = 'Todos', CONTEXTO = 'Reanálise', CONCLUSAO = 'conclusao';
const el = (id: string) => document.querySelector<HTMLElement>(`[data-card-id="${id}"]`);
const caixa = (id: string) => el(id)?.getBoundingClientRect() ?? null;

/** Uma categoria do parecer aberta: banner com a conclusão, filtro quando há o que filtrar e as cartas. */
export function CategoriaClient({ user, base, initiative, results, telas, rean: rean0, categoria: k }: ParecerProps & { categoria: Categoria }) {
  const m = CATEGORIAS[k], { pile, icon } = LOOK[k];
  const [filtro, setFiltro] = useState(TODOS);
  const [foco, setFoco] = useState<{ id: string; rect: DOMRect | null } | null>(null);
  const fechando = useFocusReturn(foco?.id, el);
  // uma folha por vez, no lugar da carta, como em Editar carta no Ecossistema; `id` é a carta que volta quando ela fecha
  const [folha, setFolha] = useState<{ tipo: Acao | 'conectar'; id: string | null } | null>(null);
  const { drafts, put, flush, settle } = useKeptDrafts<string>('initiative:reanalysis', initiative.id);
  const { results: r, rean, semRede, buscar, abrirNovo, salvar, apagar } = useReanalise({ initiativeId: initiative.id, results, rean: rean0, pedido: folha?.tipo === 'pedido', escrevendo: folha?.tipo === 'contexto', guardar: settle });
  const rascunho = (id: string) => `${rean0.runId}:${id}`; // a chave do ponto só vale dentro do parecer dela
  // o que a pessoa escreveu e não salvou quando alguém analisou de novo: ela escolhe em que ponto vale agora
  const antigos: Antigo[] = rean.encerrada ? [] : Object.entries(drafts).flatMap(([id, texto]) => { const [run, ponto] = id.split(':'); return run !== rean0.runId && ponto && texto.trim() ? [{ id, ponto, texto }] : []; });
  const nome = (id: string) => alvoDe(r, telas, rean, id);

  const { itens: brutos, apoio } = cartas(k, r, telas, rean);
  const fora = (c: Carta) => descartado(rean, c.id);
  const todos = [...brutos.filter((c) => !fora(c)), ...brutos.filter(fora)]; // o descartado continua à mão, no fim
  const vale = (l: Carta[]) => l.filter((c) => !fora(c)).length;
  const grupos = k === 'usabilidade' ? (telas ?? []).map((_, i) => `Tela ${i + 1}`) : k === 'metricas' ? [...new Set(brutos.flatMap((c) => c.grupo ?? []))] : [];
  const filtros = grupos.map((g) => ({ g, n: vale(todos.filter((c) => c.grupo?.includes(g))) })).filter((x) => x.n > 0);
  const comContexto = todos.filter((c) => tocado(rean, c.id)), faltam = esperando(rean, k).length;
  const on = filtro === CONTEXTO && comContexto.length ? CONTEXTO : filtros.length > 1 && filtros.some((f) => f.g === filtro) ? filtro : TODOS;
  const vistos = on === TODOS ? todos : on === CONTEXTO ? comContexto : todos.filter((c) => c.grupo?.includes(on));

  const inteira = conclusao(r, k, totalDe(telas), rean), curta = conclusao(r, k, totalDe(telas), rean, 260), mudou = rean.conclusoes[k];
  const leitura: Carta = { id: CONCLUSAO, kicker: '', foot: '', noun: 'CONCLUSÃO', title: 'A conclusão inteira', corpo: <Texto>{inteira}</Texto>, lado: mudou && <Bloco rotulo={`AJUSTADA PELA REANÁLISE ${doPonto(nome(mudou.de)?.nome ?? 'outro ponto').toUpperCase()}`}>{`Antes: ${mudou.antes}`}</Bloco> };
  const ordem = vistos.some((c) => c.id === foco?.id) ? vistos : apoio;
  const cur = foco && (foco.id === CONCLUSAO ? leitura : [...todos, ...apoio].find((c) => c.id === foco.id));

  const abrirFolha = (tipo: Acao, id: string | null) => { setFoco(null); setFolha({ tipo, id }); };
  const fecharFolha = () => { const volta = folha?.id; if (folha?.tipo === 'contexto') { flush(); void buscar(); } setFolha(null); if (volta) window.setTimeout(() => setFoco({ id: volta, rect: caixa(volta) })); };
  /** O contexto sem resposta que a própria pessoa escreveu: é o que dá para editar e apagar. */
  const meu = (id: string) => { const x = rodadaDe(rean, id); return x?.meu && (x.estado === 'SALVO' || x.estado === 'FALHOU') ? x : null; };
  const textoDe = (id: string) => drafts[rascunho(id)] ?? meu(id)?.contexto ?? '';
  const escrever = (id: string, t: string) => put(rascunho(id), t === (meu(id)?.contexto ?? '') ? null : t);
  const alvo = folha?.tipo === 'contexto' && folha.id ? nome(folha.id) : null;
  const gravou = async (id: string, g: ReturnType<typeof salvar>) => { const x = await g; if (x.ok) put(rascunho(id), null); else if (x.antigo) put(rascunho(id), textoDe(id)); /* o texto já salvo também precisa chegar ao parecer novo */ return x; };

  const grade = (l: Carta[]) => (
    <div style={gridStyle}>{l.map((c) => {
      const estado = etiqueta(rean, c.id), resumo = resumoDoEstado(rean, c.id, nome), off = fora(c);
      return (
        <Card key={c.id} data-card-id={c.id} className="coops-card coops-enter" bg={pile.bg} data-pending={off || undefined} aria-haspopup="dialog" aria-label={`Abrir ${c.kicker.toLowerCase()}: ${c.title}${c.tag ? `. ${c.tag.toLowerCase()}` : ''}${estado ? `. ${estado.toLowerCase()}` : ''}`} onClick={(e: MouseEvent<HTMLElement>) => setFoco({ id: c.id, rect: e.currentTarget.getBoundingClientRect() })}>
          <CardTop icon={<EcoIcon name={c.icon ?? icon} {...(off ? { stroke: pile.bg } : {})} />} big={c.big} bigLabel={c.bigLabel}>
            {(c.tag || estado) && <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--sp-6)', minWidth: 0 }}>{[c.tag, estado].map((t, i) => t && <span key={i} style={{ ...label(11), fontWeight: 700, border: `1.5px ${i ? 'solid' : 'dashed'} currentColor`, borderRadius: 'var(--r-pill)', padding: '3px 8px', textAlign: 'right', overflowWrap: 'anywhere', ...(i && !off ? { background: 'var(--ink-900)', color: 'var(--paper)' } : {}) }}>{t}</span>)}</span>}
          </CardTop>
          <CardKicker>{c.kicker}</CardKicker>
          <CardTitle lines={c.text ? 3 : 6}>{c.title}</CardTitle>
          {c.text && <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45, flex: 'none', ...clamp(c.title.length > 60 ? 2 : 3) }}>{c.text}</span>}
          <CardFoot lines={1} dashed={off}>{resumo ? <b>{resumo}</b> : c.foot}</CardFoot>
        </Card>
      );
    })}</div>
  );
  return (
    <div style={pageStyle}>
      <div style={columnStyle}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner back={{ href: `${base}/analise`, label: 'Parecer da iniciativa' }} bg={pile.bg} kicker={m.pergunta.toUpperCase()} title={m.nome} desc={curta} icon={<EcoIcon name={icon} size={84} />} layers={2}
          stats={m.stats(r, VEREDITO, rean)} cta={curta === inteira.trim() && !mudou ? null : { label: 'Ler a conclusão inteira', onClick: () => setFoco({ id: CONCLUSAO, rect: document.activeElement?.getBoundingClientRect() ?? null }) }} />
        <div role="tablist" aria-label="Categorias da análise" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {KEYS.filter((x) => rodou(r, x)).map((x) => <FilterPill key={x} href={`${base}/analise/${x}`} on={x === k}><span aria-hidden="true" style={{ width: 14, height: 14, boxSizing: 'border-box', borderRadius: 'var(--r-4)', border: '1.5px solid var(--ink-900)', background: LOOK[x].pile.bg }} />{CATEGORIAS[x].nome}</FilterPill>)}
        </div>
        {(filtros.length > 1 || comContexto.length > 0) && <div role="group" aria-label="Filtrar cartas" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {[{ g: TODOS, n: vale(todos) }, ...(filtros.length > 1 ? filtros : []), ...(comContexto.length ? [{ g: CONTEXTO, n: comContexto.length }] : [])].map(({ g, n }) => <FilterPill key={g} as="toggle" on={g === on} onClick={() => setFiltro(g)}>{g} · {n}</FilterPill>)}
        </div>}
        {antigos.length > 0 && <InlineNotice severity="info" role="status">{antigos.length === 1 ? 'Um contexto seu ficou do parecer anterior e não foi salvo. Abra o ponto em que ele vale' : `${antigos.length} contextos seus ficaram de um parecer anterior e não foram salvos. Abra o ponto em que cada um vale`} e toque em “Discorda? Dê mais contexto”.</InlineNotice>}
        {faltam > 0 && <AvisoEsperando n={faltam} onPedir={() => abrirFolha('pedido', null)} />}
        {vistos.length > 0 && grade(vistos)}
        {on === TODOS && apoio.length > 0 && <section aria-labelledby="an-apoio" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)' }}><SectionHead id="an-apoio" title="Para a conversa" hint="O que levar para o time" />{grade(apoio)}</section>}
      </div>
      {alvo && <ContextoSheet alvo={alvo} texto={textoDe(alvo.id)} onTexto={(t) => escrever(alvo.id, t)} antigos={antigos} onUsar={(a) => { escrever(alvo.id, a.texto); put(a.id, null); }} onDescartar={(a) => put(a.id, null)} onNovo={abrirNovo}
        onSalvar={() => gravou(alvo.id, salvar(alvo.id, textoDe(alvo.id).trim(), meu(alvo.id)?.id))} onApagar={meu(alvo.id) ? () => gravou(alvo.id, apagar(meu(alvo.id)!.id)) : null} onFeito={fecharFolha} onClose={fecharFolha} />}
      {folha?.tipo === 'pedido' && <PedidoSheet initiative={initiative} rean={rean} nome={nome} semRede={semRede} onConnect={() => setFolha({ ...folha, tipo: 'conectar' })} onClose={fecharFolha} onVer={() => { if (!folha.id) setFiltro(CONTEXTO); fecharFolha(); }} />}
      {folha?.tipo === 'conectar' && <McpDeck onClose={() => setFolha({ ...folha, tipo: 'pedido' })} />}
      {cur && foco && <ParecerFocus carta={cur} icon={cur.icon ?? icon} bg={pile.bg} origin={foco.rect} rean={rean} nome={nome} telas={telas} order={foco.id === CONCLUSAO ? [] : ordem.map((c) => c.id)} onHop={(id) => setFoco({ id, rect: caixa(id) })}
        onAcao={cur.ponto && !rean.encerrada ? (x) => abrirFolha(x, cur.id) : undefined} onClose={() => { fechando(); setFoco(null); }} />}
    </div>
  );
}
