'use client';
import { useRef, useState } from 'react';
import { FocusCard, FocusClose } from '@/components/ds/FocusCard';
import { DateCalendar } from '@/components/ds/DateCalendar';
import { Button } from '@/components/ds/Button';
import { mono } from '@/components/ds/tokens';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { VideoPlayer, type VideoPlayerHandle } from '@/components/ds/VideoPlayer';
import { CAPA, CENAS, CONVITE, CORTE, DURACAO, VIDEO } from '@/components/landing/videoDados';
import { BannerStar } from '@/components/ds/icons/BannerIcons';
import type { AvatarConfig } from '@/components/avatar/Avatar';

/** Demos interativas do /ds: calendário e carta em foco. */
export function DsDemos() {
  const [date, setDate] = useState('');
  const [focus, setFocus] = useState<DOMRect | null | false>(false);
  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
        <div style={{ width: 340 }}><DateCalendar value={date} onChange={setDate} max={new Date().toISOString().slice(0, 10)} /><p style={{ ...mono, fontSize: 12, color: 'var(--ink-300)' }}>{date || 'nenhuma data escolhida'}</p></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Button variant="accent" size="md" onClick={(e) => setFocus(e.currentTarget.getBoundingClientRect())}>Abrir carta em foco</Button>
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
    </>
  );
}

/** Banner de deck da página /ds: fica aqui (client) porque o `cta` leva uma função, que um Server Component não pode passar. */
export function BannerDemo({ avatar }: { avatar: Partial<AvatarConfig> }) {
  return <OpenDeckBanner bg="var(--deck-skills)" icon={<BannerStar />} back={{ href: '/ds', label: 'Meu perfil' }} title="Título do deck" desc="Descrição curta do que mora nesse deck." chip="Só você e seu manager veem" avatar={avatar as AvatarConfig} tileBg="#D9B84B" cta={{ label: '+ Carta', onClick: () => {} }} />;
}

export function VideoDemo() {
  const tocador = useRef<VideoPlayerHandle>(null);
  return (
    <>
      <Button variant="accent" size="md" onClick={(e) => tocador.current?.abre(e.currentTarget)}>Abrir vídeo</Button>
      <VideoPlayer ref={tocador} src={VIDEO} capa={CAPA} titulo="Gestão de pessoas na Coops" duracao={DURACAO} inicio={CORTE} final={CONVITE} cenas={CENAS} fim={{ titulo: 'Acompanhe de perto cada pessoa do time.' }} />
    </>
  );
}
