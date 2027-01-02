'use client';
import { useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { request } from '@/components/net/request';

type Format = 'html' | 'json';
const FORMATS: { id: Format; bg: string; title: string; text: string; cta: string }[] = [
  { id: 'html', bg: 'var(--deck-agente)', title: 'Para ler', text: 'Uma página em português, separada por projeto. Abre em qualquer navegador.', cta: 'Baixar para ler' },
  { id: 'json', bg: 'var(--lilac-300)', title: 'Para levar', text: 'Os mesmos dados em JSON, para usar em outro sistema.', cta: 'Baixar em JSON' },
];

/** "Baixar meus dados": um arquivo para ler e um para levar a outro sistema. */
export function MyDataSheet({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState<Format | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // busca antes de salvar: assim a espera e o erro aparecem aqui, e não em um arquivo quebrado
  const download = async (format: Format) => {
    if (busy) return;
    setBusy(format); setError(null); setSaved(false);
    try {
      const r = await request(`/api/me/export?formato=${format}`, {}, 60_000);
      if (!r.ok) { setError((await r.json().catch(() => ({}))).error ?? 'Não deu para montar o arquivo. Tente de novo.'); return; }
      const url = URL.createObjectURL(await r.blob()), a = document.createElement('a');
      a.href = url; a.download = /filename="([^"]+)"/.exec(r.headers.get('content-disposition') ?? '')?.[1] ?? `coops-meus-dados.${format}`;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setSaved(true);
    } catch { setError('Sem conexão. Tente de novo.'); } finally { setBusy(null); }
  };
  return (
    <BottomSheet tag="MEUS DADOS · BAIXAR" title="Baixar meus dados" sub={null} onClose={onClose}>
      <p style={{ margin: 0, fontSize: 'var(--fs-16)', lineHeight: 1.45 }}>O que é seu na Coops, em todos os projetos, inclusive os de que você já saiu. Se você respondeu à saúde, as respostas também vão no arquivo: guarde em um lugar só seu.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 'var(--sp-16)' }}>
        {FORMATS.map((f) => (
          <article key={f.id} aria-label={f.title} style={{ borderRadius: 'var(--r-22)', background: f.bg, color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
            <h3 style={{ margin: 0, fontSize: 'var(--fs-20)', fontWeight: 700 }}>{f.title}</h3>
            <p style={{ margin: 0, fontSize: 'var(--fs-15)', lineHeight: 1.45 }}>{f.text}</p>
            <Button variant="dark" size="md" aria-disabled={!!busy} onClick={() => download(f.id)} style={{ marginTop: 'auto', cursor: busy ? 'wait' : 'pointer' }}>{busy === f.id ? 'Montando o arquivo…' : f.cta}</Button>
          </article>
        ))}
      </div>
      {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
      {saved && <span role="status" style={{ fontSize: 'var(--fs-14)', color: 'var(--deck-agente)' }}>Arquivo pronto. Veja nos downloads do navegador.</span>}
    </BottomSheet>
  );
}
