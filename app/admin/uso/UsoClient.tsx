'use client';
import { useId, type ReactNode } from 'react';
import { AdminBanner } from '@/components/admin/AdminBanner';
import { UsageBars } from '@/components/admin/UsageBars';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { AppHeader, DEFAULT_AVATAR } from '@/components/ds/AppHeader';
import { Card, CardFoot, CardKicker, CardTitle, CardTop } from '@/components/ds/Card';
import { EmptyBox, EmptyPanel } from '@/components/ds/EmptyState';
import { FilterPill } from '@/components/ds/FilterPill';
import { IconBars } from '@/components/ds/icons/AdminIcons';
import { DeliveryCardIcon } from '@/components/ds/icons/BannerIcons';
import { EventTypeIcon } from '@/components/ds/icons/EventTypeIcon';
import { InitiativeIcon } from '@/components/ds/icons/InitiativeIcon';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { MONTHS, MONTHS_LONG, plural } from '@/lib/format';
import type { Part, Usage } from '@/lib/usage';

const LILAC = 'var(--lilac-300)';
const TITLES = { checkins: 'Check-in no mês', items: 'Combinados retomados', initiatives: 'Iniciativas em conjunto e com resultado' };
const monthOf = (iso: string) => { const [y, m] = iso.split('-').map(Number); return { y, name: MONTHS_LONG[m - 1], short: MONTHS[m - 1], january: m === 1 }; };
const Glyph = ({ d }: { d: string }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

/** A carta de um sinal: só informa. `what` completa "18 de 22 …" e `none` diz o que é um mês sem total, para o leitor de tela. */
function Signal({ title, icon, months, parts, label, noneLabel, what, none, foot }: { title: string; icon: ReactNode; months: string[]; parts: Part[]; label: string; noneLabel: string; what: string; none: string; foot: string[] }) {
  const id = useId(), last = months.length - 1, now = parts[last], before = parts[last - 1], current = monthOf(months[last]);
  return (
    <Card as="article" size="grow" bg={LILAC} className="us-card coops-enter ad-hv coops-icdemo" aria-labelledby={id}>
      <CardTop icon={icon} big={now.total ? String(now.n) : '–'} bigLabel={now.total ? label : noneLabel} />
      <CardKicker>{current.name.toUpperCase()} DE {current.y} · ATÉ HOJE</CardKicker>
      <div className="us-head">
        <h2 id={id}><CardTitle>{title}</CardTitle></h2>
        <span className="us-before">Em {monthOf(months[last - 1]).name}: {before.total ? <>{before.n} de {before.total}<span className="us-sr"> {what}</span></> : 'sem registro'}</span>
      </div>
      <UsageBars label="Últimos seis meses" bars={months.map((iso, i) => {
        const m = monthOf(iso), { n, total } = parts[i], isNow = i === last;
        return { label: m.short, note: isNow ? 'até hoje' : m.january ? String(m.y) : undefined, n, total, now: isNow, text: `${m.name} de ${m.y}${isNow ? ', até hoje' : ''}: ${total ? `${n} de ${total} ${what}` : none}` };
      })} />
      <CardFoot lines={0}>{foot.map((t) => <span key={t}>{t}</span>)}</CardFoot>
    </Card>
  );
}
const Empty = ({ title, d, children }: { title: string; d: string; children: string }) => <EmptyBox card title={title} icon={<Glyph d={d} />}><span className="us-empty">{children}</span></EmptyBox>;

function Signals({ usage, all }: { usage: Usage; all: boolean }) {
  const { months: ms, stale, projects } = usage, months = ms.map((m) => m.month), now = ms[ms.length - 1];
  const { checkins, items, initiatives } = now;
  return (
    <div className="us-grid">
      {ms.some((m) => m.checkins.n) ? (
        <Signal title={TITLES.checkins} icon={<EventTypeIcon type="CHECKIN" />} months={months} parts={ms.map((m) => m.checkins)}
          label={`DE ${checkins.total} ${plural(checkins.total, 'PESSOA', 'PESSOAS')}`} noneLabel="NINGUÉM NO PROJETO" what="pessoas com check-in" none="ninguém no projeto"
          foot={[stale ? `${stale} ${plural(stale, 'pessoa está', 'pessoas estão')} hoje há 30 dias ou mais sem check-in` : 'Hoje, ninguém está há 30 dias ou mais sem check-in',
            ...(all ? [`Houve check-in em ${now.activeProjects} de ${projects} ${plural(projects, 'projeto', 'projetos')} neste mês`] : [])]} />
      ) : <Empty title={TITLES.checkins} d="M3 5h18v11h-10l-4 4v-4H3z">{ms.some((m) => m.checkins.total) ? 'Nenhum check-in nestes seis meses. O sinal começa no primeiro check-in com alguém do time.' : 'Ainda não há pessoas no time. Monte o time e faça o primeiro check-in para o sinal começar.'}</Empty>}
      {ms.some((m) => m.items.total) ? (
        <Signal title={TITLES.items} icon={<DeliveryCardIcon bg={LILAC} />} months={months} parts={ms.map((m) => m.items)}
          label={`${plural(items.n, 'FEITO', 'FEITOS')} DE ${items.total}`} noneLabel="NADA RETOMADO" what="retomados foram feitos" none="nada retomado"
          foot={[items.total ? `${items.open} ${plural(items.open, 'continua', 'continuam')} · ${items.dropped} ${plural(items.dropped, 'não vale', 'não valem')} mais` : 'Nenhum pedido ou combinado voltou em um check-in neste mês até hoje']} />
      ) : <Empty title={TITLES.items} d="M4 12l5 5L20 6">Nenhum pedido ou combinado voltou nestes seis meses. Registre um no check-in e, no seguinte, diga o que aconteceu com ele.</Empty>}
      {ms.some((m) => m.initiatives.total) ? (
        <Signal title={TITLES.initiatives} icon={<InitiativeIcon />} months={months} parts={ms.map((m) => m.initiatives)}
          label={`DE ${initiatives.total} ${plural(initiatives.total, 'ENCERRADA', 'ENCERRADAS')}`} noneLabel="NENHUMA ENCERRADA" what="encerradas com mais de uma pessoa e resultado" none="nenhuma encerrada"
          foot={[initiatives.total ? `${initiatives.shared} com mais de uma pessoa · ${initiatives.withResult} com resultado registrado` : 'Nenhuma iniciativa foi encerrada neste mês até hoje']} />
      ) : <Empty title={TITLES.initiatives} d="M6 21V4M6 5h12l-3 4 3 4H6">Nenhuma iniciativa foi encerrada nestes seis meses. Ao encerrar uma, registre quem participou e se o resultado veio.</Empty>}
    </div>
  );
}

/** Cada frase repete uma regra de lib/usage.ts: mudou lá, muda aqui. */
const HOW: [string, string][] = [
  [TITLES.checkins, 'Cada pessoa conta uma vez por projeto, mesmo com dois check-ins. O total é quem estava no projeto em algum momento do mês, contando do cadastro da pessoa no projeto, ou teve check-in no mês. Inclui quem já saiu. O dono do projeto não entra. Os 30 dias sem check-in valem para quem está no projeto hoje. Para quem nunca teve check-in, eles começam no cadastro.'],
  [TITLES.items, 'São os pedidos e combinados que voltaram em um check-in do mês. A barra mostra os que foram feitos. Um item que continua volta no check-in seguinte e conta de novo, uma vez em cada um. Check-ins registrados antes de 29/12/2026 não guardavam a retomada e ficam fora deste sinal.'],
  [TITLES.initiatives, 'O total são as encerradas no mês, sem as canceladas. Contam as que têm mais de uma pessoa e resultado: veio, veio em parte ou não veio. “Ainda é cedo” ou sem resposta não vale como resultado. Se o resultado for registrado depois, o número do mês do encerramento muda. Iniciativa reaberta sai da conta.'],
  ['Como ler as barras', 'A altura toda é o total do mês. Barra sem preenchimento é zero. Traço é mês sem nada a contar. Listras são o mês em andamento, até hoje. Os meses seguem o horário de Brasília. Check-in arquivado e projeto excluído não entram, nem nos meses que já passaram.'],
];

export function UsoClient({ user, projects, coopsTeam, selected, usage }: {
  user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; projects: { id: string; name: string }[]; coopsTeam: boolean;
  /** '' (todos os seus), 'coops' ou o id de um projeto */ selected: string; /** nulo: sem projeto no recorte */ usage: Usage | null;
}) {
  const { go } = useCoopsRouter(), how = useId();
  const scopes: [string, string][] = [['', 'Todos os seus projetos'], ...(projects.length > 1 ? projects.map((p): [string, string] => [p.id, p.name]) : []), ...(coopsTeam ? [['coops', 'Toda a Coops'] as [string, string]] : [])];
  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <AdminBanner view="uso" title="Sinais de uso" desc="As conversas acontecem, o combinado volta e as iniciativas terminam com resultado? Três sinais, mês a mês, somados do que já está registrado." back={{ href: '/admin', label: 'Administração' }} meAvatar={{ ...DEFAULT_AVATAR_CFG, ...(user.avatar ?? DEFAULT_AVATAR) }} />
        {scopes.length > 1 && <div role="tablist" aria-label="De onde vêm os sinais" className="us-pills">{scopes.map(([id, name]) => <FilterPill key={id} on={selected === id} href={id ? `/admin/uso?projeto=${id}` : '/admin/uso'}>{name}</FilterPill>)}</div>}
        {usage ? <>
          <Signals key={selected} usage={usage} all={selected === 'coops'} />
          <section className="us-how" aria-labelledby={how}>
            <h2 id={how}>Como cada número é contado</h2>
            <dl>{HOW.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
          </section>
        </> : <div style={{ display: 'flex' }}><EmptyPanel kicker="SEM PROJETO" title="Os sinais começam em um projeto" text="Crie o primeiro projeto e monte o time. Os números aparecem com os check-ins e as iniciativas." cta="Criar projeto" onClick={() => go('/admin')} visual={<IconBars size={120} stroke={LILAC} />} /></div>}
      </div>
    </div>
  );
}
