'use client';
import { useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { ProjectCard } from '@/components/ds/ProjectCard';
import { ProjectDeck, type ProjectDraft } from '@/components/wizard/ProjectDeck';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { label } from '@/components/ds/tokens';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';

export function HubClient({ user, projects, draft: initialDraft }: { user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: any }; projects: any[]; draft: ProjectDraft | null }) {
  const [deck, setDeck] = useState(false);
  const { gridRef, capture } = useDeckEntry(projects.map((p) => p.id));
  const [draft, setDraft] = useState<ProjectDraft | null>(initialDraft);
  const { refresh } = useCoopsRouter();
  const first = user.name.split(' ')[0];
  const isManager = user.role === 'MANAGER';
  return (
    <div style={{ position: 'relative', overflow: 'hidden', minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 56px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-40)' }}>
        <AppHeader {...user} />
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 'var(--sp-16)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
            <span style={{ ...label(12, '0.1em'), color: 'var(--lilac-300)' }}>HUB DE PROJETOS</span>
            <h1 style={{ margin: 0, fontSize: 'var(--fs-48)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 }}>Olá, {first}.</h1>
            <p style={{ margin: 0, fontSize: 'var(--fs-16)', color: 'var(--ink-300)' }}>Cada projeto conecta a gestão de time e as iniciativas da mesma empresa.</p>
          </div>
          {isManager && <button type="button" className="hb-new" onClick={() => setDeck(true)} style={{ color: 'var(--ink-900)', background: 'var(--lilac-300)', border: 0, fontWeight: 600, fontSize: 'var(--fs-15)', borderRadius: 'var(--r-14)', padding: '14px 20px', minHeight: 48, cursor: 'pointer' }}>+ Novo projeto</button>}
        </div>
        <div ref={gridRef} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-28)', alignItems: 'stretch' }}>
          {projects.map((p, i) => <ProjectCard key={p.id} p={p} role={user.role} depth={i === 0 ? 2 : 1} />)}
          {isManager && (
            <div style={{ flex: '0 1 360px', display: 'flex', padding: '14px 18px 0 0' }}>
            <button type="button" className="hb-add" onClick={() => setDeck(true)} style={{ cursor: 'pointer', background: 'transparent', flex: 1, minHeight: 330, boxSizing: 'border-box', borderRadius: 'var(--r-26)', border: '1.5px dashed var(--ink-400)', color: 'var(--paper)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--sp-12)', padding: 'var(--sp-20)' }}>
              <span style={{ width: 56, height: 56, borderRadius: 'var(--r-14)', border: '1.5px solid var(--ink-400)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              </span>
              <span style={{ fontSize: 'var(--fs-20)', fontWeight: 700 }}>Novo projeto</span>
              <span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)', textAlign: 'center', maxWidth: 220 }}>Empresa, estratégia, skills e mercado em um só deck</span>
            </button>
            </div>
          )}
          {!isManager && !projects.length && <p style={{ color: 'var(--ink-300)', fontSize: 'var(--fs-16)', maxWidth: 520 }}>Você ainda não está em nenhum projeto. Peça o link de convite ao manager do seu time e abra com esta conta.</p>}
        </div>
      </div>
      {deck && <ProjectDeck mode="create" draft={draft} onDraftChange={setDraft} onClose={() => setDeck(false)} onSaved={() => { capture(); setDeck(false); refresh(); }} />}
    </div>
  );
}
