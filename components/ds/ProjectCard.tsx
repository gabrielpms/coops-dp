import { CoopsLink } from '../nav/useCoopsRouter';
import { label, segmentIcon } from './tokens';

export type ProjectView = { id: string; name: string; segment: string; tagline: string; counts: { squads: number; people: number; initiatives: number }; manager?: { name: string; isMe: boolean } | null };

/** Carta de projeto: com 2+ projetos empilha camadas (depth) */
export function ProjectCard({ p, depth = 2, badge, tone = 'default', role = 'MANAGER' }: { p: ProjectView; depth?: 0 | 1 | 2; badge?: string; tone?: 'default'; role?: 'IC' | 'MANAGER' }) {
  const c = p.counts;
  const btn = { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, textDecoration: 'none', fontWeight: 600, fontSize: 'var(--fs-14)', borderRadius: 'var(--r-12)' } as const;
  return (
    <div className="coops-enter" data-card-id={p.id} style={{ flex: '0 1 360px', position: 'relative', padding: '14px 18px 0 0' }}>
      {depth === 2 && <div aria-hidden="true" style={{ position: 'absolute', left: 18, top: 0, right: 0, bottom: 18, borderRadius: 'var(--r-26)', background: 'var(--lilac-700)', border: '2px solid var(--ink-900)', transform: 'rotate(3deg)' }} />}
      {depth >= 1 && <div aria-hidden="true" style={{ position: 'absolute', left: 9, top: 7, right: 9, bottom: 9, borderRadius: 'var(--r-26)', background: 'var(--lilac-500)', border: '2px solid var(--ink-900)', transform: depth === 2 ? 'rotate(1.5deg)' : 'rotate(2deg)' }} />}
      <article data-card-face style={{ position: 'relative', borderRadius: 'var(--r-26)', background: 'var(--lilac-300)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)', boxShadow: depth === 2 ? '0 20px 40px rgba(0,0,0,0.45)' : 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <svg width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={segmentIcon(p.segment)} /></svg>
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--sp-6)' }}>
            <span style={label(11, '0')}>{p.segment.toUpperCase()}</span>
            {badge && <span style={{ ...label(10, '0'), border: '1.5px dashed var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '2px 8px' }}>{badge}</span>}
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
          <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.03em' }}>{p.name}</h2>
          <span style={{ fontSize: 'var(--fs-14)' }}>{p.tagline || 'Projeto novo'}</span>
          {p.manager && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-6)', marginTop: 6, fontSize: 'var(--fs-13)', fontWeight: 600 }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8l4 4 5-7 5 7 4-4-2 10H5z" /></svg>Manager: {p.manager.isMe ? `${p.manager.name} (você)` : p.manager.name}</span>}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 'var(--sp-8)', borderTop: '1.5px solid var(--ink-900)', paddingTop: 14 }}>
          {[[c.squads, c.squads === 1 ? 'squad' : 'squads'], [c.people, c.people === 1 ? 'pessoa' : 'pessoas'], [c.initiatives, c.initiatives === 1 ? 'iniciativa' : 'iniciativas']].map(([v, l]) => (
            <span key={String(l)} style={{ display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 'var(--fs-28)', fontWeight: 600 }}>{v}</span><span style={{ fontSize: 'var(--fs-12)' }}>{l}</span></span>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--sp-8)' }}>
          <CoopsLink href={`/p/${p.id}/time`} style={{ ...btn, color: 'var(--paper)', background: 'var(--ink-900)' }}>{role === 'MANAGER' ? 'Gestão de time' : 'Meu perfil'}</CoopsLink>
          <CoopsLink href={`/p/${p.id}/iniciativas`} style={{ ...btn, color: 'var(--ink-900)', border: '1.5px solid var(--ink-900)' }}>Iniciativas</CoopsLink>
        </div>
      </article>
    </div>
  );
}
