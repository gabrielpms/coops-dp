'use client';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/avatar/Avatar';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { FocusBody, FocusCard } from '@/components/ds/FocusCard';
import { OpenDetail } from '@/components/ds/OpenDetail';
import { label } from '@/components/ds/tokens';
import { CONVERSA_GERAL, type Participante } from '@/lib/initiativeThreads';
import { PeoplePicker, toggled, type Pessoa } from './PeoplePicker';
import type { Conversations } from './useConversations';

const SHOWN = 6;

/** Folha "Quem participa?". Só vai para o servidor o que a pessoa marcou ou desmarcou: quem edita ao mesmo tempo não desfaz o que ela fez. */
function TeamSheet({ initiativeId, team, people, onClose, onSaved, onStale }: { initiativeId: string; team: Participante[]; people: Pessoa[]; onClose: () => void; onSaved: () => void; onStale: () => void }) {
  const [before] = useState(() => team.map((p) => p.id));
  const [chosen, setChosen] = useState(before);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // quem participa e saiu do projeto continua na lista, para poder ser desmarcado
  const all = [...people, ...team.filter((t) => !people.some((p) => p.id === t.id))];
  const save = async () => {
    if (busy) return;
    const add = chosen.filter((id) => !before.includes(id) && all.some((p) => p.id === id)), remove = before.filter((id) => !chosen.includes(id));
    if (!add.length && !remove.length) { onClose(); return; }
    setBusy(true); setError(null);
    try {
      const r = await fetch(`/api/initiatives/${initiativeId}/participants`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ add, remove }) });
      if (r.ok) { onSaved(); return; }
      const d = await r.json().catch(() => ({}));
      setError(d.error ?? 'Não deu para salvar. Tente de novo.');
      if (r.status === 400 || d.code === 'CLOSED') onStale(); // alguém saiu do projeto, ou a iniciativa foi encerrada
    } catch { setError('Sem conexão. Tente de novo.'); }
    setBusy(false);
  };
  return (
    <BottomSheet tag="INICIATIVA · PARTICIPANTES" title="Quem participa?" sub={null} onClose={onClose}>
      <div className="coops-wz-card" style={{ boxSizing: 'border-box', borderRadius: 'var(--r-26)', background: 'var(--deck-agente)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-28)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
        <PeoplePicker label="Quem participa?" people={all} chosen={chosen} onToggle={(id) => { setChosen((c) => toggled(c, id)); setError(null); }} />
      </div>
      {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{error}</span>}
      <Button variant="primary" size="md" aria-disabled={busy} onClick={save} style={{ alignSelf: 'flex-end', cursor: busy ? 'wait' : 'pointer' }}>{busy ? 'Salvando…' : 'Salvar'}</Button>
    </BottomSheet>
  );
}

const Face = ({ p, size }: { p: Participante; size: number }) => <span className="co-team-av"><Avatar {...DEFAULT_AVATAR_CFG} {...(p.avatar ?? {})} crown={false} size={size} label="" /></span>;

/** Todos os participantes, na carta em foco. */
export const TeamList = ({ team }: { team: Participante[] }) => <ul className="co-team-all">{team.map((p) => <li key={p.id}><Face p={p} size={44} /><span>{p.name}</span></li>)}</ul>;
const headcount = (n: number, closed: boolean) => (n ? `${n} ${n === 1 ? 'pessoa' : 'pessoas'} ${closed ? (n === 1 ? 'participou' : 'participaram') : 'na mesa'}` : 'Ninguém na mesa');

/** A faixa de quem está na iniciativa, na mesa e no "Confere se entendi?". Encerrada, só se lê. */
export function InitiativeTeam({ initiativeId, team, people, closed, talks, onTalk, onRefresh }: {
  initiativeId: string; team: Participante[]; /** pessoas ativas do projeto */ people: Pessoa[]; closed: boolean; talks: Conversations; onTalk: (thread: string) => void; onRefresh: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [all, setAll] = useState<DOMRect | null>(null);
  const more = useRef<HTMLButtonElement>(null);
  const rest = team.length - SHOWN;
  const n = talks.count(CONVERSA_GERAL);
  const band = useRef<HTMLDivElement>(null);
  // encerrada com a folha aberta: o botão que a abriu sai da tela, e o foco fica na faixa
  useEffect(() => { if (!editing && closed && document.activeElement === document.body) band.current?.focus({ preventScroll: true }); }, [editing, closed]);
  if (closed && !team.length && !n && !editing && !all) return null;
  return (
    <div ref={band} tabIndex={-1} role="group" aria-label="Participantes" className="co-team">
      {(!closed || team.length > 0) && <span style={{ ...label(12, '0.08em'), color: 'var(--ink-300)' }}>{closed ? 'PARTICIPARAM' : 'NA MESA'}{team.length > 0 && ` · ${team.length}`}</span>}
      {team.length > 0 ? (
        <ul>
          {team.slice(0, SHOWN).map((p) => (
            <li key={p.id}><Face p={p} size={28} /><span>{p.name}</span></li>
          ))}
          {rest > 0 && <li><OpenDetail ref={more} look="text" aria-label={`e mais ${rest}: ver todos os participantes`} onClick={(e) => setAll(e.currentTarget.getBoundingClientRect())}>e mais {rest}</OpenDetail></li>}
        </ul>
      ) : !closed && <span style={{ fontSize: 'var(--fs-15)' }}>Ninguém marcado ainda.</span>}
      <span className="co-team-act">
        {!closed && <Button variant="ghost" size="sm" aria-haspopup="dialog" onClick={() => setEditing(true)}>{team.length ? 'Editar participantes' : 'Marcar quem participa'}</Button>}
        {(!closed || n > 0) && <Button variant="ghost" size="sm" data-talk={CONVERSA_GERAL} aria-haspopup="dialog" onClick={() => onTalk(CONVERSA_GERAL)}>Conversa da iniciativa{n > 0 && ` · ${n}`}</Button>}
      </span>
      {all && (
        <FocusCard origin={all} bg="var(--deck-agente)" ariaLabel={headcount(team.length, closed)} onClose={() => { setAll(null); (more.current ?? band.current)?.focus({ preventScroll: true }); }}>
          {(close) => <FocusBody kicker="INICIATIVA › PARTICIPANTES" title={headcount(team.length, closed)} close={close}><TeamList team={team} /></FocusBody>}
        </FocusCard>
      )}
      {editing && <TeamSheet initiativeId={initiativeId} team={team} people={people} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); onRefresh(); }} onStale={onRefresh} />}
    </div>
  );
}
