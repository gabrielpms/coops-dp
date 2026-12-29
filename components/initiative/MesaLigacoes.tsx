import type { ReactNode } from 'react';
import { Card, CardFoot, CardKicker, CardTitle, CardTop } from '@/components/ds/Card';
import { DeliveryCardIcon } from '@/components/ds/icons/BannerIcons';
import { label } from '@/components/ds/tokens';
import { STATUS_LABEL } from '@/lib/format';
import { toolById } from '@/lib/tools';

export type MesaPath = { toolId: string; tool: string; id: string; title: string; nextStep: string; note: string };
export type MesaDelivery = { id: string; title: string; status: string; personId: string; person: string; /** manager do projeto ou a própria pessoa */ canOpen: boolean };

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
export function MesaLigacoes({ projectId, initiativeId, paths, deliveries }: { projectId: string; initiativeId: string; paths: MesaPath[]; deliveries: MesaDelivery[] }) {
  return (<>
    {paths.length > 0 && (
      <Section title="Caminhos escolhidos" sub="Vieram do deck de ferramentas. Ficam com o time: não entram na análise.">
        {paths.map((p) => (
          <Card key={p.id} size="free" bg={toolById(p.toolId)?.bg ?? 'var(--lilac-300)'} href={`/p/${projectId}/iniciativas/${initiativeId}/momento?deck=${encodeURIComponent(p.toolId)}&carta=${p.id}`} aria-label={`Abrir o caminho ${p.title}, de ${p.tool}`}>
            <span style={label(11, '0.08em')}>{p.tool.toUpperCase()}</span>
            <CardTitle>{p.title}</CardTitle>
            {p.note && <span className="ds-clamp" style={{ ['--lines' as string]: 4, fontSize: 'var(--fs-14)', lineHeight: 1.4 }}><b>Nota:</b> {p.note}</span>}
            <span style={{ marginTop: 'auto', width: '100%' }}><CardFoot lines={3}><b>Próximo passo:</b> {p.nextStep}</CardFoot></span>
          </Card>
        ))}
      </Section>
    )}
    {deliveries.length > 0 && (
      <Section title="Entregas ligadas" sub="O que as pessoas registraram para esta iniciativa.">
        {deliveries.map((d) => (
          <Card key={d.id} size="low" bg="var(--deck-agente)" {...(d.canOpen ? { href: `/p/${projectId}/pessoas/${d.personId}/entregas`, 'aria-label': `Abrir as entregas de ${d.person}: ${d.title}` } : { as: 'article' as const, className: 'coops-enter' })}>
            <CardTop icon={<DeliveryCardIcon />} />
            <CardKicker>ENTREGA · {STATUS_LABEL[d.status as keyof typeof STATUS_LABEL] ?? d.status}</CardKicker>
            <CardTitle lines={2}>{d.title}</CardTitle>
            <CardFoot lines={1}>{d.person}</CardFoot>
          </Card>
        ))}
      </Section>
    )}
  </>);
}
