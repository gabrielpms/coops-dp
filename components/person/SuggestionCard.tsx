'use client';
import { Button } from '@/components/ds/Button';
import { Card, CardFoot, CardTop } from '@/components/ds/Card';
import { LongText } from '@/components/ds/LongText';
import { StudyTypeIcon } from '@/components/ds/icons/StudyTypeIcon';
import { label } from '@/components/ds/tokens';
import { ago } from '@/lib/format';
import type { SuggestionView } from '@/lib/suggestions';
import { STUDY_META } from './StudyDecks';

export type SuggestionAction = 'ACEITAR' | 'RECUSAR' | 'RETIRAR';

/**
 * Sugestão de conteúdo que ainda não é do deck (Brain gym). Para a própria pessoa (`isOwn`), com as duas respostas;
 * para o manager, com a situação e, se foi dele e ainda espera resposta, "Retirar".
 * `busy` é a ação a caminho do servidor; `error` aparece acima dos botões.
 */
export function SuggestionCard({ s, isOwn, busy, error, onAct }: { s: SuggestionView; isOwn: boolean; busy?: SuggestionAction; error?: string; onAct: (action: SuggestionAction) => void }) {
  const refused = s.status === 'RECUSADA';
  const act = (action: SuggestionAction) => ({ 'data-act': action, disabled: !!busy, onClick: () => onAct(action) });
  const soft = { fontSize: 'var(--fs-13)', lineHeight: 1.45, color: 'var(--ink-300)' } as const;
  return (
    <Card as="article" size="grow" data-pending data-card-id={s.id} aria-label={`Sugestão: ${s.title}`} bg={refused ? 'var(--ink-300)' : 'var(--deck-brain)'}>
      <CardTop icon={<span className="sg-tile"><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>{STUDY_META[s.type].label}</span><StudyTypeIcon type={s.type} /></span>}>
        <span className="ds-card-num">
          <span style={{ marginTop: 0, color: 'var(--card)', letterSpacing: '0.08em' }}>SUGESTÃO DE</span>
          <span style={{ marginTop: 4, fontFamily: 'inherit', fontSize: 'var(--fs-16)', fontWeight: 600, lineHeight: 1.25, overflowWrap: 'anywhere' }}>{s.isMine ? 'Você' : s.authorName}</span>
          <time dateTime={s.createdAt} suppressHydrationWarning style={{ ...label(), letterSpacing: 0, marginTop: 4, color: 'var(--ink-300)' }}>{ago(s.createdAt)}</time>
        </span>
      </CardTop>
      <span style={{ marginTop: 'auto', paddingTop: 'var(--sp-10)', fontSize: 'var(--fs-20)', fontWeight: 700, lineHeight: 1.15, overflowWrap: 'anywhere' }}>{s.title}</span>
      <span style={soft}>{STUDY_META[s.type].label}{s.skillName ? ` · ${s.skillName}` : ''} ·{'\u00a0'}{s.total}{'\u00a0'}blocos</span>
      {s.reason && <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45 }}><LongText lines={4} tone="desk" about={`motivo de ${s.title}`}>{s.reason}</LongText></span>}
      {s.url && <a href={/^https?:\/\//i.test(s.url) ? s.url : `https://${s.url}`} target="_blank" rel="noopener noreferrer" aria-label={`Abrir conteúdo: ${s.title}, em outra aba`} style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', minHeight: 44, margin: '-8px 0', fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--paper)' }}>abrir conteúdo ↗</a>}
      <CardFoot dashed lines={0}>
        {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600 }}>{error}</span>}
        {isOwn ? (
          <span className="sg-acts">
            <Button variant="accent" color="var(--deck-brain)" size="compact" aria-busy={busy === 'ACEITAR' || undefined} aria-label={`${busy === 'ACEITAR' ? 'Pondo na fila…' : 'Pôr na fila'}: ${s.title}`} {...act('ACEITAR')}>{busy === 'ACEITAR' ? 'Pondo na fila…' : 'Pôr na fila'}</Button>
            <Button variant="ghost" size="compact" aria-label={`Agora não: ${s.title}`} {...act('RECUSAR')}>Agora não</Button>
          </span>
        ) : (
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-8)', minHeight: 44 }}>
            <span style={{ ...label(11, '0'), color: 'var(--card)' }}>{refused ? 'AGORA NÃO · SÓ VOCÊ VÊ' : 'À ESPERA'}</span>
            {s.isMine && !refused && <Button variant="ghost" size="compact" aria-label={`Retirar a sugestão ${s.title}`} {...act('RETIRAR')}>Retirar</Button>}
          </span>
        )}
      </CardFoot>
    </Card>
  );
}
