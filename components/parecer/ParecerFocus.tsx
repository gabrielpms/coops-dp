'use client';
import { Fragment } from 'react';
import { Button } from '@/components/ds/Button';
import { FocusCard } from '@/components/ds/FocusCard';
import { FocusBar, FocusNav, useFocusNav } from '@/components/ds/FocusNav';
import { ScreenImage } from '@/components/ds/ScreenImage';
import { EcoIcon, type EcoIconName } from '@/components/ds/icons/EcosystemIcons';
import { label } from '@/components/ds/tokens';
import type { Reanalise, TelaDoMaterial } from '@/lib/reanalysis';
import type { Carta } from './cartas';
import { RodadasAnteriores, UltimaRodada } from './conversa';
import { descartado, etiqueta, rodadaDe, type NomeDoPonto } from './estado';
import { telasDe } from './textos';

export type Acao = 'contexto' | 'pedido';

/** Carta do parecer em foco, no arranjo da carta do Ecossistema (EcoFocus.tsx): título com pílulas, dados, a reanálise, os textos e a tela do material ao lado. */
export function ParecerFocus({ carta: c, icon, bg, origin, rean, nome, telas, order = [], onHop, onAcao, onClose }: {
  carta: Carta; icon: EcoIconName; bg: string; origin: DOMRect | null; rean: Reanalise; nome: NomeDoPonto; telas: TelaDoMaterial[] | null;
  /** chaves das cartas da passagem, com as descartadas no fim */ order?: string[]; onHop?: (id: string) => void; /** sem ela, não há barra */ onAcao?: (qual: Acao) => void; onClose: () => void;
}) {
  const { pos, hop } = useFocusNav(c.id, order, onHop);
  const n = telasDe(c.tela, telas?.length ?? 0)[0], tela = n ? telas![n - 1] : null;
  const fora = descartado(rean, c.id), x = rodadaDe(rean, c.id), espera = x?.estado === 'SALVO' || x?.estado === 'FALHOU', estado = etiqueta(rean, c.id);
  const selos = [...(c.pills ?? []), estado].filter(Boolean); // parecer antigo: um campo que ainda não existia não deixa selo vazio
  return (
    <FocusCard origin={origin} bg={bg} ariaLabel={c.title} width={760} extraClass="coops-icdemo" onClose={onClose}>
      <div className="coops-fx-body eco-fx" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-20)', overflowWrap: 'anywhere' }}>
        <FocusNav icon={<EcoIcon name={icon} size={44} />} name={c.noun} count={order.length > 1 && !fora ? `${pos + 1} DE ${order.filter((id) => !descartado(rean, id)).length}` : undefined} hop={hop} onClose={onClose} />
        <Fragment key={c.id}>
          <div className="eco-fx-hero">
            <div className="eco-fx-t">
              <h2 style={{ margin: 0, fontSize: c.title.length > 90 ? 'var(--fs-22)' : 'clamp(22px, 5vw, 34px)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1 }}>{c.title}</h2>
              {selos.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>{selos.map((t, i) => <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)', ...label(11), borderRadius: 'var(--r-pill)', padding: '6px 12px', background: !i ? 'var(--ink-900)' : 'color-mix(in srgb, var(--paper) 60%, transparent)', color: !i ? 'var(--paper)' : 'var(--ink-900)', border: '1.5px solid var(--ink-900)' }}><span aria-hidden="true" style={{ flex: 'none', width: 8, height: 8, borderRadius: '50%', background: 'currentColor' }} />{t}</span>)}</div>}
              {!!c.dados?.length && <dl className="eco-fx-dados">{c.dados.map(([a, v]) => <div key={a}><dt>{a}</dt><dd>{v}</dd></div>)}</dl>}
              <UltimaRodada r={rean} id={c.id} nome={nome} />
              {c.lado}
            </div>
            {tela && <div className="eco-fx-v"><ScreenImage n={n} name={tela.nome} src={tela.src} /></div>}
          </div>
          {c.corpo}
          <RodadasAnteriores r={rean} id={c.id} />
        </Fragment>
      </div>
      {onAcao && <FocusBar>
        {espera && <Button size="md" onClick={() => onAcao('pedido')}>{x.estado === 'FALHOU' ? 'Pedir de novo' : 'Pedir a reanálise'}</Button>}
        {espera && x.meu && <Button variant="outline" size="md" onClick={() => onAcao('contexto')}>Editar</Button>}
        {x?.estado === 'REAVALIANDO' && <Button variant="outline" size="md" className="eco-fx-edit" onClick={() => onAcao('pedido')}>Acompanhar a reanálise</Button>}
        {!espera && x?.estado !== 'REAVALIANDO' && <Button variant="outline" size="md" className="eco-fx-edit" onClick={() => onAcao('contexto')}>{x ? 'Ainda discorda? Dê mais contexto' : 'Discorda? Dê mais contexto'}</Button>}
      </FocusBar>}
    </FocusCard>
  );
}
