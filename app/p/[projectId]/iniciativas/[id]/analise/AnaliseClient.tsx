'use client';
import { useState } from 'react';
import { McpDeck } from '@/components/admin/McpDeck';
import { AppHeader } from '@/components/ds/AppHeader';
import { BackLink } from '@/components/ds/BackLink';
import { Button } from '@/components/ds/Button';
import { Card, CardFoot, CardKicker, CardTitle, CardTop, DeckPile } from '@/components/ds/Card';
import { EcoIcon } from '@/components/ds/icons/EcosystemIcons';
import { label } from '@/components/ds/tokens';
import { columnStyle, gridStyle, pageStyle } from '@/components/ecosystem/parts';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import { AvisoEsperando } from '@/components/parecer/AvisoEsperando';
import { LOOK, Texto, alvoDe, itens } from '@/components/parecer/cartas';
import { esperando, reavaliados } from '@/components/parecer/estado';
import { PedidoSheet } from '@/components/parecer/folhas';
import { ParecerFocus } from '@/components/parecer/ParecerFocus';
import { CATEGORIAS, KEYS, conclusao, corte, leu, motivo, rodou, totalDe } from '@/components/parecer/textos';
import { useReanalise } from '@/components/parecer/useReanalise';
import { dayLong, plural } from '@/lib/format';
import type { Categoria, Reanalise } from '@/lib/reanalysis';
import { MOMENTS } from '@/lib/tools';
import type { ParecerProps } from './parecer';

const MCP_MODEL = 'claude (usuário)';

/** O que a reanálise mudou ou espera na categoria. */
function novidade(k: Categoria, rean: Reanalise) {
  const era = rean.notas[k], n = esperando(rean, k).length, t = reavaliados(rean, k).length;
  return [era != null ? `Nota ${era} antes da reanálise.` : t ? `${t} ${plural(t, 'ponto reavaliado', 'pontos reavaliados')}.` : '', n ? `${n} ${plural(n, 'espera', 'esperam')} a reanálise.` : ''].filter(Boolean).join(' ');
}

/** Abertura do parecer: as categorias em pilhas, cada uma com o que a análise concluiu. */
export function AnaliseClient({ user, base, initiative, results, telas, rean: rean0, when, model }: ParecerProps) {
  const [folha, setFolha] = useState<'pedido' | 'conectar' | null>(null);
  const [sup, setSup] = useState<DOMRect | null>(null);
  const { results: r, rean, semRede } = useReanalise({ initiativeId: initiative.id, results, rean: rean0, pedido: folha === 'pedido', escrevendo: false });
  const nome = (id: string) => alvoDe(r, telas, rean, id), faltam = esperando(rean).length, suposicoes = r.rotear?.suposicoes ?? [], n = KEYS.filter((k) => rodou(r, k)).length;
  return (
    <div style={pageStyle}>
      <div style={columnStyle}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <BackLink href={`${base}/mesa`} label="Mesa" alerts="iniciativas" />
        <section aria-label="Parecer do agente" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', overflowWrap: 'anywhere' }}>
          <span style={{ ...label(12, '0.1em'), color: 'var(--deck-agente)' }}>{initiative.product.toUpperCase()} · ANÁLISE DO AGENTE</span>
          <h1 style={{ margin: 0, fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.05 }}>Parecer da iniciativa</h1>
          <p style={{ margin: 0, maxWidth: 760, fontSize: 'var(--fs-16)', lineHeight: 1.5 }}>{leu(telas)} Veja o que ela concluiu e abra {n === 1 ? 'a categoria' : `uma das ${n} categorias`}.</p>
          {r.consolidar && <CoopsLink href={`${base}/momento`} style={{ fontWeight: 600, fontSize: 'var(--fs-15)', minHeight: 44, display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start' }}>Ferramentas do momento {r.consolidar.momento} · {MOMENTS[r.consolidar.momento]} →</CoopsLink>}
        </section>
        <nav aria-label="Categorias da análise">
          <div style={gridStyle}>
            {KEYS.map((k) => {
              const m = CATEGORIAS[k], { pile, icon } = LOOK[k];
              if (!rodou(r, k)) return <div key={k} className="ds-pile coops-enter"><Card as="article" data-pending bg={pile.bg} aria-label={`${m.nome}: não analisada`} className=""><CardTop icon={<EcoIcon name={icon} stroke={pile.bg} />} /><CardKicker>{m.pergunta.toUpperCase()}</CardKicker><CardTitle>{m.nome}</CardTitle><CardFoot dashed lines={7}>{motivo(r, k)}</CardFoot></Card></div>;
              const [big, bigLabel] = m.numero(r, rean), nota = novidade(k, rean), texto = corte(conclusao(r, k, totalDe(telas), rean), nota ? 200 - nota.length : 200);
              return <DeckPile key={k} id={k} href={`${base}/analise/${k}`} aria={`Abrir ${m.nome}. ${m.pergunta} ${nota} ${texto}`} bg={pile.bg} b1={pile.b1} b2={pile.b2}><CardTop icon={<EcoIcon name={icon} />} big={big} bigLabel={bigLabel} /><CardKicker>{m.pergunta.toUpperCase()}</CardKicker><CardTitle>{m.nome}</CardTitle><CardFoot lines={7}>{nota && <b>{nota} </b>}{texto}</CardFoot></DeckPile>;
            })}
          </div>
        </nav>
        {faltam > 0 && <AvisoEsperando n={faltam} onPedir={() => setFolha('pedido')} />}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-16)' }}>
          {suposicoes.length > 0 && <Button variant="ghost" size="compact" aria-haspopup="dialog" onClick={(e) => setSup(e.currentTarget.getBoundingClientRect())}>{suposicoes.length} {plural(suposicoes.length, 'suposição', 'suposições')} do agente</Button>}
          <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>Gerada em {dayLong(when)}{model ? ` · ${model === MCP_MODEL ? 'feita no Claude de quem pediu' : model}` : ''}</span>
        </div>
      </div>
      {folha === 'pedido' && <PedidoSheet initiative={initiative} rean={rean} nome={nome} semRede={semRede} onConnect={() => setFolha('conectar')} onVer={() => setFolha(null)} onClose={() => setFolha(null)} />}
      {folha === 'conectar' && <McpDeck onClose={() => setFolha('pedido')} />}
      {sup && <ParecerFocus rean={rean} nome={nome} telas={telas} origin={sup} bg="var(--paper)" icon="insights" onClose={() => setSup(null)}
        carta={{ id: 'suposicoes', kicker: '', foot: '', noun: 'SUPOSIÇÕES', title: 'O que o agente supôs', corpo: <><Texto>Se alguma estiver errada, ajuste o contexto na mesa antes de analisar de novo.</Texto>{itens(suposicoes)}</> }} />}
    </div>
  );
}
