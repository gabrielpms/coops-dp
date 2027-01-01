'use client';
import { EmptyBox } from '@/components/ds/EmptyState';
import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { BackLink } from '@/components/ds/BackLink';
import { AdminCard } from '@/components/admin/AdminBanner';
import { IconBars, IconBino, IconCycle, IconDeck } from '@/components/ds/icons/AdminIcons';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { OpenDetail } from '@/components/ds/OpenDetail';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { label } from '@/components/ds/tokens';
import { MOMENTS } from '@/lib/tools';
import { dayLong } from '@/lib/format';
import type { Frente, Resultados } from '@/lib/agent/schemas';

type Key = 'resumo' | 'heuristica' | 'metricas' | 'estrategia' | 'suposicoes';
const SEV: Record<string, [string, string]> = { CRITICO: ['CRÍTICO', 'var(--deck-jornada)'], ALTO: ['ALTO', 'var(--deck-skills)'], MEDIO: ['MÉDIO', 'var(--paper)'], BAIXO: ['BAIXO', 'var(--deck-agente)'] };
const LVL: Record<string, string> = { ALTO: 'Alto', MEDIO: 'Médio', BAIXO: 'Baixo' };
const FRENTE: Record<string, string> = { heuristica: 'Heurística', metricas: 'Métricas', estrategia: 'Estratégia' };
const CAMADA: Record<string, string> = { NEGOCIO: 'Negócio', PRODUTO: 'Produto', EXPERIENCIA: 'Experiência' };
const PLAUS: Record<string, string> = { PROVAVEL: 'Provável', PLAUSIVEL: 'Plausível', POSSIVEL: 'Possível', SURPRESA: 'Surpresa' };
const OWNER: Record<string, string> = { DESIGN: 'Design', PRODUTO: 'Produto', DADOS: 'Dados', ENGENHARIA: 'Engenharia', NEGOCIO: 'Negócio', ATENDIMENTO: 'Atendimento', COMPLIANCE: 'Compliance' };
const TIPO: Record<string, string> = { DECISAO: 'DECISÃO DO TIME', LACUNA: 'LACUNA DE DESIGN' };
/** Análise sem telas: o Claude às vezes escreve "Sem tela" no campo, e isso não vira selo. */
const SEM_TELA = /^(sem telas?|nenhuma( tela)?|n[ãa]o se aplica|n\/?a|[-–—])\.?$/i;
const MCP_MODEL = 'claude (usuário)';
// Texto do agente: mantém as quebras de linha e quebra palavra longa em vez de vazar.
const PROSE = { whiteSpace: 'pre-line', overflowWrap: 'anywhere' } as const;

const Pill = ({ children, bg = 'transparent', fg = 'var(--ink-900)' }: { children: ReactNode; bg?: string; fg?: string }) => <span style={{ ...label(11, '0.06em'), background: bg, color: fg, border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-12)', padding: '2px 8px', display: 'inline-block', alignSelf: 'flex-start', maxWidth: '100%', boxSizing: 'border-box' }}>{children}</span>;
const Sec = ({ title, children }: { title: string; children: ReactNode }) => <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}><span style={label(11, '0.08em')}>{title}</span>{children}</section>;
const Item = ({ children }: { children: ReactNode }) => <div style={{ borderRadius: 'var(--r-12)', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', border: '1.5px solid var(--ink-900)', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{children}</div>;
const Tela = ({ nome }: { nome?: string }) => (nome?.trim() && !SEM_TELA.test(nome.trim()) ? <Pill>{nome.toUpperCase()}</Pill> : null);
const Linha = ({ rotulo, texto }: { rotulo: string; texto?: string }) => (texto ? <span><b>{rotulo}: </b>{texto}</span> : null);
const Pills = ({ children }: { children: ReactNode }) => <span style={{ display: 'flex', gap: 'var(--sp-6)', flexWrap: 'wrap', alignItems: 'center' }}>{children}</span>;
const Lista = ({ title, items }: { title: string; items?: string[] }) => (items?.length ? <Sec title={title}><Bullets items={items} /></Sec> : null);
const Bullets = ({ items }: { items: string[] }) => <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{items.map((t, i) => <li key={i}>{t}</li>)}</ul>;

export function AnaliseClient({ user, projectId, initiative, results, when, model }: {
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; projectId: string; initiative: { id: string; product: string }; results: Resultados; when: string; model: string;
}) {
  const [focus, setFocus] = useState<{ key: Key; rect: DOMRect | null } | null>(null);
  const lastEl = useRef<HTMLElement | null>(null);
  const c = results.consolidar, h = results.heuristica, m = results.metricas, e = results.estrategia, guesses = results.rotear?.suposicoes ?? [];
  const open = (key: Key) => (ev: MouseEvent<HTMLElement>) => { lastEl.current = ev.currentTarget; setFocus({ key, rect: ev.currentTarget.getBoundingClientRect() }); };
  const close = () => { setFocus(null); lastEl.current?.focus({ preventScroll: true }); };
  const back = `/p/${projectId}/iniciativas/${initiative.id}/mesa`;
  const empty = (txt: string) => <EmptyBox card>{txt}</EmptyBox>;
  // pareceres antigos não têm o motivo, e o roteamento também pode ter preferido não pedir a frente
  const missed = (key: Frente, name: string) => {
    const why = results.skipped?.[key];
    return empty(`${name} · ${why === 'DESLIGADA' ? 'Não analisada: a frente estava desligada em Integrações, pelo manager do projeto.' : why === 'SEM_TELAS' ? 'Não analisada: não havia telas que o Claude conseguisse abrir.' : 'Não fez parte desta análise.'}`);
  };

  const body: Record<Key, { bg: string; title: string; kicker: string; node: ReactNode }> = {
    resumo: { bg: 'var(--lilac-300)', title: 'Resumo e prioridades', kicker: 'RESUMO', node: c && (<>
      <p style={{ margin: 0, fontSize: 'var(--fs-15)', lineHeight: 1.5 }}>{c.resumo}</p>
      {c.maiorRisco && <Sec title="MAIOR RISCO"><span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{c.maiorRisco}</span></Sec>}
      {c.recomendacao && <Sec title="RECOMENDAÇÃO PRINCIPAL"><span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{c.recomendacao}</span></Sec>}
      {c.prioridades.length > 0 && <Sec title="PRIORIDADES CRUZADAS">{c.prioridades.map((p, i) => <Item key={i}><b>{p.item}</b><Pills>{TIPO[p.tipo] && <Pill bg="var(--paper)">{TIPO[p.tipo]}</Pill>}{p.frentes.map((f) => <Pill key={f}>{FRENTE[f]}</Pill>)}<Pill bg="var(--ink-900)" fg="var(--paper)">IMPACTO {LVL[p.impacto].toUpperCase()}</Pill><Pill>ESFORÇO {LVL[p.esforco].toUpperCase()}</Pill><Tela nome={p.tela} /></Pills></Item>)}</Sec>}
      {c.proximosPassos.length > 0 && <Sec title="PRÓXIMOS PASSOS">{c.proximosPassos.map((p, i) => <Item key={i}><span>{p.acao}</span><span><Pill>{(OWNER[p.dono] ?? p.dono).toUpperCase()}</Pill></span></Item>)}</Sec>}
    </>) },
    heuristica: { bg: 'var(--deck-skills)', title: 'Heurística de usabilidade', kicker: 'HEURÍSTICA', node: h && (<>
      <Sec title={`SCORE ${h.score}/100`}><span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.5 }}>{h.resumo}</span></Sec>
      <Lista title="O QUE JÁ FUNCIONA" items={h.funciona} />
      <Sec title={`ACHADOS · ${h.achados.length}`}>{h.achados.map((a, i) => <Item key={i}><Pills><Pill bg={SEV[a.severidade][1]}>{SEV[a.severidade][0]}</Pill><Tela nome={a.tela} /></Pills><b>{i + 1} · {a.titulo}</b><span>{a.descricao}</span><Linha rotulo="Recomendação" texto={a.recomendacao} /><Linha rotulo="Princípio" texto={a.principio} /></Item>)}</Sec>
      <Lista title="PERGUNTAS PARA O TIME" items={h.perguntas} />
    </>) },
    metricas: { bg: 'var(--deck-agente)', title: 'Métricas e tagueamento', kicker: 'MÉTRICAS', node: m && (<>
      <Sec title={m.confirmada ? 'CORE ACTION' : 'CORE ACTION · A CONFIRMAR'}><span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.5 }}>{m.coreAction}</span></Sec>
      {(['NEGOCIO', 'PRODUTO', 'EXPERIENCIA'] as const).map((k) => { const l = m.pontos.filter((p) => p.camada === k); return l.length ? <Sec key={k} title={`CAMADA ${CAMADA[k].toUpperCase()} · ${l.length}`}>{l.map((p, i) => <Item key={i}><Tela nome={p.tela} /><b>{p.evento}</b>{p.porque && <span>{p.porque}</span>}<Linha rotulo="Pergunta" texto={p.pergunta} /><Linha rotulo="Gatilho" texto={p.gatilho} /><Linha rotulo="Atributos" texto={p.atributos} /><Linha rotulo="Métrica" texto={p.metrica} /></Item>)}</Sec> : null; })}
      <Lista title="LACUNAS DE DESIGN" items={m.lacunas} />
    </>) },
    estrategia: { bg: 'var(--deck-brain)', title: 'Leitura estratégica', kicker: 'ESTRATÉGIA', node: e && (<>
      <Sec title={`MATURIDADE ${e.score}/100 · PROBLEMA ${e.problema.veredito}`}><span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.5 }}>{e.problema.justificativa}</span></Sec>
      <Lista title="O QUE JÁ FUNCIONA" items={e.funciona} />
      {e.gaps.length > 0 && <Sec title="GAPS DA SOLUÇÃO">{e.gaps.map((g, i) => <Item key={i}><Pills><Pill bg={SEV[g.severidade][1]}>{SEV[g.severidade][0]}</Pill><Tela nome={g.tela} /></Pills><b>{i + 1} · {g.titulo}</b><span>{g.descricao}</span><Linha rotulo="Recomendação" texto={g.recomendacao} /><Linha rotulo="Fonte" texto={g.fonte} /></Item>)}</Sec>}
      {e.cenarios.length > 0 && <Sec title="CENÁRIOS NEGATIVOS">{e.cenarios.map((s, i) => <Item key={i}><span><Pill>{PLAUS[s.plausibilidade].toUpperCase()}</Pill></span><b>{s.titulo}</b><Linha rotulo="Sinal de alerta" texto={s.sinalAlerta} /><Linha rotulo="Mitigação" texto={s.mitigacao} /></Item>)}</Sec>}
      {(e.horizontes.h1 || e.horizontes.h2 || e.horizontes.h3) && <Sec title="HORIZONTES">{([['H1 · AGORA', e.horizontes.h1], ['H2 · MÉDIO PRAZO', e.horizontes.h2], ['H3 · LONGO PRAZO', e.horizontes.h3]] as const).filter(([, t]) => t).map(([k, t]) => <Item key={k}><b>{k}</b><span>{t}</span></Item>)}</Sec>}
      {(e.dicas.quick.length > 0 || e.dicas.estruturantes.length > 0) && <Sec title="DICAS">{e.dicas.quick.length > 0 && <><b style={{ fontSize: 'var(--fs-13)' }}>Quick wins</b><Bullets items={e.dicas.quick} /></>}{e.dicas.estruturantes.length > 0 && <><b style={{ fontSize: 'var(--fs-13)' }}>Estruturantes</b><Bullets items={e.dicas.estruturantes} /></>}</Sec>}
      <Lista title="PROVOCAÇÕES" items={e.provocacoes} />
      {e.leituras && <Sec title="LEITURAS"><span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{e.leituras}</span></Sec>}
    </>) },
    suposicoes: { bg: 'var(--paper)', title: 'Suposições do agente', kicker: 'SUPOSIÇÕES', node: <>
      <p style={{ margin: 0, fontSize: 'var(--fs-15)', lineHeight: 1.5 }}>Onde o contexto não dizia, o agente supôs. O parecer vale se as suposições valerem.</p>
      <ol className="ds-detail-list">{guesses.map((t, i) => <li key={i}><b>{i + 1}</b><span>{t}</span></li>)}</ol>
      <CoopsLink href={back} style={{ color: 'var(--ink-900)', fontWeight: 600, fontSize: 'var(--fs-15)', minHeight: 44, display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start' }}>Ver o contexto na mesa →</CoopsLink>
    </> },
  };
  const cur = focus ? body[focus.key] : null;

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <BackLink href={back} label="Mesa da iniciativa" alerts="iniciativas" />
        <section aria-label="Parecer do agente" style={{ ...PROSE, display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
          <span style={{ ...label(12, '0.1em'), color: 'var(--deck-agente)' }}>{initiative.product.toUpperCase()} · ANÁLISE DO AGENTE</span>
          <h1 style={{ margin: 0, fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.05 }}>Parecer da iniciativa</h1>
          {c && <p style={{ margin: 0, maxWidth: 760, fontSize: 'var(--fs-16)', lineHeight: 1.5 }}>{c.resumo}</p>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
            {c?.scoreUsabilidade != null && <span style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--ink-900)', background: 'var(--deck-skills)', borderRadius: 'var(--r-pill)', padding: '8px 14px' }}>Usabilidade {c.scoreUsabilidade}/100</span>}
            {c?.scoreEstrategico != null && <span style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--ink-900)', background: 'var(--deck-brain)', borderRadius: 'var(--r-pill)', padding: '8px 14px' }}>Maturidade estratégica {c.scoreEstrategico}/100</span>}
            {c && <span style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--ink-900)', background: 'var(--deck-agente)', borderRadius: 'var(--r-pill)', padding: '8px 14px' }}>Momento {c.momento} · {MOMENTS[c.momento]}</span>}
            {guesses.length > 0 && <OpenDetail look="tag" onClick={open('suposicoes')}>Suposições do agente · {guesses.length}</OpenDetail>}
          </div>
          {c?.coreAction && <div style={{ maxWidth: 760, borderRadius: 'var(--r-14)', border: '1.5px solid var(--ink-400)', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><span style={{ ...label(11, '0.08em'), color: 'var(--ink-300)' }}>CORE ACTION</span><span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.45 }}>{c.coreAction}</span></div>}
          <div style={{ display: 'flex', gap: 'var(--sp-16)', flexWrap: 'wrap', alignItems: 'center' }}>
            <CoopsLink href={`/p/${projectId}/iniciativas/${initiative.id}/momento`} style={{ fontWeight: 600, fontSize: 'var(--fs-15)', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>Ver ferramentas do momento →</CoopsLink>
            <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>Gerada em {dayLong(when)}{model ? ` · ${model === MCP_MODEL ? 'feita no Claude de quem pediu' : model}` : ''}</span>
          </div>
        </section>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          {c && <AdminCard bg="var(--lilac-300)" icon={<IconDeck bg="var(--lilac-300)" />} big={String(c.prioridades.length).padStart(2, '0')} bigLabel={c.prioridades.length === 1 ? 'PRIORIDADE' : 'PRIORIDADES'} kicker="PARECER" title="Resumo e prioridades" foot={c.recomendacao || c.maiorRisco || 'Próximos passos e maior risco'} aria="Abrir o resumo e as prioridades" onClick={open('resumo')} />}
          {h ? <AdminCard bg="var(--deck-skills)" icon={<IconBino bg="var(--deck-skills)" />} big={String(h.score)} bigLabel="SCORE" kicker="HEURÍSTICA" title="Usabilidade" foot={`${h.achados.length} ${h.achados.length === 1 ? 'achado' : 'achados'} · ${h.resumo}`} aria="Abrir a heurística de usabilidade" onClick={open('heuristica')} /> : missed('heuristica', 'Heurística')}
          {m ? <AdminCard bg="var(--deck-agente)" icon={<IconBars />} big={String(m.pontos.length).padStart(2, '0')} bigLabel="PONTOS" kicker="MÉTRICAS" title="Tagueamento" foot={`Core action: ${m.coreAction}`} aria="Abrir as métricas e o tagueamento" onClick={open('metricas')} /> : missed('metricas', 'Métricas')}
          {e ? <AdminCard bg="var(--deck-brain)" icon={<IconCycle bg="var(--deck-brain)" />} big={String(e.score)} bigLabel="MATURIDADE" kicker="ESTRATÉGIA" title="Leitura estratégica" foot={`Problema ${e.problema.veredito.toLowerCase()} · ${e.problema.justificativa}`} aria="Abrir a leitura estratégica" onClick={open('estrategia')} /> : missed('estrategia', 'Estratégia')}
        </div>
      </div>
      {cur && focus && (
        <FocusCard origin={focus.rect} bg={cur.bg} ariaLabel={cur.title} onClose={close}>{(shut) => (
          <div className="coops-fx-body" style={{ ...PROSE, display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', padding: 'var(--sp-20)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-12)' }}>
              <span style={label(11, '0.08em')}>ANÁLISE DO AGENTE › {cur.kicker}</span>
              <FocusClose onClick={shut} />
            </div>
            <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{cur.title}</h2>
            {cur.node}
          </div>)}
        </FocusCard>
      )}
    </div>
  );
}
