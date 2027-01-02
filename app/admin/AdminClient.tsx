'use client';
import { AddCard } from '@/components/ds/Card';
import { FilterPill } from '@/components/ds/FilterPill';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppHeader, DEFAULT_AVATAR } from '@/components/ds/AppHeader';
import { AdminBanner, AdminCard } from '@/components/admin/AdminBanner';
import { AvatarIcon, IconBars, IconBrief, IconDownload, IconHeart, IconIdCard, IconPlug, isFinSegment } from '@/components/ds/icons/AdminIcons';
import { UserDeck, type UserData, type UserDraft } from '@/components/admin/UserDeck';
import { MyDataSheet } from '@/components/admin/MyDataSheet';
import { DeleteAccountSheet } from '@/components/admin/DeleteAccountSheet';
import { McpDeck } from '@/components/admin/McpDeck';
import { ProjectDeck, type ProjectDraft } from '@/components/wizard/ProjectDeck';
import { Avatar } from '@/components/avatar/Avatar';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';
import type { DeletionStatus } from '@/lib/privacy/types';
import { request } from '@/components/net/request';

type AdminProject = { id: string; name: string; segment: string; tagline: string; counts: { squads: number; people: number; initiatives: number }; leaderships: number; positions: number; categories: number };
const plural = (n: number, a: string, b: string) => (n === 1 ? a : b);
const pad = (n: number) => String(n).padStart(2, '0');

export function AdminClient({ user, projects, claude, startOnMe, coopsTeam, projectDraft: pd0, userDraft: ud0 }: { user: UserData; projects: AdminProject[]; /** conexão do próprio Claude (só o IC; o manager usa Integrações) */ claude: { connected: boolean; open: boolean } | null; /** abre já em Meus dados */ startOnMe: boolean; /** equipe da Coops: vê os sinais de uso mesmo sem projeto próprio */ coopsTeam: boolean; projectDraft: ProjectDraft | null; userDraft: UserDraft | null }) {
  const { go, refresh } = useCoopsRouter();
  const router = useRouter(); // sem a cortina: a página é a mesma
  const isManager = user.role === 'MANAGER';
  const [tab, setTab] = useState<'projetos' | 'meus-dados'>(isManager && !startOnMe ? 'projetos' : 'meus-dados');
  const [deck, setDeck] = useState<'user' | 'project' | 'claude' | 'baixar' | 'excluir' | null>(claude?.open ? 'claude' : null);
  const [projectDraft, setProjectDraft] = useState(pd0);
  const [userDraft, setUserDraft] = useState(ud0);
  const meAvatar = { ...DEFAULT_AVATAR_CFG, ...(user.avatar ?? DEFAULT_AVATAR) };
  const { gridRef, capture } = useDeckEntry(projects.map((p) => p.id));
  const done = () => { if (deck === 'project') capture(); setDeck(null); refresh(); };
  // tira o ?claude=1 do endereço, para recarregar não reabrir o deck; os dois caminhos atualizam o estado da carta
  const closeClaude = () => { setDeck(null); if (window.location.search) router.replace('/admin', { scroll: false }); else refresh(); };
  // situação do pedido de exclusão, para a carta e a folha
  const [deletion, setDeletion] = useState<DeletionStatus | null>(null), [deletionFailed, setDeletionFailed] = useState(false);
  const loadDeletion = useCallback(async () => {
    setDeletionFailed(false);
    try { const r = await request('/api/me/deletion', { cache: 'no-store' }); if (!r.ok) throw new Error(); setDeletion(await r.json()); } catch { setDeletion(null); setDeletionFailed(true); }
  }, []);
  // a novidade aberta com a Administração já na tela
  useEffect(() => { if (startOnMe) setTab('meus-dados'); }, [startOnMe]);
  useEffect(() => { if (tab === 'meus-dados') void loadDeletion(); }, [tab, loadDeletion]);
  const asked = deletion?.deletion ?? null, approved = asked?.projects.filter((p) => p.answered).length ?? 0;
  const view = tab === 'projetos' ? 'admin' : 'me';

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <AdminBanner view={view} meAvatar={meAvatar} onMe={() => setTab('meus-dados')} back={{ href: '/hub', label: 'Hub de projetos' }}
          title={view === 'admin' ? 'Administração' : 'Meus dados'}
          desc={view === 'admin' ? 'Seus projetos, quem lidera cada time, as skills que o time desenvolve e os dados da empresa.' : 'Como você aparece no Coops: nome, cargo, e-mail e avatar.'}
          cta={view === 'admin' ? { label: '+ Novo projeto', onClick: () => setDeck('project') } : { label: 'Editar meus dados', onClick: () => setDeck('user') }} />
        {isManager && (
          <div role="tablist" aria-label="Administração" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
            {([['projetos', `Projetos · ${projects.length}`], ['meus-dados', 'Meus dados']] as const).map(([id, text]) => {
              const on = tab === id;
              return <FilterPill key={id} on={on} onClick={() => setTab(id)}>{text}</FilterPill>;
            })}
          </div>
        )}
        <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
          {view === 'admin' ? <>
            {projects.map((p) => (
              <AdminCard key={p.id} cardId={p.id} bg="var(--lilac-300)" icon={isFinSegment(p.segment) ? <IconBrief bg="var(--lilac-300)" /> : <IconHeart bg="var(--lilac-300)" />} big={pad(p.counts.squads)} bigLabel={p.counts.squads === 1 ? 'SQUAD' : 'SQUADS'} kicker={p.segment.toUpperCase()} title={p.name}
                foot={`${p.leaderships} ${plural(p.leaderships, 'liderança', 'lideranças')} · ${p.positions} ${plural(p.positions, 'posição', 'posições')} · ${p.categories} ${plural(p.categories, 'categoria', 'categorias')} de skill · Gerenciar o projeto →`} aria={`Gerenciar o projeto ${p.name}`}
                onClick={() => go(`/admin/${p.id}`)} />
            ))}
            {(projects.length > 0 || coopsTeam) && <AdminCard bg="var(--paper)" icon={<IconBars />} big="3" bigLabel="SINAIS" kicker="MÊS A MÊS" title="Sinais de uso" foot="Check-ins, combinados retomados e iniciativas com resultado" aria="Abrir os sinais de uso" onClick={() => go('/admin/uso')} />}
            <AddCard title="Novo projeto" sub="Empresa, estratégia, skills e mercado em um só deck" onClick={() => setDeck('project')} />
          </> : (<>
            <AdminCard bg="var(--deck-agente)" icon={<AvatarIcon bg={meAvatar.bg ?? 'var(--lilac-300)'}><Avatar {...meAvatar} crown={false} size={52} label="" /></AvatarIcon>} big={pad(isManager ? projects.length : 1)} bigLabel={isManager ? (projects.length === 1 ? 'PROJETO' : 'PROJETOS') : 'PERFIL'}
              kicker={user.role === 'MANAGER' ? 'MANAGER' : 'IC'} title={user.name} foot={`${user.title || 'Sem cargo'} · ${user.email}`} aria="Editar meus dados" onClick={() => setDeck('user')} />
            {isManager && <AdminCard bg="var(--deck-saude)" icon={<IconPlug bg="var(--deck-saude)" />} big="MCP" bigLabel="SEU CLAUDE" kicker="INTEGRAÇÕES" title="Claude, frentes da análise e Figma" foot="A análise das iniciativas roda no Claude de cada pessoa. Conecte o seu e escolha as frentes" aria="Abrir as integrações" onClick={() => go('/admin/integracoes')} />}
            {claude && <AdminCard bg="var(--deck-saude)" icon={<IconPlug bg="var(--deck-saude)" />} big={claude.connected ? 'ON' : 'OFF'} bigLabel="CONEXÃO" kicker="AGENTE" title="Seu Claude" foot={claude.connected ? 'Conectado. Toque para ver ou revogar as conexões' : 'A análise das iniciativas roda no seu Claude. Toque para conectar'} aria={claude.connected ? 'Gerenciar a conexão do seu Claude' : 'Conectar o seu Claude'} onClick={() => setDeck('claude')} />}
            <AdminCard bg="var(--lilac-300)" icon={<IconDownload bg="var(--lilac-300)" />} big="2" bigLabel="FORMATOS" kicker="PRIVACIDADE" title="Baixar meus dados" foot="Um arquivo para ler e um para levar a outro sistema" aria="Baixar meus dados" onClick={() => setDeck('baixar')} />
            <AdminCard bg="var(--deck-jornada)" icon={<IconIdCard bg="var(--deck-jornada)" />} big={asked && !asked.refused ? `${approved}/${asked.projects.length}` : ''} bigLabel="APROVAÇÕES" kicker="CONTA" title="Excluir minha conta" aria="Excluir minha conta"
              foot={!asked ? 'Veja o que some e o que fica antes de pedir' : asked.refused ? 'Seu pedido foi recusado. Toque para ler o motivo' : 'Pedido em andamento. Toque para ver a situação ou desistir'} onClick={() => { setDeck('excluir'); void loadDeletion(); }} />
          </>)}
        </div>
      </div>
      {deck === 'user' && <UserDeck user={user} draft={userDraft} onDraftChange={setUserDraft} onClose={() => setDeck(null)} onSaved={done} />}
      {deck === 'baixar' && <MyDataSheet onClose={() => setDeck(null)} />}
      {deck === 'excluir' && <DeleteAccountSheet status={deletion} failed={deletionFailed} isManager={isManager} onStatus={setDeletion} onReload={loadDeletion} onPassed={() => { void loadDeletion(); refresh(); }} onClose={() => setDeck(null)} />}
      {deck === 'claude' && <McpDeck onClose={closeClaude} />}
      {deck === 'project' && <ProjectDeck mode="create" draft={projectDraft} onDraftChange={setProjectDraft} onClose={() => setDeck(null)} onSaved={done} />}
    </div>
  );
}
