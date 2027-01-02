'use client';
import { Button, ButtonLink } from '@/components/ds/Button';
import { TextArea } from '@/components/ds/Field';
import { useEffect, useRef, useState } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { DimIcon, BannerHeart } from '@/components/ds/icons/HealthIcons';
import { Spinner } from '@/components/ds/ScreenLoader';
import { HealthConsent, WithdrawConsent } from '@/components/person/HealthConsent';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { useCoopsRouter } from '@/components/nav/useCoopsRouter';
import { label } from '@/components/ds/tokens';
import { cycleLabel, firstName } from '@/lib/format';
import { HEALTH_DIMS } from '@/lib/validation';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { request } from '@/components/net/request';

type H = { id: string; cycle: string; saude: number; design: number; produto: number; negocio: number; note: string; at: string };
type Dim = 'saude' | 'design' | 'produto' | 'negocio';
const avgOf = (h: Pick<H, Dim>) => (h.saude + h.design + h.produto + h.negocio) / 4;
const fmt = (n: number) => n.toFixed(1).replace('.', ',');
const MGR_TIPS: Record<Dim, (fn: string) => string> = {
  saude: (fn) => `A saúde de ${fn} está baixa. Vale olhar a carga antes do próximo ciclo.`,
  design: (fn) => `A estratégia de design não está clara para ${fn}. Um ritual de alinhamento pode ajudar.`,
  produto: () => 'Combine com o PM um resumo das prioridades para o squad.',
  negocio: (fn) => `${fn} não vê a conexão com as metas da empresa. Leve os OKRs para o próximo 1:1.`,
};

const mono = "'JetBrains Mono', ui-monospace, monospace";
const TAG: Record<Dim, string> = { saude: 'BEM-ESTAR', design: 'CLAREZA', produto: 'CLAREZA', negocio: 'CLAREZA' };
export function SaudeClient({ user, person, projectId, isOwn, leader, consentAt, history, draft, cycle }: { /** quem, além da própria pessoa, vê as respostas */ leader: string | null; /** quando a pessoa concordou em registrar a saúde neste projeto */ consentAt: string | null; cycle: string; draft: { v: Record<string, number>; note: string } | null; user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null }; person: { id: string; name: string; avatar: AvatarConfig | null }; projectId: string; isOwn: boolean; history: H[] }) {
  const { refresh } = useCoopsRouter();
  const cur = cycle;
  const last = history[0] ?? null;
  const [v, setV] = useState<Record<Dim, number>>(() => (draft ? { saude: draft.v.saude ?? 0, design: draft.v.design ?? 0, produto: draft.v.produto ?? 0, negocio: draft.v.negocio ?? 0 } : isOwn && last && last.cycle === cur ? { saude: last.saude, design: last.design, produto: last.produto, negocio: last.negocio } : { saude: 0, design: 0, produto: 0, negocio: 0 }));
  const [note, setNote] = useState(() => (draft ? draft.note : isOwn && last && last.cycle === cur ? last.note : ''));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(() => !draft && isOwn && !!last && last.cycle === cur);
  const [agreed, setAgreed] = useState(!!consentAt), [leaving, setLeaving] = useState(false);
  const main = useRef<HTMLDivElement>(null);
  // a tela troca inteira ao concordar e ao retirar: o foco vai para o que entrou no lugar
  const swap = (on: boolean) => { setAgreed(on); setErr(null); requestAnimationFrame(() => main.current?.focus()); refresh(); };
  const withdrawn = () => { dirty.current = false; clearTimeout(timer.current); setLeaving(false); setV({ saude: 0, design: 0, produto: 0, negocio: 0 }); setNote(''); setSent(false); swap(false); };
  const dirty = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Rascunho: cada nota/comentário é salvo no banco (debounce) até o envio.
  useEffect(() => {
    if (!isOwn || !dirty.current) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { fetch('/api/drafts', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scope: 'health', entityId: person.id, payload: { form: { v, note } } }) }).catch(() => {}); }, 400);
    return () => clearTimeout(timer.current);
  }, [v, note, isOwn, person.id]);
  const fn = firstName(person.name);
  const shown: Record<Dim, number> = isOwn ? v : last ? { saude: last.saude, design: last.design, produto: last.produto, negocio: last.negocio } : { saude: 0, design: 0, produto: 0, negocio: 0 };
  const answered = HEALTH_DIMS.every((d) => shown[d.id] > 0);
  const rated = HEALTH_DIMS.filter((d) => shown[d.id] > 0);
  const avg = rated.length ? rated.reduce((a, d) => a + shown[d.id], 0) / rated.length : 0;
  // Ciclo anterior de comparação: o mais recente diferente do ciclo exibido.
  const baseCycle = isOwn ? cur : last?.cycle ?? cur;
  const prev = history.find((h) => h.cycle !== baseCycle) ?? null;
  const prevAvg = prev ? avgOf(prev) : null;
  const low = HEALTH_DIMS.find((d) => shown[d.id] > 0 && shown[d.id] <= 2) ?? null;

  // Barras: um valor por ciclo (o mais recente), ordem cronológica; o último é o atual.
  const byCycle = new Map<string, number>();
  for (const h of history) if (!byCycle.has(h.cycle) && (!isOwn || h.cycle !== cur)) byCycle.set(h.cycle, avgOf(h));
  const past = [...byCycle.entries()].reverse().slice(-3).map(([c, val]) => ({ c, val }));
  const bars = isOwn ? [...past, ...(avg ? [{ c: cur, val: avg }] : [])] : [...[...byCycle.entries()].reverse().slice(-4).map(([c, val]) => ({ c, val }))];
  const d = prevAvg !== null && avg ? avg - prevAvg : null;
  const trendTxt = (d === null ? 'Sem ciclo anterior para comparar' : Math.abs(d) < 0.05 ? `Igual ao ${prev!.cycle.split('-')[1]}` : `${d > 0 ? '+' : '−'}${fmt(Math.abs(d))} em relação ao ${prev!.cycle.split('-')[1]}`) + ` · ${rated.length} ${rated.length === 1 ? 'carta' : 'cartas'}`;

  const send = async () => {
    if (!answered) { setErr('Dê uma nota para as quatro cartas para enviar.'); return; }
    setBusy(true); setErr(null);
    try {
      const r = await request(`/api/people/${person.id}/health`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...v, note }) });
      const j = await r.json();
      if (j.code === 'NO_CONSENT') { swap(false); return; } // retirado em outra aba: o que foi marcado continua aqui
      if (!r.ok) { setErr(j.error ?? 'Não deu para enviar. Tente de novo.'); return; }
      dirty.current = false; clearTimeout(timer.current); await request(`/api/drafts?scope=health&entityId=${person.id}`, { method: 'DELETE' }, 8000).catch(() => {}); setSent(true); refresh();
    } catch { setErr('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <OpenDeckBanner bg="var(--deck-saude)" icon={<BannerHeart />} avatar={{ ...DEFAULT_AVATAR_CFG, ...(person.avatar ?? {}) }} parado tileBg="#7FB8DD" tileHref={`/p/${projectId}/pessoas/${person.id}`}
          back={{ href: `/p/${projectId}/pessoas/${person.id}`, label: `${isOwn ? 'Meu perfil' : person.name}` }}
          title={isOwn ? 'Check-in de saúde' : `Saúde de ${fn}`}
          desc={isOwn ? `Dê sua nota de 1 a 5 em cada carta. ${leader ? `Só você e ${leader} veem as respostas.${agreed ? ' Uma nota 1 ou 2 também aparece na sua carta em Time, só para a liderança direta.' : ''}` : 'Só você vê as respostas.'}` : `O que ${fn} respondeu no período. Use como ponto de partida do próximo 1:1, não como avaliação.`}
          chip={isOwn ? (leader ? `Só você e ${leader} veem` : 'Só você vê') : `Só ${fn} e você veem`} />
        {isOwn && !agreed ? <HealthConsent boxRef={main} personId={person.id} leader={leader} answered={history.length > 0} onAgreed={() => swap(true)} onErase={() => setLeaving(true)} /> : !isOwn && !last ? <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 'var(--fs-16)' }}>{fn} ainda não fez nenhum check-in de saúde.</p> : (
          <div ref={main} tabIndex={-1} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-28)', alignItems: 'flex-start', outline: 'none' }}>
            <div style={{ flex: '999 1 560px', minWidth: 0 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 'var(--sp-16)' }}>
                {HEALTH_DIMS.map((q) => {
                  const val = shown[q.id], on = val > 0, ink = on ? 'var(--ink-900)' : 'var(--paper)', cardBg = on ? 'var(--deck-saude)' : 'var(--ink-800)';
                  const p = prev ? prev[q.id] : 0, diff = on && p ? val - p : null;
                  const diffBg = diff === null ? 'var(--ink-300)' : diff === 0 ? 'var(--paper)' : diff > 0 ? 'var(--deck-agente)' : 'var(--deck-jornada)';
                  return (
                    <article key={q.id} className="coops-card" aria-label={q.title} style={{ minHeight: 360, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: cardBg, color: 'var(--ink-900)', border: on ? '2px solid var(--ink-900)' : '2px dashed var(--deck-saude)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--sp-8)' }}>
                        <span style={{ fontFamily: mono, fontSize: 'var(--fs-11)', fontWeight: 700, letterSpacing: '0.06em', color: on ? 'var(--deck-saude)' : 'var(--ink-900)', background: ink, border: `1.5px solid ${ink}`, borderRadius: 'var(--r-pill)', padding: '4px 8px' }}>{TAG[q.id]}</span>
                        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', minWidth: 0, color: ink }}><span style={{ fontSize: 'var(--fs-38)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{on ? val : '—'}</span><span style={{ fontFamily: mono, fontSize: 'var(--fs-11)', textAlign: 'right', overflowWrap: 'anywhere' }}>{isOwn ? 'SUA NOTA' : `NOTA DE ${fn.toUpperCase()}`}</span></span>
                      </div>
                      <span style={{ lineHeight: 0, alignSelf: 'flex-start' }}><DimIcon id={q.id} ink={ink} bg={cardBg} /></span>
                      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', color: ink }}><span style={{ fontSize: 'var(--fs-20)', fontWeight: 700, lineHeight: 1.15 }}>{q.title}</span><span style={{ fontSize: 'var(--fs-13)', lineHeight: 1.45, opacity: 0.85 }}>{q.help}</span></div>
                      <div role="group" aria-label={`Nota para ${q.title}`} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 'var(--sp-4)' }}>
                          {[1, 2, 3, 4, 5].map((n) => {
                            const filled = n <= val;
                            const st = { fontFamily: mono, fontSize: 'var(--fs-13)', fontWeight: 700, height: isOwn ? 44 : 40, borderRadius: 'var(--r-10)', background: filled ? 'var(--ink-900)' : 'transparent', color: filled ? 'var(--deck-saude)' : ink, border: `2px solid ${on ? 'var(--ink-900)' : 'var(--ink-400)'}`, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' } as const;
                            return isOwn
                              ? <button key={n} type="button" aria-label={`${q.title}: nota ${n}`} aria-pressed={val === n} onClick={() => { dirty.current = true; setV({ ...v, [q.id]: n }); setSent(false); setErr(null); }} style={{ ...st, cursor: 'pointer' }}>{n}</button>
                              : <span key={n} role="img" aria-label={`${q.title}: nota ${n}${val === n ? ' (resposta)' : ''}`} style={st}>{n}</span>;
                          })}
                        </div>
                        <span style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--sp-8)', fontFamily: mono, fontSize: 'var(--fs-11)', color: ink }}><span>{q.lo.toUpperCase()}</span><span style={{ textAlign: 'right' }}>{q.hi.toUpperCase()}</span></span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: `1.5px solid ${ink}`, paddingTop: 10, color: ink }}>
                        <span style={{ fontSize: 'var(--fs-13)' }}>{prev ? prev.cycle.split('-')[1] : 'Anterior'}: <strong>{p || '—'}</strong></span>
                        <span style={{ fontFamily: mono, fontSize: 'var(--fs-11)', fontWeight: 700, color: 'var(--ink-900)', background: diffBg, border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-10)', padding: '3px 6px' }}>{diff === null ? '—' : diff === 0 ? '=' : diff > 0 ? `+${diff}` : String(diff)}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
            <aside style={{ flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
              <div className="sh-avg" tabIndex={0} style={{ borderRadius: 'var(--r-26)', background: 'var(--deck-saude)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', boxShadow: '8px 8px 0 #4F8DB3' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <svg width="52" height="52" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ overflow: 'visible' }}><path className="sh-hb" style={{ transformBox: 'fill-box' }} d="M32 54S8 40 8 24a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 16-24 30-24 30z" /><path className="sh-ecg" d="M14 30h10l4-8 6 16 4-8h12" /></svg>
                  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 'var(--fs-52)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{avg ? fmt(avg) : '—'}</span><span style={{ fontFamily: mono, fontSize: 'var(--fs-11)' }}>MÉDIA / 5</span></span>
                </div>
                {bars.length > 0 && <div role="img" aria-label={`Média por ciclo: ${bars.map((b) => `${b.c.split('-')[1]} ${fmt(b.val)}`).join(', ')}`} style={{ display: 'flex', alignItems: 'flex-end', gap: 'var(--sp-6)', height: 52 }}>
                  {bars.map((b, i) => <span key={b.c} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--sp-4)' }}><span style={{ width: '100%', height: Math.round((b.val / 5) * 40), borderRadius: 'var(--r-4)', background: i === bars.length - 1 ? 'var(--ink-900)' : 'var(--paper)', border: '1.5px solid var(--ink-900)', boxSizing: 'border-box' }} /><span style={{ fontFamily: mono, fontSize: 'var(--fs-11)' }}>{b.c.split('-')[1]}</span></span>)}
                </div>}
                <span style={{ fontSize: 'var(--fs-14)', borderTop: '1.5px solid var(--ink-900)', paddingTop: 10 }}>{avg ? trendTxt : 'Dê uma nota para ver a média'}</span>
              </div>
              {low && <div className="coops-pu" style={{ borderRadius: 'var(--r-18)', background: 'var(--ink-800)', border: '1px solid var(--ink-600)', padding: '14px 16px', display: 'flex', gap: 'var(--sp-12)', alignItems: 'flex-start' }}>
                <svg width="32" height="32" viewBox="0 0 100 100" aria-hidden="true" style={{ flex: 'none' }}><path d="M50 6 60 38 94 50 60 62 50 94 40 62 6 50 40 38z" fill="var(--deck-agente)" stroke="var(--ink-900)" strokeWidth="3" strokeLinejoin="round" /><circle cx="44" cy="48" r="3.5" fill="var(--ink-900)" /><circle cx="56" cy="48" r="3.5" fill="var(--ink-900)" /></svg>
                <span style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><span style={{ fontFamily: mono, fontSize: 'var(--fs-11)', color: 'var(--deck-agente)' }}>AGENTE</span><span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{isOwn ? low.tip : MGR_TIPS[low.id](fn)}</span></span>
              </div>}
              {isOwn ? <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
                  <label htmlFor="sd-nota" style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>Quer contar algo para o manager? (opcional)</label>
                  <TextArea tone="desk" id="sd-nota" rows={4} value={note} onChange={(e) => { dirty.current = true; setNote(e.target.value); setSent(false); }} placeholder="Como foram as últimas semanas" />
                </div>
                {err && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{err}</span>}
                <Button variant="accent" color={sent ? 'var(--paper)' : undefined} disabled={busy} onClick={send} style={{ cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.7 : 1 }}>{busy && <Spinner />}{busy ? 'Enviando…' : sent ? 'Check-in enviado ✓' : 'Enviar check-in de saúde'}</Button>
                <Button variant="ghost" size="md" aria-haspopup="dialog" onClick={() => setLeaving(true)}>Retirar o acordo</Button>
              </> : <>
                {last?.note && <div style={{ borderRadius: 'var(--r-18)', background: 'var(--ink-800)', border: '1px solid var(--ink-600)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}><span style={{ fontFamily: mono, fontSize: 'var(--fs-11)', color: 'var(--ink-300)' }}>COMENTÁRIO DE {fn.toUpperCase()}</span><span style={{ fontSize: 'var(--fs-15)', lineHeight: 1.5 }}>“{last.note}”</span></div>}
                <ButtonLink variant="accent" href={`/p/${projectId}/pessoas/${person.id}/eventos`}>Levar para o próximo 1:1</ButtonLink>
              </>}
            </aside>
          </div>
        )}
      </div>
      {leaving && <WithdrawConsent personId={person.id} agreed={agreed} onClose={() => setLeaving(false)} onDone={withdrawn} />}
    </div>
  );
}
