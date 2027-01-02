import type { ReactNode } from 'react';
import type { EcoIconName } from '@/components/ds/icons/EcosystemIcons';
import { label } from '@/components/ds/tokens';
import { ECO_PILE } from '@/components/ecosystem/meta';
import type { Resultados } from '@/lib/agent/schemas';
import { pad2, plural } from '@/lib/format';
import { CATEGORIA_DE, type Categoria, type Reanalise, type TelaDoMaterial } from '@/lib/reanalysis';
import { descartado, type Alvo } from './estado';
import { daTela, lista, ordenadas, porGravidade, rodou, selo, telasDe, totalDe } from './textos';

// As cartas de cada categoria do parecer: o que aparece na grade e, aberto, na carta em foco (ParecerFocus).
/** Cores e ícone de cada categoria. */
export const LOOK: Record<Categoria, { pile: (typeof ECO_PILE)[keyof typeof ECO_PILE]; icon: EcoIconName }> = {
  prioridades: { pile: ECO_PILE.lilas, icon: 'k-check' }, usabilidade: { pile: ECO_PILE.amarelo, icon: 'k-eye' },
  metricas: { pile: ECO_PILE.menta, icon: 'indicadores' }, estrategia: { pile: ECO_PILE.rosa, icon: 'k-route' },
};
const SEV: Record<string, string> = { CRITICO: 'GRAVIDADE CRÍTICA', ALTO: 'GRAVIDADE ALTA', MEDIO: 'GRAVIDADE MÉDIA', BAIXO: 'GRAVIDADE BAIXA' };
const LVL: Record<string, string> = { ALTO: 'Alto', MEDIO: 'Médio', BAIXO: 'Baixo' };
const CAMADA: Record<string, string> = { NEGOCIO: 'Negócio', PRODUTO: 'Produto', EXPERIENCIA: 'Experiência' };
const PLAUS: Record<string, string> = { PROVAVEL: 'Provável', PLAUSIVEL: 'Plausível', POSSIVEL: 'Possível', SURPRESA: 'Surpresa' };
const OWNER: Record<string, string> = { DESIGN: 'Design', PRODUTO: 'Produto', DADOS: 'Dados', ENGENHARIA: 'Engenharia', NEGOCIO: 'Negócio', ATENDIMENTO: 'Atendimento', COMPLIANCE: 'Compliance' };
const TIPO: Record<string, string> = { DECISAO: 'DECISÃO DO TIME', LACUNA: 'LACUNA DE DESIGN', CORRECAO: 'CORREÇÃO' };
export const VEREDITO: Record<string, string> = { CLARO: 'problema claro', PARCIAL: 'problema claro em parte', AUSENTE: 'problema não descrito' };
/** O rótulo das cartas de apoio. */
const APOIO: Record<string, string> = { acao: 'O QUE A PESSOA PRECISA FAZER', passos: 'QUEM FAZ O QUÊ', recomendacao: 'O QUE O AGENTE SUGERE', risco: 'O QUE OBSERVAR', 'h-funciona': 'O QUE MANTER', 'h-perguntas': 'O QUE FALTA SABER', 'm-lacunas': 'O QUE FALTA DESENHAR', 'e-cenarios': 'CENÁRIOS DE RISCO', 'e-horizontes': 'HORIZONTES', 'e-dicas': 'O QUE FAZER', 'e-provocacoes': 'O QUE DISCUTIR', 'e-funciona': 'O QUE MANTER', 'e-leituras': 'DE ONDE VEIO' };

// Selos e itens de lista dentro da carta em foco.
const Pill = ({ children }: { children: ReactNode }) => <span style={{ ...label(11, '0.06em'), color: 'var(--ink-900)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-12)', padding: '2px 8px', display: 'inline-block', alignSelf: 'flex-start', maxWidth: '100%', boxSizing: 'border-box' }}>{children}</span>;
const Item = ({ children }: { children: ReactNode }) => <div style={{ borderRadius: 'var(--r-12)', background: 'color-mix(in srgb, var(--paper) 60%, transparent)', border: '1.5px solid var(--ink-900)', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{children}</div>;
const Linha = ({ rotulo, texto }: { rotulo: string; texto?: string }) => (texto ? <span><b>{rotulo}: </b>{texto}</span> : null);
const Pills = ({ children }: { children: ReactNode }) => <span style={{ display: 'flex', gap: 'var(--sp-6)', flexWrap: 'wrap', alignItems: 'center' }}>{children}</span>;
// Os blocos da carta em foco do Ecossistema (EcoFocus.tsx): rótulo, texto e fio em cima.
export const Bloco = ({ rotulo, children }: { rotulo: string; children: ReactNode }) => (children ? <div className="eco-fx-desc"><span style={label(11, '0')}>{rotulo}</span>{typeof children === 'string' ? <Texto>{children}</Texto> : children}</div> : null);

export const Texto = ({ children }: { children: string }) => <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{children}</p>;

/** O que a carta mostra na grade e, aberta, na carta em foco. */
export type Carta = {
  id: string; grupo?: string[]; kicker: string; title: string; text?: string; foot: string; tag?: string; big?: string; bigLabel?: string;
  noun: string; /** pode receber contexto */ ponto?: boolean; pills?: string[]; dados?: [string, string][]; tela?: string; /** ao lado da imagem da tela */ lado?: ReactNode; /** embaixo, na largura toda */ corpo?: ReactNode; icon?: EcoIconName;
};
export const itens = (l: string[]) => <>{l.map((t, i) => <Item key={i}>{t}</Item>)}</>;

export function cartas(k: Categoria, r: Resultados, telas: TelaDoMaterial[] | null, rean: Reanalise): { itens: Carta[]; apoio: Carta[] } {
  const n = totalDe(telas);
  const apoio = (id: string, title: string, l: string[] | undefined, um: string, varios: string, corpo?: ReactNode): Carta[] => (l?.length ? [{ id, icon: 'k-talk', kicker: APOIO[id], title, text: l[0], foot: 'Ver a lista', big: pad2(l.length), bigLabel: plural(l.length, um, varios), noun: 'CONVERSA', corpo: corpo ?? itens(l) }] : []);
  const texto = (id: string, title: string, t?: string): Carta[] => (t ? [{ id, icon: 'k-talk', kicker: APOIO[id], title, text: t, foot: 'Ler inteiro', noun: 'CONVERSA', corpo: <Texto>{t}</Texto> }] : []);
  const achado = (pre: string, noun: string, l: { tela: string; titulo: string; severidade: string; descricao: string; recomendacao: string; principio?: string; fonte?: string }[]): Carta[] => porGravidade(l.map((a, i) => ({ ...a, i }))).map((a) => {
    const t = selo(a.tela);
    return { id: pre + a.i, grupo: telasDe(a.tela, n).map((x) => `Tela ${x}`), ponto: true, noun: `${noun} ${a.i + 1}`, tag: SEV[a.severidade], kicker: `${noun} ${a.i + 1}${t ? ` · ${t.toUpperCase()}` : ''}`, title: a.titulo, text: a.descricao, foot: a.principio || a.fonte || 'Ver a recomendação', tela: a.tela,
      pills: [SEV[a.severidade], ...(t ? [t.toUpperCase()] : [])], dados: [...(a.principio ? [['Princípio', a.principio] as [string, string]] : []), ...(a.fonte ? [['Fonte', a.fonte] as [string, string]] : [])],
      lado: <><Bloco rotulo="O QUE ACONTECE">{a.descricao}</Bloco><Bloco rotulo="RECOMENDAÇÃO">{a.recomendacao}</Bloco></> };
  });
  if (k === 'prioridades') {
    const c = r.consolidar!, passos = c.proximosPassos ?? [];
    const ps = ordenadas(c.prioridades);
    return {
      itens: ps.map((p) => {
        const i = c.prioridades.indexOf(p), t = selo(p.tela), ns = telasDe(p.tela, n), d = daTela(r, ns, n, p.frentes, (id) => !descartado(rean, id)), onde = ns.length ? plural(ns.length, `na Tela ${ns[0]}`, `nas Telas ${ns.join(', ').replace(/, ([^,]*)$/, ' e $1')}`) : 'sem citar uma tela';
        return { id: `p${i}`, ponto: true, noun: `PRIORIDADE ${i + 1}`, tag: `IMPACTO ${LVL[p.impacto].toUpperCase()}`, kicker: `PRIORIDADE ${i + 1}${t ? ` · ${t.toUpperCase()}` : ''}`, title: p.item, foot: `Esforço ${LVL[p.esforco].toLowerCase()} · ${p.frentes.length > 1 ? `${p.frentes.length} frentes apontam` : lista(p.frentes)}`, tela: p.tela,
          pills: [`IMPACTO ${LVL[p.impacto].toUpperCase()}`, `ESFORÇO ${LVL[p.esforco].toUpperCase()}`, TIPO[p.tipo], ...(t ? [t.toUpperCase()] : [])], dados: [[plural(p.frentes.length, 'Frente', 'Frentes'), lista(p.frentes)]],
          corpo: d.itens.length + d.pontos.length > 0 && <Bloco rotulo={`O QUE ${plural(p.frentes.length, 'ESSA FRENTE APONTOU', 'ESSAS FRENTES APONTARAM')} ${onde.toUpperCase()}`}>
            <><p style={{ margin: 0, fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>A análise não liga cada achado a uma prioridade, então pode haver itens de outro assunto.</p>
              {d.itens.map((a) => <Item key={a.frente + a.num}><Pills><Pill>{SEV[a.severidade]}</Pill><Pill>{a.frente === 'heuristica' ? 'ACHADO' : 'GAP'} {a.num}</Pill></Pills><b>{a.titulo}</b><span>{a.descricao}</span></Item>)}
              {d.pontos.map((m, i) => <Item key={i}><Pills><Pill>PONTO PARA MEDIR</Pill></Pills><b>{m.evento}</b><Linha rotulo="Pergunta" texto={m.pergunta} /></Item>)}</>
          </Bloco> };
      }),
      apoio: [...texto('acao', 'Ação principal', r.metricas ? '' : c.coreAction?.trim()), /* sem Métricas, é aqui que ela aparece */ ...apoio('passos', 'Próximos passos', passos.map((p) => p.acao), 'PASSO', 'PASSOS', <>{passos.map((p, i) => <Item key={i}><span>{p.acao}</span><Pill>{(OWNER[p.dono] ?? p.dono).toUpperCase()}</Pill></Item>)}</>), ...texto('recomendacao', 'Recomendação principal', c.recomendacao), ...texto('risco', 'Maior risco', c.maiorRisco)],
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
  const e = r.estrategia!, h = e.horizontes ?? {}, dicas = { quick: e.dicas?.quick ?? [], estruturantes: e.dicas?.estruturantes ?? [] }, cenarios = e.cenarios ?? [];
  const hz = ([['AGORA', h.h1], ['MÉDIO PRAZO', h.h2], ['LONGO PRAZO', h.h3]] as const).filter(([, t]) => t);
  return {
    itens: achado('e', 'GAP', e.gaps),
    apoio: [
      ...apoio('e-cenarios', 'O que pode dar errado', cenarios.map((s) => s.titulo), 'CENÁRIO', 'CENÁRIOS', <>{cenarios.map((s, i) => <Item key={i}><Pill>{PLAUS[s.plausibilidade].toUpperCase()}</Pill><b>{s.titulo}</b><Linha rotulo="Sinal de alerta" texto={s.sinalAlerta} /><Linha rotulo="Mitigação" texto={s.mitigacao} /></Item>)}</>),
      ...apoio('e-horizontes', 'Agora, depois e mais adiante', hz.map(([, t]) => t!), 'PRAZO', 'PRAZOS', <>{hz.map(([t, x]) => <Item key={t}><Pill>{t}</Pill><span>{x}</span></Item>)}</>),
      ...apoio('e-dicas', 'Dicas', [...dicas.quick, ...dicas.estruturantes], 'DICA', 'DICAS', <>{dicas.quick.length > 0 && <Bloco rotulo="GANHOS RÁPIDOS">{itens(dicas.quick)}</Bloco>}{dicas.estruturantes.length > 0 && <Bloco rotulo="ESTRUTURANTES">{itens(dicas.estruturantes)}</Bloco>}</>),
      ...apoio('e-provocacoes', 'Provocações', e.provocacoes, 'PERGUNTA', 'PERGUNTAS'), ...apoio('e-funciona', 'O que já funciona', e.funciona, 'ACERTO', 'ACERTOS'), ...texto('e-leituras', 'Leituras usadas', e.leituras),
    ],
  };
}

/** O ponto pela chave, com o nome que as pessoas leem: "Achado 1". */
export function alvoDe(r: Resultados, telas: TelaDoMaterial[] | null, rean: Reanalise, id: string): Alvo | null {
  const categoria = CATEGORIA_DE[id[0]]; if (!categoria || !rodou(r, categoria)) return null;
  const c = cartas(categoria, r, telas, rean).itens.find((x) => x.id === id);
  return c ? { id, categoria, titulo: c.title, nome: c.noun[0] + c.noun.slice(1).toLowerCase() } : null;
}
