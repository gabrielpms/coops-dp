'use client';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ds/Button';
import { Card, CardFoot, CardTag, CardTop } from '@/components/ds/Card';
import { FocusClose } from '@/components/ds/FocusCard';
import { StudyTypeIcon } from '@/components/ds/icons/StudyTypeIcon';
import { mono } from '@/components/ds/tokens';
import { ago, firstName, GONE_NAME } from '@/lib/format';
import type { SuggestionView } from '@/lib/suggestions';
import { STUDY_META } from './StudyDecks';
import { StudyTitle } from './StudyTitle';

export type SuggestionAction = 'ACEITAR' | 'RECUSAR' | 'RETIRAR';
/** `busy` é a ação a caminho do servidor; `error` aparece acima dos botões. */
type Actions = { s: SuggestionView; isOwn: boolean; busy?: SuggestionAction; error?: string; onAct: (action: SuggestionAction) => void };
const MUTED = 'color-mix(in srgb, var(--ink-900) 68%, transparent)';
const author = (s: SuggestionView) => (s.isMine ? 'você' : s.authorName);
/** A pessoa responde, e quem sugeriu retira, só enquanto está à espera. */
const canAct = (s: SuggestionView, isOwn: boolean) => s.status === 'PENDENTE' && (isOwn || s.isMine);

/** As ações da sugestão, na carta da lista (`light` falso, fundo escuro) ou na carta aberta (`light`). */
function SuggestionActions({ s, isOwn, busy, error, onAct, light }: Actions & { light?: boolean }) {
  const act = (action: SuggestionAction): ComponentProps<typeof Button> & { 'data-act': string } => ({
    'data-act': action, disabled: !!busy, 'aria-busy': busy === action || undefined, onClick: () => onAct(action), size: light ? 'md' : 'compact', variant: light ? 'outline' : 'ghost',
    ...(action === 'ACEITAR' && (light ? { variant: 'dark' } : { variant: 'accent', color: 'var(--deck-brain)' })),
  });
  const accept = busy === 'ACEITAR' ? 'Pondo na fila…' : 'Pôr na fila';
  return (
    <>
      {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600 }}>{error}</span>}
      <span className="sg-acts">
        {isOwn ? <>
          <Button aria-label={`${accept}: ${s.title}`} {...act('ACEITAR')}>{accept}</Button>
          <Button aria-label={`Agora não: ${s.title}`} {...act('RECUSAR')}>Agora não</Button>
        </> : <Button aria-label={`Retirar a sugestão ${s.title}`} {...act('RETIRAR')}>Retirar</Button>}
      </span>
    </>
  );
}

/**
 * Sugestão de conteúdo que ainda não é do deck, na lista do Brain gym: o formato da carta de conteúdo, com a tag "SUGESTÃO".
 * Cinza quando ficou para "Agora não", que só quem sugeriu vê. Sem ação possível, a carta não tem pé.
 */
export function SuggestionCard({ onOpen, ...actions }: Actions & { onOpen: (card: Element) => void }) {
  const { s, isOwn } = actions, refused = s.status === 'RECUSADA';
  return (
    <Card as="article" size="grow" className="coops-card bg-item" data-pending data-card-id={s.id} aria-label={`Sugestão: ${s.title}`} bg={refused ? 'var(--ink-300)' : 'var(--deck-brain)'}>
      <CardTop big={refused ? 'Agora não' : 'À espera'} bigLabel={refused ? 'SÓ VOCÊ VÊ' : <time dateTime={s.createdAt} suppressHydrationWarning>{ago(s.createdAt)}</time>}
        icon={<span className="sg-tile"><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>{STUDY_META[s.type].label}</span><StudyTypeIcon type={s.type} /></span>} />
      <button type="button" className="bg-open ds-card-open" aria-label={`Abrir a sugestão ${s.title}`} onClick={(e) => onOpen(e.currentTarget.closest('.coops-card') ?? e.currentTarget)}>
        <StudyTitle>{s.title}</StudyTitle>
        <span className="bg-sub">{STUDY_META[s.type].label}{s.skillName ? ` · ${s.skillName}` : ''}</span>
        <CardTag>SUGESTÃO</CardTag>
        <span className="bg-sub">Sugerido por {author(s)}</span>
        {s.reason && <span className="bg-why ds-clamp" style={{ ['--lines' as string]: 2 }}>{s.reason}</span>}
      </button>
      {canAct(s, isOwn) && <div className="bg-end"><CardFoot dashed lines={0}><SuggestionActions {...actions} /></CardFoot></div>}
    </Card>
  );
}

/** Por que o conteúdo foi sugerido, inteiro, na carta aberta da sugestão ou do conteúdo aceito. `by`: nome de quem sugeriu ou "você". */
export function SuggestionReason({ by, children }: { by: string | null | undefined; children: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
      <span style={{ ...mono, fontSize: 'var(--fs-11)', color: MUTED }}>{!by || by === GONE_NAME ? 'MOTIVO DA SUGESTÃO' : `POR QUE ${firstName(by).toUpperCase()} SUGERIU`}</span>
      <span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.5, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{children}</span>
    </div>
  );
}

/** O conteúdo da `FocusCard` de uma sugestão: tudo o que veio com ela e as mesmas ações da lista. */
export function SuggestionDetail({ onClose, ...actions }: Actions & { onClose: () => void }) {
  const { s, isOwn } = actions, m = STUDY_META[s.type];
  return (
    <div className="coops-fx-body" data-sug-open={s.id} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-12)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', minWidth: 0 }}>
          <span style={{ ...mono, fontSize: 'var(--fs-12)', color: MUTED }}>BRAIN GYM › SUGESTÃO › {m.label.toUpperCase()}</span>
          <h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1, overflowWrap: 'anywhere' }}>{s.title}</h2>
        </div>
        <FocusClose onClick={onClose} />
      </div>
      <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.5 }}><b>Skill </b>{s.skillName || 'nenhuma'} · {s.total}{'\u00a0'}{m.unit}{s.url && <>{' '}<span style={{ whiteSpace: 'nowrap' }}>· <a href={/^https?:\/\//i.test(s.url) ? s.url : `https://${s.url}`} target="_blank" rel="noopener noreferrer" aria-label={`Abrir conteúdo: ${s.title}, em outra aba`} style={{ color: 'var(--ink-900)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', minHeight: 44, minWidth: 44 }}>abrir conteúdo{'\u00a0'}↗</a></span></>}</span>
      <span style={{ fontSize: 'var(--fs-14)', overflowWrap: 'anywhere' }}>Sugerido por {author(s)} · {ago(s.createdAt)}{s.status === 'RECUSADA' && '. Ficou para “Agora não”, e só você vê.'}</span>
      {s.reason && <SuggestionReason by={author(s)}>{s.reason}</SuggestionReason>}
      {canAct(s, isOwn) && <SuggestionActions {...actions} light />}
    </div>
  );
}
