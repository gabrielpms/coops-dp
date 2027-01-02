'use client';
import { useId, type CSSProperties, type ReactNode, type Ref } from 'react';
import { Avatar, type AvatarConfig } from '../avatar/Avatar';
import { CoopsLink } from '../nav/useCoopsRouter';
import { BackLink } from '@/components/ds/BackLink';
import { Button } from '@/components/ds/Button';
import type { AlertPage } from '@/lib/alerts/rules';

export const Lock = ({ size }: { size: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;

/**
 * Banner único da plataforma: caixa de ícone, "Voltar", título, descrição, quadro à direita e ação.
 * A aparência mora em styles/banner.css: ajuste lá, não na tela.
 * `layers` desenha a pilha atrás do ícone (deck de cartas): 1 camada com 1+ cartas, 2 com 3+. `empty` traceja a caixa.
 * O quadro mostra `avatar` ou `tile`; com `tileHref` vira link e com `onTile` vira botão.
 * A pessoa do `avatar` reage a quem aponta o banner. `parado` desliga: use onde um sorriso diria o contrário da tela (saúde, histórico de ciclos), em tela de tarefa (Administração) ou com o convite da pessoa pendente.
 */
export function OpenDeckBanner({ bg, icon, title, desc, kicker, stats, chip, back, onBack, alertsPage, layers, empty, avatar, parado, tile, tileBg, tileHref, onTile, tileLabel, cta, locked, bannerRef }: {
  bg: string; icon: ReactNode; title: string; desc?: string; kicker?: string; stats?: [string, string][]; chip?: ReactNode;
  back?: { href: string; label: string }; onBack?: () => void; alertsPage?: AlertPage;
  layers?: number; empty?: boolean;
  avatar?: AvatarConfig | null; parado?: boolean; tile?: ReactNode; tileBg?: string; tileHref?: string; onTile?: () => void; tileLabel?: string;
  cta?: { label: string; onClick: () => void } | null; locked?: string; bannerRef?: Ref<HTMLElement>;
}) {
  const id = useId();
  const frame = { className: `coops-mban-me${avatar ? ' coops-mban-me--avatar' : ''}`, style: tileBg ? { ['--tile' as string]: tileBg } as CSSProperties : undefined };
  const inside = avatar ? <Avatar {...avatar} bg={tileBg ?? 'var(--paper)'} size={82} label="" reage={!parado} /> : tile;
  return (
    <>
    {back && <BackLink href={back.href} label={back.label} alerts={alertsPage} onNavigate={onBack} />}
    <section ref={bannerRef} className={`coops-mban ${layers === undefined ? 'ad-hv' : 'coops-icdemo'}`} aria-labelledby={id} data-reage={avatar && !parado ? '' : undefined} style={{ ['--bg' as string]: bg }}>
      <span aria-hidden="true" className="coops-mban-ring" />
      <div aria-hidden="true" className="coops-mban-pile">
        {(layers ?? 0) >= 2 && <span className="coops-dkly" data-layer="2" />}
        {(layers ?? 0) >= 1 && <span className="coops-dkly" data-layer="1" />}
        <div className="coops-mban-ic" data-empty={empty || undefined}>{icon}</div>
      </div>
      <div className="coops-mban-text">
        {kicker && <span className="coops-mban-kicker">{kicker}</span>}
        <h1 id={id}>{title}</h1>
        {desc && <p data-subtitle>{desc}</p>}
        {stats && <div className="coops-mban-stats">{stats.map(([n, t]) => <span key={t} data-stat className="coops-mban-stat"><b>{n}</b>{t}</span>)}</div>}
        {chip && <div className="coops-mban-stats"><span className="coops-mban-chip"><Lock size={13} />{chip}</span></div>}
      </div>
      <div className="coops-mban-side">
        {inside && (tileHref ? <CoopsLink href={tileHref} onClick={onTile} aria-label={tileLabel ?? `Voltar para ${back?.label.replace(/^←\s*/, '') ?? title}`} {...frame}>{inside}</CoopsLink>
          : onTile ? <button type="button" onClick={onTile} aria-label={tileLabel} {...frame}>{inside}</button>
          : <span {...frame}>{inside}</span>)}
        {cta ? <Button size="md" className="coops-mban-btn" onClick={cta.onClick}>{cta.label}</Button>
          : locked && <span className="coops-mban-lock"><Lock size={14} />{locked}</span>}
      </div>
    </section>
    </>
  );
}
