import type { ReactNode } from 'react';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import { Card, CardFoot, CardKicker, CardTitle, CardTop } from '@/components/ds/Card';
import { DeliveryCardIcon } from '@/components/ds/icons/BannerIcons';
import { label } from '@/components/ds/tokens';
import { STATUS_LABEL } from '@/lib/format';
import { toolById } from '@/lib/tools';
import { conversaDoCaminho } from '@/lib/initiativeThreads';
import { CommentButton } from './Conversation';
import type { Conversations } from './useConversations';

export type MesaPath = { toolId: string; tool: string; id: string; title: string; nextStep: string; note: string; /** quem escolheu; nulo nas decisões antigas */ decidedBy: string | null };
export type MesaDelivery = { id: string; title: string; status: string; personId: string; person: string };

/** Várias pessoas registram a mesma entrega no próprio perfil: mesmo título e status viram uma carta só, com os nomes. */
export function groupDeliveries(list: MesaDelivery[]) {
  const groups = new Map<string, { id: string; title: string; status: string; people: { id: string; name: string }[] }>();
  for (const d of list) {
    const key = `${d.status}|${d.title.trim().toLowerCase()}`;
    const g = groups.get(key) ?? { id: d.id, title: d.title, status: d.status, people: [] };
    if (!g.people.some((p) => p.id === d.personId)) g.people.push({ id: d.personId, name: d.person });
    groups.set(key, g);
  }
  return [...groups.values()];
}

const Section = ({ title, sub, children }: { title: string; sub: string; children: ReactNode }) => (
  <section aria-label={title} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 'var(--sp-8)' }}>
      <h2 style={{ margin: 0, fontSize: 'var(--fs-22)', fontWeight: 700 }}>{title}</h2>
      <span style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>{sub}</span>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>{children}</div>
  </section>
);

/** O que chega à mesa por outros caminhos: as cartas "Para a mesa" do deck de ferramentas e as entregas ligadas à iniciativa. */
export function MesaLigacoes({ projectId, initiativeId, paths, deliveries, own, closed, talks, onTalk }: { closed: boolean; talks: Conversations; onTalk: (thread: string) => void; projectId: string; initiativeId: string; paths: MesaPath[]; deliveries: MesaDelivery[]; /** o IC só recebe as próprias entregas */ own: boolean }) {
  const open = (personId: string) => `/p/${projectId}/pessoas/${personId}/entregas`;
  return (<>
    {paths.length > 0 && (
      <Section title="Caminhos escolhidos" sub="Vieram do deck de ferramentas. Ficam com o time: não entram na análise.">
        {paths.map((p) => (
          <Card key={p.id} as="article" className="coops-enter" size="free" bg={toolById(p.toolId)?.bg ?? 'var(--lilac-300)'}>
            <span style={label(11, '0.08em')}>{p.tool.toUpperCase()}</span>
            <CoopsLink href={`/p/${projectId}/iniciativas/${initiativeId}/momento?deck=${encodeURIComponent(p.toolId)}&carta=${p.id}`} aria-label={`Abrir o caminho ${p.title}, de ${p.tool}`} className="co-path"><CardTitle>{p.title}</CardTitle></CoopsLink>
            {p.note && <span className="ds-clamp" style={{ ['--lines' as string]: 4, fontSize: 'var(--fs-14)', lineHeight: 1.4 }}><b>Nota:</b> {p.note}</span>}
            <span style={{ marginTop: 'auto', width: '100%' }}><CardFoot lines={0}>
              <span className="ds-clamp" style={{ ['--lines' as string]: 3 }}><b>Próximo passo:</b> {p.nextStep}</span>
              {p.decidedBy && <span style={{ overflowWrap: 'anywhere' }}>Escolhido por {p.decidedBy}</span>}
            </CardFoot></span>
            <span><CommentButton thread={conversaDoCaminho(p.id)} title={p.title} talks={talks} closed={closed} onOpen={onTalk} /></span>
          </Card>
        ))}
      </Section>
    )}
    {deliveries.length > 0 && (
      <Section title="Entregas ligadas" sub={own ? 'O que esta iniciativa leva para o seu perfil.' : 'O que esta iniciativa leva para o perfil de cada pessoa.'}>
        {groupDeliveries(deliveries).map(({ people, ...d }) => (
          <Card key={d.id} size={people.length > 1 ? 'free' : 'low'} bg="var(--deck-agente)" {...(people.length > 1 ? { as: 'article' as const, className: 'coops-enter', style: { minHeight: 260 } } : { href: open(people[0].id), 'aria-label': `Abrir as entregas de ${people[0].name}: ${d.title}` })}>
            <CardTop icon={<DeliveryCardIcon />} />
            <CardKicker>ENTREGA · {STATUS_LABEL[d.status as keyof typeof STATUS_LABEL] ?? d.status}</CardKicker>
            <CardTitle lines={2}>{d.title}</CardTitle>
            {people.length === 1 ? <CardFoot lines={1}>{people[0].name}</CardFoot> : (
              <CardFoot lines={0}>
                <span style={{ display: 'flex', flexWrap: 'wrap', columnGap: 'var(--sp-16)' }}>
                  {people.map((p) => <CoopsLink key={p.id} href={open(p.id)} aria-label={`Abrir as entregas de ${p.name}: ${d.title}`} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--ink-900)', textDecoration: 'underline', overflowWrap: 'anywhere' }}>{p.name}</CoopsLink>)}
                </span>
              </CardFoot>
            )}
          </Card>
        ))}
      </Section>
    )}
  </>);
}
