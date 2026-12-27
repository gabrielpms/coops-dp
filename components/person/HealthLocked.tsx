'use client';
import { AppHeader } from '@/components/ds/AppHeader';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { BannerHeart } from '@/components/ds/icons/HealthIcons';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { firstName } from '@/lib/format';

/** Deck de Saúde aberto por um manager que não é a liderança direta da pessoa: explica quem vê, sem mostrar resposta nenhuma. */
export function HealthLocked({ user, person, projectId, leader }: { user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; person: { id: string; name: string }; projectId: string; leader: string | null }) {
  const fn = firstName(person.name), who = leader ? `${fn} e ${leader}` : fn;
  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner bg="var(--deck-saude)" icon={<BannerHeart />} back={{ href: `/p/${projectId}/pessoas/${person.id}`, label: person.name }} title="Saúde"
          desc="As respostas ficam entre a pessoa e a liderança direta dela." chip={leader ? `Só ${who} veem` : `Só ${who} vê`} />
        <div style={{ borderRadius: 'var(--r-22)', border: '1.5px dashed var(--ink-400)', padding: 'var(--sp-28)', maxWidth: 560 }}>
          <b style={{ fontSize: 'var(--fs-20)' }}>Este deck é reservado</b>
          <p style={{ margin: '8px 0 0', color: 'var(--ink-300)', lineHeight: 1.5 }}>A saúde de cada squad continua disponível em média, no deck Saúde do time. A liderança de cada pessoa é definida em Administração › Liderança.</p>
        </div>
      </div>
    </div>
  );
}
