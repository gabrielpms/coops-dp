'use client';
import { useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { darkBtn, label } from '../ds/tokens';
import { CYCLE_MONTHS, CYCLE_NAME, currentCycleFor, cycleSpan, type CycleMonths } from '@/lib/cycles';
import { cycleLabel } from '@/lib/format';

/** Duração dos ciclos do projeto: 3, 4 ou 6 meses. */
export function CycleDeck({ projectId, current, onClose, onSaved }: { projectId: string; current: CycleMonths; onClose: () => void; onSaved: () => void }) {
  const [months, setMonths] = useState<CycleMonths>(current);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const next = currentCycleFor(months);
  const save = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await fetch(`/api/projects/${projectId}/cycles`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ months }) });
      if (!r.ok) { setErr((await r.json().catch(() => ({}))).error ?? 'Não deu para salvar. Tente de novo.'); return; }
      onSaved();
    } catch { setErr('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  return (
    <BottomSheet tag="PROJETO · CICLOS" title="Duração dos ciclos" sub="Escolha quanto dura cada ciclo." onClose={onClose}>
      <p style={{ margin: 0, fontSize: 'var(--fs-15)', lineHeight: 1.5, color: 'var(--ink-300)', maxWidth: 560 }}>Skills, saúde e jornada são respondidas por ciclo. Quando um ciclo termina, tudo dele fica guardado no histórico de ciclos, do squad e de cada pessoa.</p>
      <div role="radiogroup" aria-label="Duração do ciclo" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-10)' }}>
        {CYCLE_MONTHS.map((m) => { const on = months === m; return (
          <button key={m} type="button" role="radio" aria-checked={on} onClick={() => setMonths(m)} style={{ fontFamily: 'inherit', flex: '0 1 150px', minWidth: 120, minHeight: 96, boxSizing: 'border-box', borderRadius: 'var(--r-14)', padding: '12px 14px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--sp-6)', cursor: 'pointer', textAlign: 'left', background: on ? 'var(--deck-agente)' : 'transparent', color: on ? 'var(--ink-900)' : 'var(--paper)', border: `2px solid ${on ? 'var(--ink-900)' : 'var(--ink-400)'}`, boxShadow: on ? '4px 4px 0 #3E9A80' : 'none', transition: 'background .18s ease, border-color .18s ease, transform .18s ease' }}>
            <span style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--sp-6)' }}><b style={{ fontSize: 'var(--fs-34)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{m}</b><span style={{ ...label(11, '0.06em') }}>MESES</span></span>
            <span style={{ fontSize: 'var(--fs-13)', fontWeight: 600 }}>{CYCLE_NAME[m]}</span>
          </button>); })}
      </div>
      <div style={{ borderRadius: 'var(--r-14)', border: '1.5px dashed var(--ink-400)', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
        <span style={label(10)}>CICLO ATUAL COM ESSA DURAÇÃO</span>
        <span style={{ fontSize: 'var(--fs-16)' }}><b>{cycleLabel(next)}</b> · {cycleSpan(next)}</span>
        {months !== current && <span style={{ fontSize: 'var(--fs-13)', color: 'var(--deck-skills)', lineHeight: 1.4 }}>Ao mudar, o ciclo atual passa a ser o {cycleLabel(next)}. O que já foi respondido continua no histórico, no ciclo em que foi registrado.</span>}
      </div>
      {err && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{err}</span>}
      <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap' }}>
        <button type="button" disabled={busy || months === current} onClick={save} style={{ ...darkBtn, background: 'var(--lilac-300)', color: 'var(--ink-900)', minHeight: 48, padding: '0 22px', opacity: busy || months === current ? 0.5 : 1 }}>{busy ? 'Salvando…' : 'Salvar duração'}</button>
        <button type="button" onClick={onClose} style={{ ...darkBtn, background: 'transparent', color: 'var(--paper)', border: '1.5px solid var(--ink-400)', minHeight: 48 }}>Cancelar</button>
      </div>
    </BottomSheet>
  );
}
