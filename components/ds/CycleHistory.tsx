import type { ReactNode } from 'react';
import { AppHeader } from './AppHeader';
import { CoopsLink } from '../nav/useCoopsRouter';
import { OpenDeckBanner } from './OpenDeckBanner';
import { label, mono } from './tokens';
import { cycleLabel } from '@/lib/format';
import { cycleSpan } from '@/lib/cycles';
import type { AvatarConfig } from '../avatar/Avatar';

export type HistItem = { title: string; meta?: string; foot?: string; big?: string; bigLabel?: string };
export type HistSection = { id: string; title: string; kicker: string; bg: string; empty: string; items: HistItem[]; href?: string };

const Icon = () => <svg aria-hidden="true" width="84" height="84" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ overflow: 'visible' }}><rect x="10" y="14" width="44" height="40" rx="4" /><path d="M10 26h44M22 8v10M42 8v10" /><path className="ic-ecg" d="M32 34a8 8 0 1 0 8 8M40 36v6h-6" /></svg>;

/** Histórico de ciclos (somente leitura): abas por ciclo e as informações daquele ciclo em seções de cartas. */
export function CycleHistory({ user, title, desc, back, cycles, current, selected, hrefFor, sections, note, avatar, accent = 'var(--deck-agente)' }: {
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; title: string; desc: string; back: { href: string; label: string };
  cycles: string[]; current: string; selected: string; hrefFor: (cycle: string) => string; sections: HistSection[]; note?: ReactNode; avatar?: AvatarConfig | null; accent?: string;
}) {
  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner bg={accent} icon={<Icon />} back={back} title={title} desc={desc} avatar={avatar ?? undefined} avatarBg="#5FC4A6" avatarCrown />
        <div role="tablist" aria-label="Ciclos" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {cycles.map((c) => { const on = c === selected; return (
            <CoopsLink key={c} href={hrefFor(c)} role="tab" aria-selected={on} style={{ fontFamily: 'inherit', fontWeight: on ? 600 : 400, fontSize: 'var(--fs-14)', color: on ? 'var(--ink-900)' : 'var(--paper)', background: on ? 'var(--paper)' : 'transparent', border: on ? 0 : '1px solid var(--ink-400)', borderRadius: 'var(--r-pill)', minHeight: 44, padding: '0 16px', display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-8)', textDecoration: 'none' }}>
              {cycleLabel(c)}{c === current && <span style={{ ...mono, fontSize: 'var(--fs-10)', border: '1.5px solid currentColor', borderRadius: 'var(--r-pill)', padding: '1px 6px' }}>EM ANDAMENTO</span>}
            </CoopsLink>); })}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 'var(--sp-12)' }}>
          <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.025em' }}>{cycleLabel(selected)}</h2>
          <span style={{ color: 'var(--ink-300)', fontSize: 'var(--fs-15)' }}>{cycleSpan(selected)}{selected === current ? ' · ainda em andamento' : ' · ciclo encerrado'}</span>
        </div>
        {note}
        {sections.map((s) => (
          <section key={s.id} aria-label={s.title} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--sp-10)', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: 'var(--fs-22)', fontWeight: 700 }}>{s.title}</h3><span style={{ ...label(11), color: 'var(--ink-300)' }}>{s.items.length} {s.items.length === 1 ? 'REGISTRO' : 'REGISTROS'}</span>
              {s.href && <CoopsLink href={s.href} style={{ fontSize: 'var(--fs-14)', marginLeft: 'auto', color: 'var(--lilac-300)' }}>Abrir o deck →</CoopsLink>}
            </div>
            {s.items.length === 0 ? <div style={{ borderRadius: 'var(--r-18)', border: '1.5px dashed var(--ink-400)', padding: '16px 18px', color: 'var(--ink-300)', fontSize: 'var(--fs-15)' }}>{s.empty}</div> : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 'var(--sp-16)' }}>
                {s.items.map((i, k) => (
                  <article key={k} className="coops-card" style={{ boxSizing: 'border-box', minHeight: 170, borderRadius: 'var(--r-18)', background: s.bg, color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
                    <span style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--sp-8)', ...label(10, '0.08em') }}><span>{s.kicker}</span>{i.big && <span style={{ textAlign: 'right' }}><b style={{ fontSize: 'var(--fs-28)', fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1, display: 'block' }}>{i.big}</b>{i.bigLabel}</span>}</span>
                    <span style={{ marginTop: 'auto', fontSize: 'var(--fs-18)', fontWeight: 700, lineHeight: 1.2 }}>{i.title}</span>
                    {i.meta && <span style={{ fontSize: 'var(--fs-13)', lineHeight: 1.4 }}>{i.meta}</span>}
                    {i.foot && <span style={{ borderTop: '1.5px solid var(--ink-900)', paddingTop: 8, fontSize: 'var(--fs-12-5)', lineHeight: 1.35 }}>{i.foot}</span>}
                  </article>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
