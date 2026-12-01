'use client';
import { useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { BackLink } from '@/components/nav/BackLink';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { CoopsLink, useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { InitiativeDeck, type InitiativeDraft } from '@/components/initiative/InitiativeDeck';
import { label } from '@/components/ds/tokens';
import type { Readiness } from '@/lib/agent/readiness';
import { plural } from '@/lib/format';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';

export type InitiativeItem = { id: string; product: string; problem: string; status: 'ABERTA' | 'ENCERRADA'; moment: number | null; createdAt: string };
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
  const card = { color: '#0E0E12', borderRadius: 22, border: '2px solid #0E0E12', padding: 20, display: 'flex', flexDirection: 'column', gap: 10, height: 260, boxSizing: 'border-box', boxShadow: '0 16px 36px rgba(0,0,0,0.45)', textDecoration: 'none' } as const;
  const pill = (on: boolean) => ({ fontFamily: 'inherit', fontWeight: 600, fontSize: 14, minHeight: 44, padding: '0 16px', borderRadius: 999, cursor: 'pointer', color: on ? '#0E0E12' : '#F5F2EC', background: on ? '#B7A6FF' : 'transparent', border: on ? '2px solid #0E0E12' : '1.5px solid #4A4858' }) as const;

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 32 }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <BackLink href="/hub" label="Hub de projetos" alerts="iniciativas" />
        <section style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 8, borderRadius: 32, background: '#17171D', border: '1px solid #2C2C36', padding: 'clamp(20px, 4vw, 36px)' }}>
          <span style={{ ...label(12, '0.1em'), color: '#B7A6FF' }}>{project.name.toUpperCase()}</span>
          <h1 style={{ margin: 0, fontSize: 'clamp(36px, 6vw, 52px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 }}>Iniciativas</h1>
          <div role="tablist" aria-label="Filtrar iniciativas" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <button type="button" role="tab" aria-selected={tab === 'ABERTA'} onClick={() => setTab('ABERTA')} style={pill(tab === 'ABERTA')}>Em andamento · {count('ABERTA')}</button>
            <button type="button" role="tab" aria-selected={tab === 'ENCERRADA'} onClick={() => setTab('ENCERRADA')} style={pill(tab === 'ENCERRADA')}>Encerradas · {count('ENCERRADA')}</button>
          </div>
        </section>
        {items.length === 0 && (
          <section aria-label="Nenhuma iniciativa" style={{ borderRadius: 30, background: '#17171D', border: '1px solid #2C2C36', padding: 32, display: 'flex', flexWrap: 'wrap', gap: 28, alignItems: 'center' }}>
            <div aria-hidden="true" className="coops-card" style={{ width: 120, height: 160, borderRadius: 20, border: '2px dashed #B7A6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="#B7A6FF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 3"><path d="M32 6c10 8 14 20 10 34H22C18 26 22 14 32 6z" /><circle cx="32" cy="24" r="5" /></svg></div>
            <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span style={{ ...label(11, '0.06em'), color: '#B7A6FF' }}>INICIATIVAS · NENHUMA</span>
              <span style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>A mesa está limpa</span>
              <span style={{ fontSize: 15, color: '#A3A1AD', lineHeight: 1.5 }}>{isManager ? 'Comece pela carta da iniciativa: o que é, qual problema e qual necessidade.' : 'Seu manager ainda não abriu nenhuma iniciativa neste projeto.'}</span>
              {isManager && <button type="button" onClick={() => setDeck(true)} style={{ alignSelf: 'flex-start', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', minHeight: 48, color: '#0E0E12', background: '#B7A6FF', border: 0, fontWeight: 600, fontSize: 15, borderRadius: 14, padding: '0 18px', cursor: 'pointer' }}>Nova iniciativa</button>}
            </div>
          </section>
        )}
        <section ref={gridRef} aria-label="Lista de iniciativas" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
          {isManager && tab === 'ABERTA' && items.length > 0 && (
            <button type="button" onClick={() => setDeck(true)} className="in-new" aria-label="Nova iniciativa" style={{ ...card, background: 'transparent', color: '#F5F2EC', border: '1.5px dashed #4A4858', boxShadow: 'none', alignItems: 'flex-start', justifyContent: 'flex-start', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
              <span className="in-plus" aria-hidden="true" style={{ width: 56, height: 56, boxSizing: 'border-box', borderRadius: 16, border: '1.5px solid #4A4858', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
              <span style={{ marginTop: 'auto', ...label(11, '0.08em'), color: '#B7A6FF' }}>NOVA INICIATIVA</span>
              <span style={{ fontSize: 21, fontWeight: 600, lineHeight: 1.2 }}>Comece pela carta da iniciativa</span>
              <span style={{ width: '100%', boxSizing: 'border-box', fontSize: 13, lineHeight: 1.4, borderTop: '1.5px solid #4A4858', paddingTop: 10, color: '#A3A1AD' }}>{draft ? 'Rascunho salvo: continue de onde parou' : 'O agente ajuda a amadurecer a demanda antes de abrir a mesa'}</span>
            </button>
          )}
          {shown.map((i) => (
            <CoopsLink key={i.id} data-card-id={i.id} href={`/p/${project.id}/iniciativas/${i.id}`} className="coops-card coops-enter" style={{ ...card, background: i.status === 'ENCERRADA' ? '#CFCDD6' : '#B7A6FF' }}>
              <span style={label(11, '0.08em')}>{i.moment ? `MOMENTO ${i.moment} · ${MOMENTS[i.moment].toUpperCase()}` : 'MOMENTO · A IDENTIFICAR'}</span>
              <span style={{ marginTop: 'auto', fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{i.product}</span>
              <span style={{ borderTop: '1.5px solid #0E0E12', paddingTop: 10, fontSize: 13, lineHeight: 1.4 }}>{i.problem || 'Problema ainda não informado.'}</span>
            </CoopsLink>
          ))}
          {shown.length === 0 && items.length > 0 && !(isManager && tab === 'ABERTA') && <p style={{ margin: 0, color: '#A3A1AD', fontSize: 16 }}>Nenhuma iniciativa {tab === 'ABERTA' ? 'em andamento' : 'encerrada'} ainda.</p>}
        </section>
        <p style={{ margin: 0, color: '#A3A1AD', fontSize: 14 }}>{items.length} {plural(items.length, 'iniciativa', 'iniciativas')} no projeto.</p>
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
