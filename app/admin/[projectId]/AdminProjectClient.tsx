'use client';
import { AddCard } from '@/components/ds/Card';
import { FilterPill } from '@/components/ds/FilterPill';
import { useState } from 'react';
import { AppHeader, DEFAULT_AVATAR } from '@/components/ds/AppHeader';
import { AdminBanner, AdminCard, type BannerView } from '@/components/admin/AdminBanner';
import { AvatarIcon, IconBars, IconBino, IconBuild, IconCycle, IconDeck, IconRank, IconUsers } from '@/components/ds/icons/AdminIcons';
import { CycleDeck } from '@/components/admin/CycleDeck';
import type { ManagedUser } from '@/components/admin/AdminUserDeck';
import { CYCLE_NAME, type CycleMonths } from '@/lib/cycles';
import { UserDeck, type UserData, type UserDraft } from '@/components/admin/UserDeck';
import { ProjectDataDeck, type ProjectDataDraft } from '@/components/admin/ProjectDataDeck';
import { CategoryDeck, type CategoryDraft, type CategoryView } from '@/components/admin/CategoryDeck';
import { PositionDeck, type PositionDraft } from '@/components/admin/PositionDeck';
import type { PositionView } from '@/lib/positions';
import { LeadershipDeck, type LeadershipDraft, type LeadershipView, type LeadPerson, type LeadSquad } from '@/components/admin/LeadershipDeck';
import { Avatar, type AvatarConfig } from '@/components/avatar/Avatar';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';

type Tab = 'lid' | 'pos' | 'hab' | 'dados';
type Deck = { kind: 'user' } | { kind: 'cycles' } | { kind: 'lead'; editing: LeadershipView | null } | { kind: 'pos'; editing: PositionView | null } | { kind: 'cat'; editing: CategoryView | null } | { kind: 'dados'; step: number };
const plural = (n: number, a: string, b: string) => (n === 1 ? a : b);
const pad = (n: number) => String(n).padStart(2, '0');

export function AdminProjectClient({ user, project, positions, categories, looseSkills, looseItems, leaderships, squads, people, drafts, managedUsers, initialTab = 'lid' }: {
  /** a aba em que a tela abre */ initialTab?: Tab;
  managedUsers: ManagedUser[];
  user: UserData; project: { id: string; name: string; segment: string; indicators: string[]; competitors: string[]; cycleMonths: CycleMonths }; positions: PositionView[]; categories: CategoryView[]; looseSkills: string[]; looseItems: { id: string; name: string }[];
  leaderships: LeadershipView[]; squads: LeadSquad[]; people: LeadPerson[]; drafts: { leadership: LeadershipDraft | null; category: CategoryDraft | null; position: PositionDraft | null; pdata: ProjectDataDraft | null; udata: UserDraft | null };
}) {
  const { go, refresh } = useCoopsRouter();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [dLead, setDLead] = useState(drafts.leadership);
  const [dPos, setDPos] = useState(drafts.position);
  const [dCat, setDCat] = useState(drafts.category);
  const [dData, setDData] = useState(drafts.pdata);
  const [dUser, setDUser] = useState(drafts.udata);
  const meAvatar = { ...DEFAULT_AVATAR_CFG, ...(user.avatar ?? DEFAULT_AVATAR) };
  // carta nova (liderança/posição/categoria) voa da sheet até o grid
  const { gridRef, capture } = useDeckEntry([...leaderships.map((l) => l.id), ...positions.map((p) => p.id), ...categories.map((c) => c.id)]);
  const done = () => { if ((deck?.kind === 'lead' || deck?.kind === 'pos' || deck?.kind === 'cat') && !deck.editing) capture(); setDeck(null); refresh(); };
  const dataInitial = { name: project.name, segment: project.segment, indicators: project.indicators, competitors: project.competitors };

  const banner: Record<Tab, { view: BannerView; title: string; desc: string; cta: { label: string; onClick: () => void } }> = {
    lid: { view: 'lid', title: 'Liderança', desc: 'Quem lidera cada time no projeto. Toque numa carta para associar squads e pessoas.', cta: { label: '+ Adicionar liderança', onClick: () => setDeck({ kind: 'lead', editing: null }) } },
    pos: { view: 'pos', title: 'Posições e níveis', desc: 'As posições do time, os níveis de cada uma e o que cada nível entrega. As pessoas veem o seu nível e o próximo.', cta: { label: '+ Posição', onClick: () => setDeck({ kind: 'pos', editing: null }) } },
    hab: { view: 'hab', title: 'Categorias de skill', desc: 'As categorias e skills que aparecem no deck de Skills de cada pessoa do projeto.', cta: { label: '+ Nova categoria', onClick: () => setDeck({ kind: 'cat', editing: null }) } },
    dados: { view: 'dados', title: 'Dados do projeto', desc: 'Segmento, indicadores-chave e concorrentes: tudo isso alimenta o deck da empresa.', cta: { label: 'Editar dados do projeto', onClick: () => setDeck({ kind: 'dados', step: 0 }) } },
  };
  const b = banner[tab];
  const tabs: [Tab, string][] = [['lid', `Liderança · ${leaderships.length}`], ['pos', `Posições e níveis · ${positions.length}`], ['hab', `Categorias de skill · ${categories.length}`], ['dados', 'Dados do projeto']];
  const leadFoot = (l: LeadershipView) => `${l.title || 'Sem cargo'} · ${l.squadIds.length ? l.squadIds.map((id) => squads.find((s) => s.id === id)?.name).filter(Boolean).join(', ') : 'nenhum squad ainda'}`;

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <AdminBanner view={b.view} title={b.title} desc={`${project.name} · ${b.desc}`} meAvatar={meAvatar} onMe={() => setDeck({ kind: 'user' })} back={{ href: '/admin', label: 'Todos os projetos' }} cta={b.cta} />
        <div role="tablist" aria-label="Administração do projeto" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
          {tabs.map(([id, text]) => { const on = tab === id; return <FilterPill key={id} on={on} onClick={() => setTab(id)}>{text}</FilterPill>; })}
        </div>

        <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          {tab === 'lid' && <>
            {leaderships.map((l) => (
              <AdminCard key={l.id} cardId={l.id} bg="var(--deck-skills)" icon={<AvatarIcon bg={(l.avatar as AvatarConfig | null)?.bg ?? 'var(--lilac-300)'}><Avatar {...DEFAULT_AVATAR_CFG} {...(l.avatar ?? {})} crown={false} size={52} label="" /></AvatarIcon>}
                big={pad(l.memberIds.length)} bigLabel={l.memberIds.length === 1 ? 'PESSOA REPORTA' : 'PESSOAS REPORTAM'} tag={l.invited ? 'CONVITE PENDENTE' : undefined} kicker="LIDERANÇA" title={l.name} foot={leadFoot(l)} aria={`Associar squads e pessoas a ${l.name}`} onClick={() => setDeck({ kind: 'lead', editing: l })} />
            ))}
            <AddCard title="Adicionar liderança" sub="Crie o acesso de uma pessoa e associe squads e membros" onClick={() => setDeck({ kind: 'lead', editing: null })} />
          </>}
          {tab === 'pos' && <>
            {positions.map((p) => { const miss = p.levels.filter((l) => !l.responsibilities.trim()).length; return (
              <AdminCard key={p.id} cardId={p.id} bg="var(--deck-agente)" icon={<IconRank bg="var(--deck-agente)" />} big={pad(p.levels.length)} bigLabel={plural(p.levels.length, 'NÍVEL', 'NÍVEIS')} tag={miss ? `${miss} ${plural(miss, 'NÍVEL', 'NÍVEIS')} SEM DESCRIÇÃO` : undefined}
                kicker="POSIÇÃO" title={p.name} foot={p.levels.map((l) => l.name).join(' → ')} aria={`Ver e editar a posição ${p.name}`} onClick={() => setDeck({ kind: 'pos', editing: p })} />
            ); })}
            <AddCard title="Nova posição" sub="Crie a posição, os níveis e o que cada nível entrega" onClick={() => setDeck({ kind: 'pos', editing: null })} />
          </>}
          {tab === 'hab' && <>
            {categories.map((c) => (
              <AdminCard key={c.id} cardId={c.id} bg="var(--deck-brain)" icon={<IconDeck bg="var(--deck-brain)" />} big={pad(c.skills.length)} bigLabel={c.skills.length === 1 ? 'SKILL' : 'SKILLS'} kicker="CATEGORIA" title={c.name} foot={c.skills.join(', ')} aria={`Editar a categoria ${c.name}`} onClick={() => setDeck({ kind: 'cat', editing: c })} />
            ))}
            <AddCard title="Nova categoria" sub="Agrupe skills que aparecem no deck de Skills do time" onClick={() => setDeck({ kind: 'cat', editing: null })} />
          </>}
          {tab === 'dados' && <>
            <AdminCard bg="var(--deck-saude)" icon={<IconBuild />} big="01" bigLabel="EMPRESA" kicker={project.segment.toUpperCase()} title={project.name} foot="Nome e segmento da empresa" aria="Editar empresa e segmento" onClick={() => setDeck({ kind: 'dados', step: 0 })} />
            <AdminCard bg="var(--deck-skills)" icon={<IconBars />} big={pad(project.indicators.length)} bigLabel={project.indicators.length === 1 ? 'INDICADOR' : 'INDICADORES'} kicker="INDICADORES-CHAVE" title="Indicadores-chave" foot={project.indicators.join(', ') || 'Nenhum ainda'} aria="Editar indicadores-chave" onClick={() => setDeck({ kind: 'dados', step: 1 })} />
            <AdminCard bg="var(--deck-brain)" icon={<IconBino bg="var(--deck-brain)" />} big={pad(project.competitors.length)} bigLabel={project.competitors.length === 1 ? 'CONCORRENTE' : 'CONCORRENTES'} kicker="MERCADO" title="Concorrentes" foot={project.competitors.join(', ') || 'Nenhum ainda'} aria="Editar concorrentes" onClick={() => setDeck({ kind: 'dados', step: 2 })} />
            <AdminCard bg="var(--deck-agente)" icon={<IconCycle bg="var(--deck-agente)" />} big={String(project.cycleMonths).padStart(2, '0')} bigLabel="MESES" kicker="CICLOS" title="Duração dos ciclos" foot={`${CYCLE_NAME[project.cycleMonths]} · o histórico guarda cada ciclo`} aria="Editar a duração dos ciclos" onClick={() => setDeck({ kind: 'cycles' })} />
            <AdminCard bg="var(--lilac-300)" icon={<IconUsers bg="var(--lilac-300)" />} big={pad(managedUsers.length)} bigLabel={managedUsers.length === 1 ? 'USUÁRIO' : 'USUÁRIOS'} kicker="ACESSOS" title="Usuários" foot={managedUsers.map((m) => m.name).join(', ') || 'Edite dados e senha, bloqueie o acesso ou exclua'} aria="Abrir o deck de usuários" onClick={() => go(`/admin/${project.id}/usuarios`)} />
          </>}
        </div>
        {tab === 'hab' && looseSkills.length > 0 && (
          <p style={{ margin: 0, fontSize: 'var(--fs-14)', color: 'var(--ink-300)', lineHeight: 1.5 }}>{looseSkills.length} {plural(looseSkills.length, 'skill do projeto está', 'skills do projeto estão')} sem categoria: {looseSkills.join(', ')}.</p>
        )}
      </div>

      {deck?.kind === 'cycles' && <CycleDeck projectId={project.id} current={project.cycleMonths} onClose={() => setDeck(null)} onSaved={done} />}
      {deck?.kind === 'user' && <UserDeck user={user} draft={dUser} onDraftChange={setDUser} onClose={() => setDeck(null)} onSaved={done} />}
      {deck?.kind === 'lead' && <LeadershipDeck key={deck.editing?.id ?? 'new'} projectId={project.id} editing={deck.editing} squads={squads} people={people} draft={dLead} onDraftChange={setDLead} onClose={() => setDeck(null)} onSaved={done} />}
      {deck?.kind === 'pos' && <PositionDeck key={deck.editing?.id ?? 'new'} projectId={project.id} editing={deck.editing} positions={positions} draft={dPos} onDraftChange={setDPos} onClose={() => setDeck(null)} onSaved={done} />}
      {deck?.kind === 'cat' && <CategoryDeck key={deck.editing?.id ?? 'new'} projectId={project.id} editing={deck.editing} loose={looseSkills} looseItems={looseItems} otherSkills={categories.filter((c) => c.id !== (deck.editing?.id ?? null)).flatMap((c) => c.skills)} draft={dCat} onDraftChange={setDCat} onClose={() => setDeck(null)} onSaved={done} />}
      {deck?.kind === 'dados' && <ProjectDataDeck key={deck.step} projectId={project.id} initial={dataInitial} draft={{ form: dData?.form ?? dataInitial, step: deck.step }} onDraftChange={setDData} onClose={() => setDeck(null)} onSaved={done} />}
    </div>
  );
}
