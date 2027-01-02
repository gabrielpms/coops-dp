'use client';
import { useState } from 'react';
import { Input } from '@/components/ds/Field';
import { RadioPills } from '@/components/ds/RadioPills';
import { label } from '@/components/ds/tokens';
import { QuestionDeck, type DeckCard } from '@/components/wizard/QuestionDeck';
import { Err, Help, SummaryRow, Title } from '@/components/wizard/parts';
import type { OwnedProject } from '@/lib/privacy/types';
import { request } from '@/components/net/request';

/** Passa um projeto a outro manager dele. A senha fica só neste estado. */
export function PassProjectDeck({ project, onPassed }: { project: OwnedProject; onPassed: () => void }) {
  const [step, setStep] = useState(0);
  const [to, setTo] = useState<string | null>(project.managers.length === 1 ? project.managers[0].userId : null);
  const [password, setPassword] = useState('');
  const [errs, setErrs] = useState<{ to?: boolean; password?: boolean }>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chosen = project.managers.find((m) => m.userId === to);
  const pass = async () => {
    setBusy(true); setError(null);
    try {
      const r = await request(`/api/projects/${project.id}/owner`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: to, currentPassword: password }) });
      if (!r.ok) { setError((await r.json().catch(() => ({}))).error ?? 'Não deu para passar o projeto. Tente de novo.'); return; }
      onPassed();
    } catch { setError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const go = (k: number) => {
    if (busy) return;
    if (k > 0 && !chosen) { setErrs({ to: true }); return; }
    if (k > 1 && !password) { setErrs({ password: true }); return; }
    setErrs({}); setError(null);
    if (k > 1) void pass(); else setStep(k);
  };
  const cards: DeckCard[] = [
    { id: 'quem', size: 'sm', bg: 'var(--lilac-300)', node: (<>
      <Title>Quem fica com {project.name}?</Title><Help>Só aparecem managers com conta neste projeto.</Help>
      <RadioPills aria={`Quem fica com ${project.name}`} options={project.managers.map((m) => [m.userId, m.name] as const)} value={to} onChange={(v) => { setTo(v); setErrs({}); }} />
      <Err show={errs.to}>Escolha quem fica com o projeto para seguir.</Err>
    </>) },
    { id: 'resumo', size: 'sm', bg: 'var(--deck-agente)', summary: true, node: (<>
      <Title>Passar o projeto?</Title><Help>{chosen?.name ?? 'Quem recebe'} passa a administrar o projeto, e também a ver a saúde de quem não tem outra liderança. As análises e o Figma do projeto passam a usar as conexões dessa pessoa. O projeto sai da sua Administração.</Help>
      <SummaryRow k="PROJETO" v={project.name} /><SummaryRow k="PASSA PARA" v={chosen?.name ?? '—'} />
      <label htmlFor="pp-senha" style={label()}>SUA SENHA ATUAL</label>
      <Input id="pp-senha" type="password" autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setErrs({}); }} onKeyDown={(e) => { if (e.key === 'Enter') go(2); }} />
      <Err show={errs.password}>Escreva a senha atual para passar o projeto.</Err>
    </>) },
  ];
  return <QuestionDeck tag="PASSAR O PROJETO" cards={cards} step={step} onGo={go} busy={busy} busyLabel="Passando…" error={error} nextLabel={step ? 'Passar projeto' : 'Próxima'} />;
}
