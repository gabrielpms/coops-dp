'use client';
import { useState } from 'react';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { DateCalendar } from '@/components/team/DateCalendar';
import { AnalysisOverlay } from '@/components/initiative/AnalysisOverlay';
import { mono } from '@/components/ds/tokens';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { BannerStar } from '@/components/person/BannerIcons';
import type { AvatarConfig } from '@/components/avatar/Avatar';

const btn = { fontFamily: 'inherit', fontWeight: 600, fontSize: 15, minHeight: 48, padding: '0 20px', borderRadius: 14, cursor: 'pointer' } as const;

/** Demos interativas do /ds: calendário, carta em foco e overlay do agente. */
export function DsDemos() {
  const [date, setDate] = useState('');
  const [focus, setFocus] = useState<DOMRect | null | false>(false);
  const [an, setAn] = useState(false);
  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
        <div style={{ width: 340 }}><DateCalendar value={date} onChange={setDate} max={new Date().toISOString().slice(0, 10)} /><p style={{ ...mono, fontSize: 12, color: 'var(--ink-300)' }}>{date || 'nenhuma data escolhida'}</p></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button type="button" onClick={(e) => setFocus(e.currentTarget.getBoundingClientRect())} style={{ ...btn, background: 'var(--deck-skills)', border: '2px solid var(--ink-900)', color: 'var(--ink-900)' }}>Abrir carta em foco</button>
          <button type="button" onClick={() => setAn(true)} style={{ ...btn, background: 'var(--deck-agente)', border: '2px solid var(--ink-900)', color: 'var(--ink-900)' }}>Ver o agente analisando</button>
        </div>
      </div>
      {focus !== false && (
        <FocusCard origin={focus} bg="var(--deck-skills)" ariaLabel="Exemplo de carta em foco" onClose={() => setFocus(false)}>
          <div className="coops-fx-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><span style={{ ...mono, fontSize: 12, color: 'color-mix(in srgb, var(--ink-900) 68%, transparent)' }}>DS › CARTA EM FOCO</span><h2 style={{ margin: 0, fontSize: 30, fontWeight: 800, letterSpacing: '-0.025em' }}>Título da carta</h2></div>
              <FocusClose onClick={() => setFocus(false)} />
            </div>
            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>Abre a partir da posição da carta clicada e volta para ela ao fechar. Esc e clique fora também fecham.</p>
          </div>
        </FocusCard>
      )}
      {an && <AnalysisOverlay contextCount={4} resolvedCount={2} ready onDone={() => setAn(false)} onCancel={() => setAn(false)} />}
    </>
  );
}

/** Banner de deck da página /ds: fica aqui (client) porque o `cta` leva uma função, que um Server Component não pode passar. */
export function BannerDemo({ avatar }: { avatar: Partial<AvatarConfig> }) {
  return <OpenDeckBanner bg="var(--deck-skills)" icon={<BannerStar />} back={{ href: '/ds', label: 'Voltar' }} title="Título do deck" desc="Descrição curta do que mora nesse deck." chip="Só você e seu manager veem" avatar={avatar as AvatarConfig} avatarBg="#D9B84B" avatarCrown cta={{ label: '+ Carta', onClick: () => {} }} />;
}
