'use client';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { DateCalendar } from '@/components/ds/DateCalendar';
import { Err, Help, Title } from '@/components/wizard/parts';
import { firstName, tenureFull, todayIso } from '@/lib/format';
import { request } from '@/components/net/request';

const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Manager informa, muda ou tira o dia em que outra pessoa entrou na empresa. Uma carta só, sem deck nem rascunho. */
export function JoinedSheet({ projectId, person, joinedAt, returnFocus, onClose, onSaved }: {
  projectId: string; person: { id: string; name: string }; /** o dia salvo, AAAA-MM-DD */ joinedAt: string | null;
  returnFocus: RefObject<HTMLElement | null>; onClose: () => void; onSaved: (day: string | null) => void;
}) {
  const [day, setDay] = useState(joinedAt ?? '');
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState<'salvar' | 'tirar' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pressed = useRef<HTMLButtonElement | null>(null);
  // desabilitado, o botão perde o foco: depois de uma falha, ele volta para tentar de novo
  useEffect(() => { if (error && !busy) pressed.current?.focus(); }, [error, busy]);

  const send = async (to: string | null, button: HTMLButtonElement) => {
    pressed.current = button; setError(null); setBusy(to ? 'salvar' : 'tirar');
    try {
      const r = await request(`/api/projects/${projectId}/people/${person.id}/joined`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ joinedAt: to }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { setError(data.error ?? 'Não deu para salvar. Tente de novo.'); return; }
      onSaved(to);
    } catch { setError('Sem conexão. Tente de novo.'); } finally { setBusy(null); }
  };
  const wait = busy ? { opacity: 0.7, cursor: 'wait' } : undefined;
  return (
    <BottomSheet tag="PESSOA · EMPRESA" title={`Data de entrada de ${person.name}`} sub={null} width={560} portal onClose={onClose} returnFocus={returnFocus}>
      <div className="coops-wz-card hp-data">
        <Title>Quando {firstName(person.name)} entrou na empresa?</Title>
        <Help>O perfil mostra o tempo de empresa a partir deste dia.</Help>
        <DateCalendar value={day} max={todayIso()} onChange={(iso) => { setDay(iso); setMissing(false); }} />
        <Err show={missing}>Escolha o dia para salvar.</Err>
        <span className="hp-data-conta" aria-live="polite">{day && `${capital(tenureFull(day))} de empresa`}</span>
      </div>
      {error && <span role="alert" className="hp-data-erro">{error}</span>}
      <div className="hp-data-pe">
        {joinedAt && <Button variant="ghost" size="md" disabled={!!busy} style={wait} onClick={(e) => void send(null, e.currentTarget)}>{busy === 'tirar' ? 'Tirando…' : 'Tirar data'}</Button>}
        <Button variant="primary" size="md" disabled={!!busy} style={wait} onClick={(e) => { if (day) void send(day, e.currentTarget); else setMissing(true); }}>{busy === 'salvar' ? 'Salvando…' : 'Salvar'}</Button>
      </div>
    </BottomSheet>
  );
}
