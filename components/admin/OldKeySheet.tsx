'use client';
import { useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { request } from '@/components/net/request';

/** Remove a chave da Anthropic de quem a cadastrou quando a análise ainda podia rodar por ela. */
export function OldKeySheet({ last4, onClose, onRemoved }: { last4: string | null; onClose: () => void; onRemoved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const remove = async () => {
    setBusy(true); setError(null);
    try {
      const r = await request('/api/me/integrations/anthropic', { method: 'DELETE' });
      if (r.ok) { onRemoved(); return; }
      setError((await r.json().catch(() => ({}))).error ?? 'Não deu para remover. Tente de novo.');
    } catch { setError('Sem conexão. Tente de novo.'); }
    setBusy(false);
  };
  return (
    <BottomSheet tag="INTEGRAÇÕES · ANTHROPIC" title="Remover a chave da Anthropic?" sub={`Chave que termina em ${last4}`} onClose={onClose}>
      <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.5 }}>Ela não é mais usada nas análises, que rodam no Claude de cada pessoa. Remover apaga a chave daqui e não muda nada nas iniciativas. Para desativá-la de vez, revogue também na sua conta da Anthropic.</p>
      {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
      <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap' }}>
        <Button variant="primary" size="md" disabled={busy} onClick={remove}>{busy ? 'Removendo…' : 'Remover a chave'}</Button>
        <Button variant="ghost" size="md" onClick={onClose}>Deixar como está</Button>
      </div>
    </BottomSheet>
  );
}
