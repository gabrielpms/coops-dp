'use client';
import { useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { BackLink } from '@/components/ds/BackLink';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { InitiativeDeck, type InitiativeDraft } from '@/components/initiative/InitiativeDeck';
import { label } from '@/components/ds/tokens';
import type { Readiness } from '@/lib/agent/readiness';
import { plural } from '@/lib/format';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';

export type InitiativeItem = { id: string; product: string; problem: string; status: 'ABERTA' | 'ENCERRADA'; moment: number | null; createdAt: string; createdBy: string | null };
const MOMENTS = ['', 'Entendimento do desafio', 'Soft prepare', 'Explore the solutions', 'Risk mitigation', 'Articulando decisões'];

export function IniciativasClient({ user, project, items, draft: d0 }: {
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; project: { id: string; name: string }; items: InitiativeItem[]; draft: InitiativeDraft | null; readiness: Readiness;
}) {
  const { go: push, refresh } = useCoopsRouter();
  const [tab, setTab] = useState<'ABERTA' | 'ENCERRADA'>('ABERTA');
  const [deck, setDeck] = useState(false);
  const [draft, setDraft] = useState(d0);
  const isManager = user.role === 'MANAGER';
  const shown = items.filter((i) => i.status === tab);
  const { gridRef, capture } = useDeckEntry(shown.map((x) => x.id));
  const count = (s: 'ABERTA' | 'ENCERRADA') => items.filter((i) => i.status === s).length;
  const card = { color: 'var(--ink-900)', borderRadius: 'var(--r-22)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', height: 260, boxSizing: 'border-box', boxShadow: '0 16px 36px rgba(0,0,0,0.45)', textDecoration: 'none' } as const;
  const pill = (on: boolean) => ({ fontFamily: 'inherit', fontWeight: 600, fontSize: 'var(--fs-14)', minHeight: 44, padding: '0 16px', borderRadius: 'var(--r-pill)', cursor: 'pointer', color: on ? 'var(--ink-900)' : 'var(--paper)', background: on ? 'var(--lilac-300)' : 'transparent', border: on ? '2px solid var(--ink-900)' : '1.5px solid var(--ink-400)' }) as const;

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <BackLink href="/hub" label="Hub de projetos" alerts="iniciativas" />
        <section style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', borderRadius: 'var(--r-32)', background: 'var(--ink-800)', border: '1px solid var(--ink-600)', padding: 'clamp(20px, 4vw, 36px)' }}>
          <span style={{ ...label(12, '0.1em'), color: 'var(--lilac-300)' }}>{project.name.toUpperCase()}</span>
          <h1 style={{ margin: 0, fontSize: 'clamp(36px, 6vw, 52px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 }}>Iniciativas</h1>
          <div role="tablist" aria-label="Filtrar iniciativas" style={{ display: 'flex', gap: 'var(--sp-8)', flexWrap: 'wrap', marginTop: 8 }}>
            <button type="button" role="tab" aria-selected={tab === 'ABERTA'} onClick={() => setTab('ABERTA')} style={pill(tab === 'ABERTA')}>Em andamento · {count('ABERTA')}</button>
            <button type="button" role="tab" aria-selected={tab === 'ENCERRADA'} onClick={() => setTab('ENCERRADA')} style={pill(tab === 'ENCERRADA')}>Encerradas · {count('ENCERRADA')}</button>
          </div>
        </section>
        {items.length === 0 && (
          <section aria-label="Nenhuma iniciativa" style={{ borderRadius: 'var(--r-32)', background: 'var(--ink-800)', border: '1px solid var(--ink-600)', padding: 'var(--sp-28)', display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-28)', alignItems: 'center' }}>
            <div aria-hidden="true" className="coops-card" style={{ width: 120, height: 160, borderRadius: 'var(--r-18)', border: '2px dashed var(--lilac-300)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="var(--lilac-300)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 3"><path d="M32 6c10 8 14 20 10 34H22C18 26 22 14 32 6z" /><circle cx="32" cy="24" r="5" /></svg></div>
            <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
              <span style={{ ...label(11, '0.06em'), color: 'var(--lilac-300)' }}>INICIATIVAS · NENHUMA</span>
              <span style={{ fontSize: 'var(--fs-22)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>A mesa está limpa</span>
              <span style={{ fontSize: 'var(--fs-15)', color: 'var(--ink-300)', lineHeight: 1.5 }}>{isManager ? 'Comece pela carta da iniciativa: o que é, qual problema e qual necessidade.' : 'Seu manager ainda não abriu nenhuma iniciativa neste projeto.'}</span>
              {isManager && <button type="button" onClick={() => setDeck(true)} style={{ alignSelf: 'flex-start', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', minHeight: 48, color: 'var(--ink-900)', background: 'var(--lilac-300)', border: 0, fontWeight: 600, fontSize: 'var(--fs-15)', borderRadius: 'var(--r-14)', padding: '0 18px', cursor: 'pointer' }}>Nova iniciativa</button>}
            </div>
          </section>
        )}
        <section ref={gridRef} aria-label="Lista de iniciativas" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          {isManager && tab === 'ABERTA' && items.length > 0 && (
            <button type="button" onClick={() => setDeck(true)} className="in-new" aria-label="Nova iniciativa" style={{ ...card, background: 'transparent', color: 'var(--paper)', border: '1.5px dashed var(--ink-400)', boxShadow: 'none', alignItems: 'flex-start', justifyContent: 'flex-start', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
              <span className="in-plus" aria-hidden="true" style={{ width: 56, height: 56, boxSizing: 'border-box', borderRadius: 'var(--r-14)', border: '1.5px solid var(--ink-400)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
              <span style={{ marginTop: 'auto', ...label(11, '0.08em'), color: 'var(--lilac-300)' }}>NOVA INICIATIVA</span>
              <span style={{ fontSize: 'var(--fs-20)', fontWeight: 600, lineHeight: 1.2 }}>Comece pela carta da iniciativa</span>
              <span style={{ width: '100%', boxSizing: 'border-box', fontSize: 'var(--fs-13)', lineHeight: 1.4, borderTop: '1.5px solid var(--ink-400)', paddingTop: 10, color: 'var(--ink-300)' }}>{draft ? 'Rascunho salvo: continue de onde parou' : 'O agente ajuda a amadurecer a demanda antes de abrir a mesa'}</span>
            </button>
          )}
          {shown.map((i) => (
            <CoopsLink key={i.id} data-card-id={i.id} href={`/p/${project.id}/iniciativas/${i.id}`} className="coops-card coops-enter" style={{ ...card, background: i.status === 'ENCERRADA' ? '#CFCDD6' : 'var(--lilac-300)' }}>
              <span style={label(11, '0.08em')}>{i.moment ? `MOMENTO ${i.moment} · ${MOMENTS[i.moment].toUpperCase()}` : 'MOMENTO · A IDENTIFICAR'}</span>
              <span style={{ marginTop: 'auto', fontSize: 'var(--fs-22)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{i.product}</span>
              <span style={{ borderTop: '1.5px solid var(--ink-900)', paddingTop: 10, fontSize: 'var(--fs-13)', lineHeight: 1.4, display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
                <span className="in-prob">{i.problem || 'Problema ainda não informado.'}</span>
                {i.createdBy && <span className="in-by" title={`Aberta por ${i.createdBy}`}>Aberta por {i.createdBy}</span>}
              </span>
            </CoopsLink>
          ))}
          {shown.length === 0 && items.length > 0 && !(isManager && tab === 'ABERTA') && <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 'var(--fs-16)' }}>Nenhuma iniciativa {tab === 'ABERTA' ? 'em andamento' : 'encerrada'} ainda.</p>}
        </section>
        <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 'var(--fs-14)' }}>{items.length} {plural(items.length, 'iniciativa', 'iniciativas')} no projeto.</p>
      </div>
      {deck && <InitiativeDeck projectId={project.id} draft={draft} onDraftChange={setDraft} onClose={() => setDeck(false)} onSaved={(id) => {
        // a carta nova voa até a lista e só então a pessoa segue para a conferência dela
        const plays = tab === 'ABERTA' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (plays) capture();
        setDeck(false); refresh();
        window.setTimeout(() => push(`/p/${project.id}/iniciativas/${id}`), plays ? 1500 : 0);
      }} />}
    </div>
  );
}
