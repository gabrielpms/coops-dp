'use client';
import { useEffect, useRef, useState } from 'react';
import { Avatar, type AvatarConfig } from '../avatar/Avatar';
import { usePathname } from 'next/navigation';
import { CoopsLink, useCoopsRouter } from '../nav/useCoopsRouter';
import { useProject } from './ProjectContext';
import { label } from './tokens';
import { forgetSession } from '../nav/forgetSession';
import { NewsCenter } from '../notifications/NewsCenter';

export const DEFAULT_AVATAR: AvatarConfig = { skin: '#E0B08A', hairStyle: 'longo', shirtStyle: 'blazer', bg: 'var(--deck-skills)' };

export function AppHeader({ name, email, role, avatar }: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar?: AvatarConfig | null }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { go } = useCoopsRouter();
  const project = useProject();
  const path = usePathname() ?? '';
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  const logout = async () => { await fetch('/api/auth/logout', { method: 'POST' }); forgetSession(); go('/', { replace: true }); };

  return (
    <header className={project ? 'coops-hd coops-hd--proj' : 'coops-hd'} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-16)' }}>
      <div className="coops-hd-l" style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-20)', flexWrap: 'wrap' }}>
        <CoopsLink href="/hub" aria-label="Ir para o hub de projetos" style={{ color: 'var(--paper)', textDecoration: 'none', fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.03em', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>coops<span style={{ color: 'var(--lilac-300)' }}>.</span></CoopsLink>
        {project && (() => {
          const base = `/p/${project.id}`;
          const eco = { key: 'eco', label: 'Ecossistema', href: `${base}/ecossistema`, on: /^\/p\/[^/]+\/ecossistema(\/|$)/.test(path) };
          const items: { key: string; label: string; href: string; on: boolean }[] = role === 'MANAGER'
            ? [{ key: 'time', label: 'Gestão de time', href: `${base}/time`, on: /^\/p\/[^/]+\/(time|squads|pessoas)(\/|$)/.test(path) }, { key: 'ini', label: 'Iniciativas', href: `${base}/iniciativas`, on: /^\/p\/[^/]+\/iniciativas(\/|$)/.test(path) }, eco]
            : [...(project.mePersonId ? [{ key: 'me', label: 'Meu perfil', href: `${base}/pessoas/${project.mePersonId}`, on: /^\/p\/[^/]+\/pessoas(\/|$)/.test(path) }] : []), { key: 'ini', label: 'Iniciativas', href: `${base}/iniciativas`, on: /^\/p\/[^/]+\/iniciativas(\/|$)/.test(path) }, eco];
          return (<>
            <span className="coops-hd-proj" style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '2px 10px', fontSize: 'var(--fs-14)', color: 'var(--ink-300)', border: '1px solid var(--ink-600)', borderRadius: 'var(--r-18)', padding: '6px 14px' }}>
              <span style={{ display: 'inline-flex', flexDirection: 'column' }}><span style={{ ...label(11, '0.08em'), lineHeight: 1.2, color: 'var(--ink-300)' }}>PROJETO</span><span style={{ color: 'var(--paper)', fontWeight: 600 }}>{project.name}</span></span>
              {project.manager && <><span aria-hidden="true" style={{ width: 1, alignSelf: 'stretch', background: 'var(--ink-600)' }} /><span style={{ display: 'inline-flex', flexDirection: 'column' }}><span style={{ ...label(11, '0.08em'), lineHeight: 1.2, color: 'var(--ink-300)' }}>MANAGER</span><span style={{ color: 'var(--paper)', fontWeight: 600 }}>{project.manager.isMe ? `${project.manager.name} (você)` : project.manager.name}</span></span></>}
            </span>
            <nav aria-label="Áreas do projeto" className="coops-nav coops-hd-nav" style={{ display: 'flex', gap: 'var(--sp-4)', background: 'var(--ink-800)', border: '1px solid var(--ink-600)', borderRadius: 'var(--r-14)', padding: 'var(--sp-4)' }}>
              {items.map((i) => <CoopsLink key={i.key} href={i.href} aria-current={i.on ? 'page' : undefined} style={{ color: i.on ? 'var(--ink-900)' : 'var(--ink-300)', background: i.on ? 'var(--lilac-300)' : 'transparent', textDecoration: 'none', fontWeight: i.on ? 600 : 400, fontSize: 'var(--fs-14)', borderRadius: 'var(--r-10)', padding: '12px 16px', minHeight: 20 }}>{i.label}</CoopsLink>)}
            </nav>
          </>);
        })()}
      </div>
      <div className="coops-hd-me" style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-12)' }}>
        <span className="coops-hd-role" style={{ ...label(12, '0'), color: 'var(--ink-900)', background: 'var(--lilac-300)', borderRadius: 'var(--r-pill)', padding: '6px 10px' }}>{role}</span>
        <NewsCenter who={email} role={role} />
        <div ref={box} style={{ position: 'relative' }}>
          <button type="button" className="hb-av" data-reage="" onClick={() => setOpen((o) => !o)} aria-haspopup="true" aria-expanded={open} aria-label="Abrir o menu da sua conta"
            style={{ display: 'block', padding: 0, border: 0, background: 'transparent', borderRadius: '50%', cursor: 'pointer', lineHeight: 0, boxShadow: open ? '0 0 0 2px var(--ink-900), 0 0 0 4px var(--lilac-300)' : 'none' }}>
            <Avatar {...(avatar ?? DEFAULT_AVATAR)} crown={role === 'MANAGER' ? true : avatar?.crown} size={44} label="Seu avatar" reage />
          </button>
          {open && (
            <div role="menu" aria-label="Sua conta" style={{ animation: 'hbPop 260ms cubic-bezier(.34,1.4,.64,1) both', transformOrigin: 'top right', position: 'absolute', right: 0, top: 56, zIndex: 20, width: 280, maxWidth: 'calc(100vw - 32px)', boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: 'var(--ink-800)', border: '1.5px solid var(--ink-600)', boxShadow: '0 24px 50px rgba(0,0,0,0.55)', padding: 'var(--sp-10)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', padding: '10px 12px 12px', borderBottom: '1px solid var(--ink-600)', marginBottom: 4 }}>
                <span style={{ fontSize: 'var(--fs-16)', fontWeight: 700 }}>{name}</span><span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>{email}</span>
              </div>
              <a role="menuitem" className="hb-item" href="/admin" style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-12)', color: 'var(--paper)', textDecoration: 'none', borderRadius: 'var(--r-14)', padding: '10px 12px', minHeight: 48, boxSizing: 'border-box' }}>
                <span style={{ flex: 'none', width: 36, height: 36, borderRadius: 'var(--r-10)', background: 'var(--lilac-300)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
                </span>
                <span style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 'var(--fs-15)', fontWeight: 600 }}>{role === 'MANAGER' ? 'Administração' : 'Meus dados'}</span>
                  <span style={{ fontSize: 'var(--fs-12)', color: 'var(--ink-300)' }}>{role === 'MANAGER' ? 'Projetos, lideranças, skills e seus dados' : 'Edite o seu avatar'}</span>
                </span>
              </a>
              <button type="button" role="menuitem" className="hb-item" onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-12)', fontFamily: 'inherit', color: 'var(--ink-300)', background: 'transparent', border: 0, textAlign: 'left', borderRadius: 'var(--r-14)', padding: '10px 12px', minHeight: 48, cursor: 'pointer' }}>
                <span style={{ flex: 'none', width: 36, height: 36, borderRadius: 'var(--r-10)', border: '1.5px solid var(--ink-500)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11" /></svg>
                </span>
                <span style={{ fontSize: 'var(--fs-15)', fontWeight: 600 }}>Sair</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
