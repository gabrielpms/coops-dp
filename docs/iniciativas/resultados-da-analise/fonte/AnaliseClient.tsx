'use client';
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { BackLink } from '@/components/ds/BackLink';
import { Button } from '@/components/ds/Button';
import { Card, CardFoot, CardKicker, CardTitle, CardTop, DeckPile } from '@/components/ds/Card';
import { FilterPill } from '@/components/ds/FilterPill';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { EcoIcon, type EcoIconName } from '@/components/ds/icons/EcosystemIcons';
import { label } from '@/components/ds/tokens';
import { ECO_PILE } from '@/components/ecosystem/meta';
import { SectionHead, clamp, columnStyle, gridStyle, pageStyle } from '@/components/ecosystem/parts';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import type { Resultados } from '@/lib/agent/schemas';
import { MOMENTS } from '@/lib/tools';
import { dayLong, pad2, plural } from '@/lib/format';
import { ContextoSheet, PedidoSheet, RodadasAnteriores, UltimaRodada, descartado, esperando, etiqueta, reavaliando, resumoDoEstado, rodadaDe, tocados, type Alvo, type Reanalise, type ReanaliseProps } from './reanalise';
import { CATEGORIAS, conclusao, corte, daTela, leu, lista, motivo, ordenadas, porGravidade, rodou, selo, telasDe, type Categoria } from './textos';

/** Tela enviada à análise, na ordem em que foi numerada. `src` nulo: a imagem saiu da mesa. */
export type TelaDoMaterial = { nome: string; arquivo: string; src: string | null };

const LOOK: Record<Categoria, { pile: (typeof ECO_PILE)[keyof typeof ECO_PILE]; icon: EcoIconName }> = {
  prioridades: { pile: ECO_PILE.lilas, icon: 'k-check' }, usabilidade: { pile: ECO_PILE.amarelo, icon: 'k-eye' },
  metricas: { pile: ECO_PILE.menta, icon: 'indicadores' }, estrategia: { pile: ECO_PILE.rosa, icon: 'k-route' },
};
const SEV: Record<string, string> = { CRITICO: 'GRAVIDADE CRÍTICA', ALTO: 'GRAVIDADE ALTA', MEDIO: 'GRAVIDADE MÉDIA', BAIXO: 'GRAVIDADE BAIXA' };
const LVL: Record<string, string> = { ALTO: 'Alto', MEDIO: 'Médio', BAIXO: 'Baixo' };
const CAMADA: Record<string, string> = { NEGOCIO: 'Negócio', PRODUTO: 'Produto', EXPERIENCIA: 'Experiência' };
const PLAUS: Record<string, string> = { PROVAVEL: 'Provável', PLAUSIVEL: 'Plausível', POSSIVEL: 'Possível', SURPRESA: 'Surpresa' };
const OWNER: Record<string, string> = { DESIGN: 'Design', PRODUTO: 'Produto', DADOS: 'Dados', ENGENHARIA: 'Engenharia', NEGOCIO: 'Negócio', ATENDIMENTO: 'Atendimento', COMPLIANCE: 'Compliance' };
const TIPO: Record<string, string> = { DECISAO: 'DECISÃO DO TIME', LACUNA: 'LACUNA DE DESIGN', CORRECAO: 'CORREÇÃO' };
const VEREDITO: Record<string, string> = { CLARO: 'problema claro', PARCIAL: 'problema claro em parte', AUSENTE: 'problema não descrito' };
const MCP_MODEL = 'claude (usuário)';
const TODOS = 'Todos', CONTEXTO = 'Reanálise';
/** O rótulo das cartas de apoio. */
const APOIO: Record<string, string> = { passos: 'QUEM FAZ O QUÊ', recomendacao: 'O QUE O AGENTE SUGERE', risco: 'O QUE OBSERVAR', 'h-funciona': 'O QUE MANTER', 'h-perguntas': 'O QUE FALTA SABER', 'm-lacunas': 'O QUE FALTA DESENHAR', 'e-cenarios': 'CENÁRIOS DE RISCO', 'e-horizontes': 'HORIZONTES', 'e-dicas': 'O QUE FAZER', 'e-provocacoes': 'O QUE DISCUTIR', 'e-funciona': 'O QUE MANTER', 'e-leituras': 'DE ONDE VEIO' };

// As mesmas peças que a tela de hoje usa dentro da carta em foco (AnaliseClient.tsx), sem mudança.
const Pill = ({ children, bg = 'transparent', fg = 'var(--ink-900)' }: { children: ReactNode; bg?: string; fg?: string }) => <span style={{ ...label(11, '0.06em'), background: bg, color: fg, border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-12)', padding: '2px 8px', display: 'inline-block', alignSelf: 'flex-start', maxWidth: '100%', boxSizing: 'border-box' }}>{children}</span>;
const Item = ({ children }: { children: ReactNode }) => <div style={{ borderRadius: 'var(--r-12)', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', border: '1.5px solid var(--ink-900)', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{children}</div>;
const Linha = ({ rotulo, texto }: { rotulo: string; texto?: string }) => (texto ? <span><b>{rotulo}: </b>{texto}</span> : null);
const Pills = ({ children }: { children: ReactNode }) => <span style={{ display: 'flex', gap: 'var(--sp-6)', flexWrap: 'wrap', alignItems: 'center' }}>{children}</span>;
// Os blocos da carta em foco do Ecossistema (EcoFocus.tsx): rótulo, texto e fio em cima.
const Bloco = ({ rotulo, children }: { rotulo: string; children: ReactNode }) => (children ? <div className="eco-fx-desc"><span style={label(11, '0')}>{rotulo}</span>{typeof children === 'string' ? <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{children}</p> : children}</div> : null);

/** O que a carta mostra na grade e, aberta, na carta em foco. */
type Carta = {
  id: string; grupo?: string[]; kicker: string; title: string; text?: string; foot: string; tag?: string; big?: string; bigLabel?: string;
  noun: string; /** pode receber contexto */ ponto?: boolean; pills?: string[]; dados?: [string, string][]; tela?: string; /** ao lado da imagem da tela */ lado?: ReactNode; corpo?: ReactNode; icon?: EcoIconName;
};
const itens = (l: string[]) => <>{l.map((t, i) => <Item key={i}>{t}</Item>)}</>;

function cartas(k: Categoria, r: Resultados, telas: TelaDoMaterial[]): { itens: Carta[]; apoio: Carta[] } {
  const c = r.consolidar!, n = telas.length;
  const apoio = (id: string, title: string, l: string[] | undefined, um: string, varios: string, corpo?: ReactNode): Carta[] => (l?.length ? [{ id, icon: 'k-talk', kicker: APOIO[id], title, text: l[0], foot: 'Ver a lista', big: pad2(l.length), bigLabel: plural(l.length, um, varios), noun: 'CONVERSA', corpo: corpo ?? itens(l) }] : []);
  const texto = (id: string, title: string, t?: string): Carta[] => (t ? [{ id, icon: 'k-talk', kicker: APOIO[id], title, text: t, foot: 'Ler inteiro', noun: 'CONVERSA', corpo: <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{t}</p> }] : []);
  const achado = (pre: string, noun: string, l: { tela: string; titulo: string; severidade: string; descricao: string; recomendacao: string; principio?: string; fonte?: string }[]): Carta[] => porGravidade(l.map((a, i) => ({ ...a, i }))).map((a) => {
    const t = selo(a.tela);
    return { id: pre + a.i, grupo: telasDe(a.tela, n).map((x) => `Tela ${x}`), ponto: true, noun: `${noun} ${a.i + 1}`, tag: SEV[a.severidade], kicker: `${noun} ${a.i + 1}${t ? ` · ${t.toUpperCase()}` : ''}`, title: a.titulo, text: a.descricao, foot: a.principio || a.fonte || 'Ver a recomendação', tela: a.tela,
      pills: [SEV[a.severidade], ...(t ? [t.toUpperCase()] : [])], dados: [...(a.principio ? [['Princípio', a.principio] as [string, string]] : []), ...(a.fonte ? [['Fonte', a.fonte] as [string, string]] : [])],
      lado: <><Bloco rotulo="O QUE ACONTECE">{a.descricao}</Bloco><Bloco rotulo="RECOMENDAÇÃO">{a.recomendacao}</Bloco></> };
  });
  if (k === 'prioridades') {
    const ps = ordenadas(c.prioridades);
    return {
      itens: ps.map((p, i) => {
        const t = selo(p.tela), ns = telasDe(p.tela, n), d = daTela(r, ns, n, p.frentes), onde = ns.length ? plural(ns.length, `na Tela ${ns[0]}`, `nas Telas ${ns.join(' e ')}`) : 'sem citar uma tela';
        return { id: `p${c.prioridades.indexOf(p)}`, ponto: true, noun: `PRIORIDADE ${i + 1}`, tag: `IMPACTO ${LVL[p.impacto].toUpperCase()}`, kicker: `PRIORIDADE ${i + 1}${t ? ` · ${t.toUpperCase()}` : ''}`, title: p.item, foot: `Esforço ${LVL[p.esforco].toLowerCase()} · ${p.frentes.length > 1 ? `${p.frentes.length} frentes apontam` : lista(p.frentes)}`, tela: p.tela,
          pills: [`IMPACTO ${LVL[p.impacto].toUpperCase()}`, `ESFORÇO ${LVL[p.esforco].toUpperCase()}`, TIPO[p.tipo], ...(t ? [t.toUpperCase()] : [])], dados: [[plural(p.frentes.length, 'Frente', 'Frentes'), lista(p.frentes)]],
          corpo: d.itens.length + d.pontos.length > 0 && <Bloco rotulo={`O QUE ${plural(p.frentes.length, 'ESSA FRENTE APONTOU', 'ESSAS FRENTES APONTARAM')} ${onde.toUpperCase()}`}>
            <><p style={{ margin: 0, fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>A análise não liga cada achado a uma prioridade, então pode haver itens de outro assunto.</p>
              {d.itens.map((a) => <Item key={a.frente + a.num}><Pills><Pill>{SEV[a.severidade]}</Pill><Pill>{a.frente === 'heuristica' ? 'ACHADO' : 'GAP'} {a.num}</Pill></Pills><b>{a.titulo}</b><span>{a.descricao}</span></Item>)}
              {d.pontos.map((m) => <Item key={m.evento}><Pills><Pill>PONTO PARA MEDIR</Pill></Pills><b>{m.evento}</b><Linha rotulo="Pergunta" texto={m.pergunta} /></Item>)}</>
          </Bloco> };
      }),
      apoio: [...apoio('passos', 'Próximos passos', c.proximosPassos.map((p) => p.acao), 'PASSO', 'PASSOS', <>{c.proximosPassos.map((p, i) => <Item key={i}><span>{p.acao}</span><Pill>{(OWNER[p.dono] ?? p.dono).toUpperCase()}</Pill></Item>)}</>), ...texto('recomendacao', 'Recomendação principal', c.recomendacao), ...texto('risco', 'Maior risco', c.maiorRisco)],
    };
  }
  if (k === 'usabilidade') { const h = r.heuristica!; return { itens: achado('h', 'ACHADO', h.achados), apoio: [...apoio('h-funciona', 'O que já funciona', h.funciona, 'ACERTO', 'ACERTOS'), ...apoio('h-perguntas', 'Perguntas para o time', h.perguntas, 'PERGUNTA', 'PERGUNTAS')] }; }
  if (k === 'metricas') {
    const m = r.metricas!;
    return {
      itens: m.pontos.map((p, i) => { const t = selo(p.tela); return { id: `m${i}`, grupo: [CAMADA[p.camada]], ponto: true, noun: `PONTO ${i + 1}`, tag: t.toUpperCase() || undefined, kicker: `PONTO ${i + 1} · ${CAMADA[p.camada].toUpperCase()}`, title: p.evento, text: p.pergunta || p.porque, foot: p.metrica || 'Ver como medir', tela: p.tela,
        pills: [CAMADA[p.camada].toUpperCase(), ...(t ? [t.toUpperCase()] : [])], dados: ([['Gatilho', p.gatilho], ['Atributos', p.atributos], ['Métrica', p.metrica]] as [string, string | undefined][]).filter((x): x is [string, string] => !!x[1]),
        lado: <>{p.pergunta && <Bloco rotulo="PERGUNTA QUE RESPONDE">{p.pergunta}</Bloco>}{p.porque && <Bloco rotulo="POR QUE MEDIR">{p.porque}</Bloco>}</> }; }),
      apoio: apoio('m-lacunas', 'O que ainda não tem tela', m.lacunas, 'LACUNA', 'LACUNAS'),
    };
  }
  const e = r.estrategia!, hz = ([['AGORA', e.horizontes.h1], ['MÉDIO PRAZO', e.horizontes.h2], ['LONGO PRAZO', e.horizontes.h3]] as const).filter(([, t]) => t);
  return {
    itens: achado('e', 'GAP', e.gaps),
    apoio: [
      ...apoio('e-cenarios', 'O que pode dar errado', e.cenarios.map((s) => s.titulo), 'CENÁRIO', 'CENÁRIOS', <>{e.cenarios.map((s, i) => <Item key={i}><Pill>{PLAUS[s.plausibilidade].toUpperCase()}</Pill><b>{s.titulo}</b><Linha rotulo="Sinal de alerta" texto={s.sinalAlerta} /><Linha rotulo="Mitigação" texto={s.mitigacao} /></Item>)}</>),
      ...apoio('e-horizontes', 'Agora, depois e mais adiante', hz.map(([, t]) => t!), 'PRAZO', 'PRAZOS', <>{hz.map(([t, x]) => <Item key={t}><Pill>{t}</Pill><span>{x}</span></Item>)}</>),
      ...apoio('e-dicas', 'Dicas', [...e.dicas.quick, ...e.dicas.estruturantes], 'DICA', 'DICAS', <>{e.dicas.quick.length > 0 && <Bloco rotulo="GANHOS RÁPIDOS">{itens(e.dicas.quick)}</Bloco>}{e.dicas.estruturantes.length > 0 && <Bloco rotulo="ESTRUTURANTES">{itens(e.dicas.estruturantes)}</Bloco>}</>),
      ...apoio('e-provocacoes', 'Provocações', e.provocacoes, 'PERGUNTA', 'PERGUNTAS'), ...apoio('e-funciona', 'O que já funciona', e.funciona, 'ACERTO', 'ACERTOS'), ...texto('e-leituras', 'Leituras usadas', e.leituras),
    ],
  };
}

const DE: Record<string, Categoria> = { p: 'prioridades', h: 'usabilidade', m: 'metricas', e: 'estrategia' };
/** O ponto pelo id, com o nome que as pessoas leem: "Achado 1". */
export function alvoDe(r: Resultados, telas: TelaDoMaterial[], id: string): Alvo | null {
  const categoria = DE[id[0]]; if (!categoria || !rodou(r, categoria)) return null;
  const c = cartas(categoria, r, telas).itens.find((x) => x.id === id);
  return c ? { id, categoria, titulo: c.title, nome: c.noun[0] + c.noun.slice(1).toLowerCase() } : null;
}

export type AnaliseProps = ReanaliseProps & {
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; initiative: { id: string; product: string }; results: Resultados; telas: TelaDoMaterial[]; when: string; model: string;
  /** endereços: no app, /p/…/analise e /p/…/analise/[categoria] */ hrefs: { mesa: string; momento: string; parecer: string; de: (k: Categoria) => string };
};
const KEYS = Object.keys(CATEGORIAS) as Categoria[];

/** O que a reanálise mudou ou espera na categoria, para a pilha da abertura. */
function novidade(k: Categoria, rean: Reanalise) {
  const era = rean.notas?.[k], n = esperando(rean, k).length, t = tocados(rean, k).filter((id) => !['SALVO', 'FALHOU', 'REAVALIANDO'].includes(rodadaDe(rean, id)?.estado ?? '')).length;
  return [era != null ? `Nota ${era} antes da reanálise.` : t ? `${t} ${plural(t, 'ponto reavaliado', 'pontos reavaliados')}.` : '', n ? `${n} ${plural(n, 'espera', 'esperam')} a reanálise.` : ''].filter(Boolean).join(' ');
}
const AvisoEsperando = ({ n, onPedir }: { n: number; onPedir: () => void }) => <InlineNotice severity="info" role="status" action={{ label: 'Pedir a reanálise', onClick: onPedir }}>{n} {plural(n, 'ponto com contexto espera', 'pontos com contexto esperam')} a reanálise.</InlineNotice>;

/** Abertura do parecer: as categorias em pilhas, cada uma com o que a análise concluiu. */
export function ParecerClient({ user, initiative, results: r, telas, when, model, hrefs, rean, alvo, simular }: AnaliseProps) {
  const [pedido, setPedido] = useState(false);
  const faltam = esperando(rean).length;
  const [foco, setFoco] = useState<DOMRect | null>(null);
  const sup = r.rotear?.suposicoes ?? [];
  return (
    <div style={pageStyle}>
      <div style={columnStyle}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <BackLink href={hrefs.mesa} label="Mesa da iniciativa" alerts="iniciativas" />
        <section aria-label="Parecer do agente" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', overflowWrap: 'anywhere' }}>
          <span style={{ ...label(12, '0.1em'), color: 'var(--deck-agente)' }}>{initiative.product.toUpperCase()} · ANÁLISE DO AGENTE</span>
          <h1 style={{ margin: 0, fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.05 }}>Parecer da iniciativa</h1>
          <p style={{ margin: 0, maxWidth: 760, fontSize: 'var(--fs-16)', lineHeight: 1.5 }}>{leu(telas.length)} Veja o que ela concluiu e abra uma das {KEYS.filter((k) => rodou(r, k)).length} categorias.</p>
          {r.consolidar && <CoopsLink href={hrefs.momento} style={{ fontWeight: 600, fontSize: 'var(--fs-15)', minHeight: 44, display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start' }}>Ferramentas do momento {r.consolidar.momento} · {MOMENTS[r.consolidar.momento]} →</CoopsLink>}
        </section>
        <nav aria-label="Categorias da análise">
          <div style={gridStyle}>
            {KEYS.map((k) => {
              const m = CATEGORIAS[k], { pile, icon } = LOOK[k];
              if (!rodou(r, k)) return <div key={k} className="ds-pile coops-enter"><Card as="article" data-pending bg={pile.bg} aria-label={`${m.nome}: não analisada`} className=""><CardTop icon={<EcoIcon name={icon} stroke={pile.bg} />} /><CardKicker>{m.pergunta.toUpperCase()}</CardKicker><CardTitle>{m.nome}</CardTitle><CardFoot dashed lines={7}>{motivo(r, k)}</CardFoot></Card></div>;
              const [big, bigLabel] = m.numero(r, rean), nota = novidade(k, rean), texto = corte(conclusao(r, k, telas.length), nota ? 200 - nota.length : 200);
              return <DeckPile key={k} id={k} href={hrefs.de(k)} aria={`Abrir ${m.nome}. ${m.pergunta} ${nota} ${texto}`} bg={pile.bg} b1={pile.b1} b2={pile.b2}><CardTop icon={<EcoIcon name={icon} />} big={big} bigLabel={bigLabel} /><CardKicker>{m.pergunta.toUpperCase()}</CardKicker><CardTitle>{m.nome}</CardTitle><CardFoot lines={7}>{nota && <b>{nota} </b>}{texto}</CardFoot></DeckPile>;
            })}
          </div>
        </nav>
        {faltam > 0 && <AvisoEsperando n={faltam} onPedir={() => setPedido(true)} />}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-16)' }}>
          {sup.length > 0 && <Button variant="ghost" size="compact" aria-haspopup="dialog" onClick={(e) => setFoco(e.currentTarget.getBoundingClientRect())}>{sup.length} {plural(sup.length, 'suposição', 'suposições')} do agente</Button>}
          <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>Gerada em {dayLong(when)}{model ? ` · ${model === MCP_MODEL ? 'feita no Claude de quem pediu' : model}` : ''}</span>
        </div>
      </div>
      {pedido && <PedidoSheet produto={initiative.product} rean={rean} alvo={alvo} simular={simular} onVer={() => setPedido(false)} onClose={() => setPedido(false)} />}
      {foco && <Foco rean={rean} origem={foco} bg="var(--paper)" icon="insights" carta={{ id: 'sup', kicker: '', foot: '', noun: 'SUPOSIÇÕES', title: 'O que o agente supôs', corpo: <><p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.6 }}>Se alguma estiver errada, ajuste o contexto na mesa antes de analisar de novo.</p>{itens(sup)}</> }} trilha="ANÁLISE DO AGENTE" telas={telas} onClose={() => setFoco(null)} />}
    </div>
  );
}

/** Uma categoria aberta: banner com a conclusão, filtro quando há o que filtrar e as cartas. */
export function CategoriaClient({ user, initiative, results: r, telas, hrefs, categoria: k, rean, alvo, salvar, apagar, simular }: AnaliseProps & { categoria: Categoria }) {
  const m = CATEGORIAS[k], { pile, icon } = LOOK[k];
  const [filtro, setFiltro] = useState(TODOS);
  const [foco, setFoco] = useState<{ id: string; rect: DOMRect | null } | null>(null);
  const { itens: brutos, apoio } = cartas(k, r, telas);
  const todos = [...brutos.filter((c) => !descartado(rean, c.id)), ...brutos.filter((c) => descartado(rean, c.id))]; // o descartado continua à mão, no fim
  const vale = (l: Carta[]) => l.filter((c) => !descartado(rean, c.id)).length;
  const [folha, setFolha] = useState<{ tipo: 'contexto' | 'pedido'; id: string | null } | null>(null);
  const [rascunhos, setRascunhos] = useState<Record<string, string>>({});
  const grupos = k === 'usabilidade' ? telas.map((_, i) => `Tela ${i + 1}`) : k === 'metricas' ? Object.values(CAMADA) : [];
  const filtros = grupos.map((g) => ({ g, n: vale(todos.filter((c) => c.grupo?.includes(g))) })).filter((x) => x.n > 0);
  const comContexto = todos.filter((c) => rean.pontos[c.id]), faltam = esperando(rean, k).length;
  const on = filtro === CONTEXTO && comContexto.length ? CONTEXTO : filtros.some((f) => f.g === filtro) ? filtro : TODOS;
  const vistos = on === TODOS ? todos : on === CONTEXTO ? comContexto : todos.filter((c) => c.grupo?.includes(on));
  const inteira = conclusao(r, k, telas.length), curta = corte(inteira, 260);
  const mudouConclusao = rean.conclusoes?.[k];
  const leitura: Carta = { id: 'conclusao', kicker: '', foot: '', noun: 'CONCLUSÃO', title: 'A conclusão inteira', corpo: <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{inteira}</p>, lado: mudouConclusao && <Bloco rotulo={`AJUSTADA PELA REANÁLISE DO ${mudouConclusao.de.toUpperCase()}`}>{`Antes: ${mudouConclusao.antes}`}</Bloco> };
  const ordem = vistos.some((c) => c.id === foco?.id) ? vistos : apoio;
  const cur = foco && (foco.id === 'conclusao' ? leitura : [...todos, ...apoio].find((c) => c.id === foco.id));
  const el = (id: string) => document.querySelector<HTMLElement>(`[data-card-id="${id}"]`);
  // a folha abre no lugar da carta, como em Editar carta no Ecossistema, e a carta volta quando ela fecha
  const abrirFolha = (tipo: 'contexto' | 'pedido', id: string | null) => { setFoco(null); setFolha({ tipo, id }); };
  const fecharFolha = (volta = folha?.id) => { setFolha(null); if (volta) window.setTimeout(() => setFoco({ id: volta, rect: el(volta)?.getBoundingClientRect() ?? null })); };
  const pendente = (id: string) => { const x = rodadaDe(rean, id); return x?.estado === 'SALVO' || x?.estado === 'FALHOU' ? x : null; };
  const etiquetas = (c: Carta) => { const e = etiqueta(rean, c.id); return c.tag || e ? <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--sp-6)', minWidth: 0 }}>{[c.tag, e].map((t, i) => t && <span key={t} style={{ ...label(11), fontWeight: 700, border: `1.5px ${i ? 'solid' : 'dashed'} currentColor`, borderRadius: 'var(--r-pill)', padding: '3px 8px', textAlign: 'right', overflowWrap: 'anywhere', background: i && !descartado(rean, c.id) ? 'var(--ink-900)' : undefined, color: i && !descartado(rean, c.id) ? 'var(--paper)' : undefined }}>{t}</span>)}</span> : null; };
  const grade = (l: Carta[]) => (
    <div style={gridStyle}>{l.map((c) => (
      <Card key={c.id} data-card-id={c.id} className="coops-card coops-enter" bg={pile.bg} data-pending={descartado(rean, c.id) || undefined} aria-haspopup="dialog" aria-label={`Abrir ${c.kicker.toLowerCase()}: ${c.title}${etiqueta(rean, c.id) ? `. ${etiqueta(rean, c.id)!.toLowerCase()}` : ''}`} onClick={(e: MouseEvent<HTMLElement>) => setFoco({ id: c.id, rect: e.currentTarget.getBoundingClientRect() })}>
        <CardTop icon={<EcoIcon name={c.icon ?? icon} {...(descartado(rean, c.id) ? { stroke: pile.bg } : {})} />} big={c.big} bigLabel={c.bigLabel}>{etiquetas(c)}</CardTop>
        <CardKicker>{c.kicker}</CardKicker>
        <CardTitle lines={c.text ? 3 : 6}>{c.title}</CardTitle>
        {c.text && <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45, flex: 'none', ...clamp(c.title.length > 60 ? 2 : 3) }}>{c.text}</span>}
        <CardFoot lines={1} dashed={descartado(rean, c.id)}>{resumoDoEstado(rean, c.id) ? <b>{resumoDoEstado(rean, c.id)}</b> : c.foot}</CardFoot>
      </Card>))}</div>
  );
  return (
    <div style={pageStyle}>
      <div style={columnStyle}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner back={{ href: hrefs.parecer, label: 'Parecer da iniciativa' }} bg={pile.bg} kicker={m.pergunta.toUpperCase()} title={m.nome} desc={curta} icon={<EcoIcon name={icon} size={84} />} layers={2}
          stats={m.stats(r, VEREDITO, rean)} cta={curta === inteira.trim() && !mudouConclusao ? null : { label: 'Ler a conclusão inteira', onClick: () => setFoco({ id: 'conclusao', rect: document.activeElement?.getBoundingClientRect() ?? null }) }} />
        <div role="tablist" aria-label="Categorias da análise" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {KEYS.filter((x) => rodou(r, x)).map((x) => <FilterPill key={x} href={hrefs.de(x)} on={x === k}><span aria-hidden="true" style={{ width: 14, height: 14, boxSizing: 'border-box', borderRadius: 'var(--r-4)', border: '1.5px solid var(--ink-900)', background: LOOK[x].pile.bg }} />{CATEGORIAS[x].nome}</FilterPill>)}
        </div>
        {(filtros.length > 1 || comContexto.length > 0) && <div role="group" aria-label="Filtrar cartas" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {[{ g: TODOS, n: vale(todos) }, ...(filtros.length > 1 ? filtros : []), ...(comContexto.length ? [{ g: CONTEXTO, n: comContexto.length }] : [])].map(({ g, n }) => <FilterPill key={g} as="toggle" on={g === on} onClick={() => setFiltro(g)}>{g} · {n}</FilterPill>)}
        </div>}
        {faltam > 0 && <AvisoEsperando n={faltam} onPedir={() => abrirFolha('pedido', null)} />}
        {vistos.length > 0 && grade(vistos)}
        {on === TODOS && apoio.length > 0 && <section aria-labelledby="an-apoio" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)' }}><SectionHead id="an-apoio" title="Para a conversa" hint="O que levar para o time" />{grade(apoio)}</section>}
      </div>
      {folha?.tipo === 'contexto' && folha.id && alvo(folha.id) && <ContextoSheet alvo={alvo(folha.id)!} atual={pendente(folha.id)?.contexto} texto={rascunhos[folha.id] ?? pendente(folha.id)?.contexto ?? ''} onTexto={(t) => setRascunhos({ ...rascunhos, [folha.id!]: t })} onClose={() => fecharFolha()}
        onSalvar={() => { const id = folha.id!; salvar(id, (rascunhos[id] ?? pendente(id)?.contexto ?? '').trim()); setRascunhos(({ [id]: _, ...resto }) => resto); fecharFolha(); }} onApagar={() => { const id = folha.id!; apagar(id); setRascunhos(({ [id]: _, ...resto }) => resto); fecharFolha(); }} />}
      {folha?.tipo === 'pedido' && <PedidoSheet produto={initiative.product} rean={rean} alvo={alvo} simular={simular} onClose={() => fecharFolha()} onVer={() => { if (folha.id) fecharFolha(); else { setFolha(null); setFiltro(CONTEXTO); } }} />}
      {cur && foco && <Foco rean={rean} conta={vale(ordem)} acao={cur.ponto && !rean.encerrada ? (x) => abrirFolha(x, cur.id) : undefined} origem={foco.rect} bg={pile.bg} icon={cur.icon ?? icon} carta={cur} trilha={m.nome.toUpperCase()} telas={telas} ordem={foco.id === 'conclusao' ? undefined : ordem.map((c) => c.id)} onHop={(id) => setFoco({ id, rect: el(id)?.getBoundingClientRect() ?? null })}
        onClose={() => { const volta = el(foco.id); setFoco(null); window.setTimeout(() => volta?.focus({ preventScroll: true })); }} />}
    </div>
  );
}

/** Carta em foco, no arranjo da carta do Ecossistema (EcoFocus.tsx): topo, título com pílulas, dados, blocos e a passagem entre as cartas. */
function Foco({ rean, conta = 0, acao, origem, bg, icon, carta: c, trilha, telas, ordem = [], onHop, onClose }: { rean: Reanalise; /** quantas contam na passagem; as descartadas vêm depois */ conta?: number; /** dar contexto ou pedir a reanálise */ acao?: (tipo: 'contexto' | 'pedido') => void; origem: DOMRect | null; bg: string; icon: EcoIconName; carta: Carta; trilha: string; telas: TelaDoMaterial[]; ordem?: string[]; onHop?: (id: string) => void; onClose: () => void }) {
  const pos = ordem.indexOf(c.id), hop = (d: number) => { const id = ordem[(pos + d + ordem.length) % ordem.length]; if (pos >= 0 && id !== c.id) onHop?.(id); };
  const hopRef = useRef(hop); hopRef.current = hop;
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') hopRef.current(-1); if (e.key === 'ArrowRight') hopRef.current(1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = document.querySelector<HTMLElement>('.coops-focus');
    if (!el) return;
    el.scrollTop = 0;
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }, [c.id]);
  const close = () => { const ov = document.querySelector<HTMLButtonElement>('button.coops-overlay'); if (ov) ov.click(); else onClose(); };
  const n = telasDe(c.tela, telas.length)[0], tela = n ? telas[n - 1] : null;
  // setas no topo, ao lado do Fechar: o botão do calendário (DateCalendar.tsx), com o raio do X. A passagem dá a volta: da última carta vai para a primeira, então as duas setas estão sempre ali.
  const seta = (d: -1 | 1) => <button type="button" className="tw-calnav" aria-label={d < 0 ? 'Carta anterior' : 'Próxima carta'} onClick={() => hop(d)} style={{ width: 44, height: 44, flex: 'none', borderRadius: 'var(--r-14)', border: '1.5px solid var(--ink-900)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ink-900)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} /></svg></button>;
  const fora = descartado(rean, c.id), x = rodadaDe(rean, c.id), espera = x?.estado === 'SALVO' || x?.estado === 'FALHOU', selos = [...(c.pills ?? []), ...(etiqueta(rean, c.id) ? [etiqueta(rean, c.id)!] : [])];
  return (
    <FocusCard origin={origem} bg={bg} ariaLabel={c.title} width={760} extraClass="coops-icdemo" onClose={onClose}>
      <div key={c.id} className="coops-fx-body eco-fx" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)', overflowWrap: 'anywhere' }}>
        <div className="eco-fx-top">
          <EcoIcon name={icon} size={44} />
          <span role="status" style={{ ...label(11, '0'), flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><b>{c.noun}</b>{ordem.length > 1 && !fora && <span>{pos + 1} DE {conta}</span>}</span>
          {ordem.length > 1 && <span style={{ display: 'flex', gap: 'var(--sp-4)' }}>{seta(-1)}{seta(1)}</span>}
          <FocusClose onClick={close} />
        </div>
        <div className="eco-fx-hero">
          <div className="eco-fx-t">
            <h2 style={{ margin: 0, fontSize: c.title.length > 90 ? 'var(--fs-22)' : 'clamp(22px, 5vw, 34px)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1 }}>{c.title}</h2>
            {selos.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>{selos.map((t, i) => <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)', ...label(11), borderRadius: 'var(--r-pill)', padding: '6px 12px', background: !i ? 'var(--ink-900)' : 'color-mix(in srgb, var(--paper) 60%, transparent)', color: !i ? 'var(--paper)' : 'var(--ink-900)', border: '1.5px solid var(--ink-900)' }}><span aria-hidden="true" style={{ flex: 'none', width: 8, height: 8, borderRadius: '50%', background: 'currentColor' }} />{t}</span>)}</div>}
            {!!c.dados?.length && <dl className="eco-fx-dados">{c.dados.map(([a, v]) => <div key={a}><dt>{a}</dt><dd>{v}</dd></div>)}</dl>}
            <UltimaRodada r={rean} id={c.id} />
            {c.lado}
          </div>
          {tela && <div className="eco-fx-v">
            {tela.src && <img src={tela.src} alt={`Tela ${n}: ${tela.nome}`} style={{ display: 'block', alignSelf: 'flex-start', maxWidth: '100%', maxHeight: 320, boxSizing: 'border-box', borderRadius: 'var(--r-12)', border: '1.5px solid var(--ink-900)' }} />}
            <span style={{ fontSize: 'var(--fs-13)' }}>{tela.src ? `Tela ${n} · ${tela.nome}` : `Tela ${n} · imagem removida da mesa`}</span>
          </div>}
        </div>
        {c.corpo}
        <RodadasAnteriores r={rean} id={c.id} />
      </div>
      {/* barra de uma ação só, de ponta a ponta da carta, com o fio que a separa do texto */}
      {acao && <div className="coops-fx-foot" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)', margin: '0 calc(-1 * var(--sp-28))', padding: 'var(--sp-12) var(--sp-28) 0', borderTop: '1.5px solid color-mix(in srgb, var(--ink-900) 25%, transparent)' }}>
        {espera && <Button size="md" onClick={() => acao('pedido')}>{x.estado === 'FALHOU' ? 'Pedir de novo' : 'Pedir a reanálise'}</Button>}
        {espera && x.meu && <Button variant="outline" size="md" onClick={() => acao('contexto')}>Editar</Button>}
        {x?.estado === 'REAVALIANDO' && <Button variant="outline" size="md" className="eco-fx-edit" onClick={() => acao('pedido')}>Acompanhar a reanálise</Button>}
        {!espera && x?.estado !== 'REAVALIANDO' && <Button variant="outline" size="md" className="eco-fx-edit" onClick={() => acao('contexto')}>{x ? 'Ainda discorda? Dê mais contexto' : 'Discorda? Dê mais contexto'}</Button>}
      </div>}
    </FocusCard>
  );
}
