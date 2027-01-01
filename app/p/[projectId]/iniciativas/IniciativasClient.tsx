'use client';
import { EmptyPanel } from '@/components/ds/EmptyState';
import { AddCard, Card, CardFoot, CardKicker, CardTag, CardTitle, CardTop } from '@/components/ds/Card';
import { FilterPill } from '@/components/ds/FilterPill';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { useEffect, useState } from 'react';
import { AppHeader, DEFAULT_AVATAR } from '@/components/ds/AppHeader';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { InitiativeIcon } from '@/components/ds/icons/InitiativeIcon';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { InitiativeDeck, type InitiativeDraft } from '@/components/initiative/InitiativeDeck';
import type { Readiness } from '@/lib/agent/readiness';
import { teamLine } from '@/components/initiative/teamLine';
import type { EcoCycle } from '@/components/ecosystem/meta';
import type { EcoChoice } from '@/lib/ecosystem';
import { plural } from '@/lib/format';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';

export type InitiativeItem = { id: string; product: string; problem: string; status: 'ABERTA' | 'ENCERRADA'; moment: number | null; createdAt: string; createdBy: string | null; /** nomes de quem participa */ team: string[]; /** comentários de todas as conversas dela */ comments: number; /** cartas de contexto na mesa */ cards?: number; /** encerrada com "Ainda é cedo" */ resultPending: boolean };
const MOMENTS = ['', 'Entendimento do desafio', 'Soft prepare', 'Explore the solutions', 'Risk mitigation', 'Articulando decisões'];
/** Listas que já foram à tela: o voltar do navegador traz a mesma de novo, guardada, com o que mudou na mesa faltando. */
const seen = new WeakSet<InitiativeItem[]>();

export function IniciativasClient({ user, project, items, people, me, products, cycle, draft: d0 }: {
  /** pessoas ativas do projeto */ people: { id: string; name: string }[]; /** a pessoa de quem vê neste projeto, se houver */ me: string | null; /** produtos do Ecossistema, com o que já se aprendeu em cada um */ products: EcoChoice[]; cycle: EcoCycle;
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; project: { id: string; name: string }; items: InitiativeItem[]; draft: InitiativeDraft | null; readiness: Readiness;
}) {
  const { go: push, refresh } = useCoopsRouter();
  const [tab, setTab] = useState<'ABERTA' | 'ENCERRADA'>('ABERTA');
  const [deck, setDeck] = useState(false);
  const [draft, setDraft] = useState(d0);
  const [deleted, setDeleted] = useState(false);
  // chegou de uma exclusão: diz uma vez, e o endereço sem o parâmetro não repete ao recarregar. A busca nova tira a carta excluída também do "voltar".
  useEffect(() => { if (new URLSearchParams(window.location.search).get('excluida') === '1') { setDeleted(true); window.history.replaceState(null, '', window.location.pathname); refresh(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Na lista guardada, só os totais são buscados: um refresh que falha faz o Next recarregar a página, e a pessoa perderia a lista. Valem para a lista `of`; uma nova já traz os seus.
  const [totals, setTotals] = useState<{ of: InitiativeItem[]; counts: Record<string, number> } | null>(null);
  useEffect(() => {
    if (!seen.has(items)) { seen.add(items); return; }
    let current = true;
    fetch(`/api/projects/${project.id}/initiatives/comments`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (current && d?.counts) setTotals({ of: items, counts: d.counts }); })
      .catch(() => {}); // sem aviso: a lista fica como estava
    return () => { current = false; };
  }, [items, project.id]);
  const comments = (i: InitiativeItem) => (totals?.of === items ? totals.counts[i.id] ?? 0 : i.comments);
  const shown = items.filter((i) => i.status === tab);
  const { gridRef, capture } = useDeckEntry(shown.map((x) => x.id));
  const count = (s: 'ABERTA' | 'ENCERRADA') => items.filter((i) => i.status === s).length;

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner alertsPage="iniciativas" bg="var(--lilac-300)" icon={<InitiativeIcon size={84} />} kicker={project.name.toUpperCase()} title="Iniciativas" desc="Cada iniciativa é uma mesa de cartas. Comece pela carta da iniciativa e o agente ajuda a amadurecer a demanda."
          back={{ href: '/hub', label: 'Hub de projetos' }} avatar={{ ...DEFAULT_AVATAR_CFG, ...(user.avatar ?? DEFAULT_AVATAR), crown: false }} tileBg="var(--lilac-500)" cta={{ label: '+ Iniciativa', onClick: () => setDeck(true) }} />
        {deleted && <InlineNotice severity="info" role="status">Iniciativa excluída.</InlineNotice>}
        <div role="tablist" aria-label="Filtrar iniciativas" style={{ display: 'flex', gap: 'var(--sp-8)', flexWrap: 'wrap' }}>
          <FilterPill on={tab === 'ABERTA'} onClick={() => setTab('ABERTA')}>Em andamento · {count('ABERTA')}</FilterPill>
          <FilterPill on={tab === 'ENCERRADA'} onClick={() => setTab('ENCERRADA')}>Encerradas · {count('ENCERRADA')}</FilterPill>
        </div>
        {items.length === 0 && (
          <section aria-label="Nenhuma iniciativa">
            <EmptyPanel kicker="INICIATIVAS · NENHUMA" title="A mesa está limpa" text="Comece pela carta da iniciativa: o que é, qual problema e qual necessidade." cta="Nova iniciativa" onClick={() => setDeck(true)}
              visual={<div className="coops-card" style={{ width: 120, height: 160, borderRadius: 'var(--r-18)', border: '2px dashed var(--lilac-300)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="var(--lilac-300)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 3"><path d="M32 6c10 8 14 20 10 34H22C18 26 22 14 32 6z" /><circle cx="32" cy="24" r="5" /></svg></div>} />
          </section>
        )}
        <section ref={gridRef} aria-label="Lista de iniciativas" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          {tab === 'ABERTA' && items.length > 0 && (
            <AddCard aria="Nova iniciativa" title="Nova iniciativa" sub={draft ? 'Rascunho salvo: continue de onde parou' : 'O agente ajuda a amadurecer a demanda antes de abrir a mesa'} onClick={() => setDeck(true)} />
          )}
          {shown.map((i) => (
            <Card key={i.id} data-card-id={i.id} href={`/p/${project.id}/iniciativas/${i.id}`} bg={i.status === 'ENCERRADA' ? 'var(--ink-300)' : 'var(--lilac-300)'} className="coops-card coops-enter">
              <CardTop icon={<InitiativeIcon />} big={i.cards === undefined ? undefined : String(i.cards).padStart(2, '0')} bigLabel={i.cards === 1 ? 'CARTA' : 'CARTAS'} />
              {i.resultPending && <CardTag>RESULTADO A CONFIRMAR</CardTag>}
              <CardKicker>{i.status === 'ENCERRADA' ? 'ENCERRADA' : i.moment ? `MOMENTO ${i.moment} · ${MOMENTS[i.moment].toUpperCase()}` : 'MOMENTO · A IDENTIFICAR'}</CardKicker>
              <CardTitle>{i.product}</CardTitle>
              <CardFoot lines={0}>
                <span className="in-prob">{i.problem || 'Problema ainda não informado.'}</span>
                {i.team.length > 0 && <span className="in-team" title={i.team.join(', ')}>Na mesa: {teamLine(i.team)}</span>}
                {(i.createdBy || comments(i) > 0) && (
                  <span className="in-last">
                    {i.createdBy && <span className="in-by" title={`Aberta por ${i.createdBy}`}>Aberta por {i.createdBy}</span>}
                    {comments(i) > 0 && <span className="in-talk">{comments(i).toLocaleString('pt-BR')} {plural(comments(i), 'comentário', 'comentários')}</span>}
                  </span>
                )}
              </CardFoot>
            </Card>
          ))}
          {shown.length === 0 && items.length > 0 && tab === 'ENCERRADA' && <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 'var(--fs-16)' }}>Nenhuma iniciativa encerrada ainda.</p>}
        </section>
        <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 'var(--fs-14)' }}>{items.length} {plural(items.length, 'iniciativa', 'iniciativas')} no projeto.</p>
      </div>
      {deck && <InitiativeDeck projectId={project.id} people={people} me={me} products={products} cycle={cycle} onStale={refresh} draft={draft} onDraftChange={setDraft} onClose={() => setDeck(false)} onSaved={(id) => {
        // a carta nova voa até a lista e só então a pessoa segue para a conferência dela
        const plays = tab === 'ABERTA' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (plays) capture();
        setDeck(false); refresh();
        window.setTimeout(() => push(`/p/${project.id}/iniciativas/${id}`), plays ? 1500 : 0);
      }} />}
    </div>
  );
}
