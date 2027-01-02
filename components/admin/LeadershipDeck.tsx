'use client';
import { Input } from '@/components/ds/Field';
import { Button } from '@/components/ds/Button';
import { useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { AccessFields, MIN_PASSWORD } from '../team/AccessFields';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '../wizard/useDeckDraft';
import { Err, Help, SummaryRow, Title } from '../wizard/parts';
import { Avatar, type AvatarConfig } from '../avatar/Avatar';
import { AvatarEditor, DEFAULT_AVATAR_CFG } from '../avatar/AvatarEditor';
import { chipStyle, label } from '../ds/tokens';
import { EMAIL_RE, LEADER_TITLES } from '@/lib/validation';
import { request } from '@/components/net/request';

export type LeadershipForm = { name: string; title: string; email: string; avatar: AvatarConfig; squadIds: string[]; memberIds: string[]; self?: boolean };
export type LeadershipDraft = Draft<LeadershipForm>;
export type LeadSquad = { id: string; name: string; color: string; personIds: string[]; leader: string | null };
export type LeadPerson = { id: string; name: string; title: string; avatar: AvatarConfig | null; squadNames: string[]; leader: string | null; isLeaderPerson: boolean; isMe?: boolean };
export type LeadershipView = { id: string; personId: string; name: string; title: string; email: string; avatar: AvatarConfig | null; squadIds: string[]; memberIds: string[]; invited: boolean };
const LAST = 4;

export function LeadershipDeck({ projectId, editing, squads, people, draft, onDraftChange, onClose, onSaved }: {
  projectId: string; editing: LeadershipView | null; squads: LeadSquad[]; people: LeadPerson[]; draft: LeadershipDraft | null; onDraftChange: (d: LeadershipDraft | null) => void; onClose: () => void; onSaved: () => void;
}) {
  const empty: LeadershipForm = editing
    ? { name: editing.name, title: editing.title, email: editing.email, avatar: { ...DEFAULT_AVATAR_CFG, ...(editing.avatar ?? {}), crown: true }, squadIds: editing.squadIds, memberIds: editing.memberIds }
    : { name: '', title: '', email: '', avatar: { ...DEFAULT_AVATAR_CFG, crown: true }, squadIds: [], memberIds: [] };
  const d = useDeckDraft<LeadershipForm>({ scope: 'leadership', entityId: projectId, empty, draft: editing ? null : draft, last: LAST, onDraftChange, persist: !editing });
  const { form, set } = d;
  const [errs, setErrs] = useState<{ name?: boolean; email?: boolean; password?: boolean }>({});
  const [password, setPassword] = useState(''); // fora do rascunho: a senha nunca é salva no banco como rascunho
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const TAG = editing ? 'ADMINISTRAÇÃO · EDITAR LIDERANÇA' : 'ADMINISTRAÇÃO · NOVA LIDERANÇA';
  // quem pode ser liderado: todos, menos a própria pessoa que lidera
  const me = people.find((p) => p.isMe);
  const canBeSelf = !editing && !!me && !me.isLeaderPerson;
  const self = !!form.self && canBeSelf;
  const reports = people.filter((p) => p.id !== (editing?.personId ?? (self ? me?.id : undefined)));
  const toggleSelf = () => {
    if (!me) return;
    if (self) { set({ self: false, name: '', title: '', avatar: { ...DEFAULT_AVATAR_CFG, crown: true }, memberIds: form.memberIds }); return; }
    set({ self: true, name: me.name, title: me.title, avatar: { ...DEFAULT_AVATAR_CFG, ...(me.avatar ?? {}), crown: true }, memberIds: form.memberIds.filter((x) => x !== me.id) });
    setErrs({});
  };

  const validate = (to: number) => {
    if (to > 0 && !form.name.trim()) return { at: 0, flags: { name: true } };
    if (to > 0 && !editing && !self && (!EMAIL_RE.test(form.email.trim()) || password.length < MIN_PASSWORD)) return { at: 0, flags: { email: !EMAIL_RE.test(form.email.trim()), password: password.length < MIN_PASSWORD } };
    return null;
  };
  const call = async (method: 'POST' | 'PATCH' | 'DELETE') => {
    setBusy(true); setServerError(null);
    try {
      const url = editing ? `/api/projects/${projectId}/leaderships/${editing.id}` : `/api/projects/${projectId}/leaderships`;
      const r = await request(url, { method, headers: { 'content-type': 'application/json' }, ...(method === 'DELETE' ? {} : { body: JSON.stringify({ name: form.name.trim(), title: form.title.trim(), ...(editing || self ? {} : { email: form.email.trim(), password }), ...(self ? { self: true } : {}), avatar: { ...form.avatar, crown: true }, squadIds: form.squadIds, memberIds: form.memberIds }) }) });
      const data = await r.json();
      if (!r.ok) { setServerError(data.error ?? 'Não deu para salvar. Tente de novo.'); return; }
      d.done(); onSaved();
    } catch { setServerError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const go = (k: number) => {
    const to = Math.max(0, k);
    const e = validate(to > LAST ? 99 : to);
    if (e) { setErrs(e.flags); d.goTo(e.at); return; }
    setErrs({});
    if (to > LAST) { void call(editing ? 'PATCH' : 'POST'); return; }
    d.goTo(to);
  };
  // escolher um squad já marca as pessoas dele; dá para ajustar na carta seguinte
  const toggleSquad = (s: LeadSquad) => {
    const on = form.squadIds.includes(s.id);
    if (on) { set({ squadIds: form.squadIds.filter((x) => x !== s.id) }); return; }
    const add = s.personIds.filter((p) => p !== editing?.personId && !form.memberIds.includes(p));
    set({ squadIds: [...form.squadIds, s.id], memberIds: [...form.memberIds, ...add] });
  };
  const toggleMember = (id: string) => set({ memberIds: form.memberIds.includes(id) ? form.memberIds.filter((x) => x !== id) : [...form.memberIds, id] });
  const rowStyle = (on: boolean) => ({ display: 'flex', alignItems: 'center', gap: 'var(--sp-10)', minHeight: 56, width: '100%', boxSizing: 'border-box', textAlign: 'left', fontFamily: 'inherit', color: 'var(--ink-900)', cursor: 'pointer', borderRadius: 'var(--r-14)', border: '1.5px solid var(--ink-900)', background: on ? 'var(--paper)' : 'color-mix(in srgb, var(--paper) 45%, transparent)', padding: '6px 10px' }) as const;
  const pillOn = (on: boolean, t: string) => <span style={{ marginLeft: 'auto', ...label(11), border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '3px 8px', background: on ? 'var(--ink-900)' : 'transparent', color: on ? 'var(--paper)' : 'var(--ink-900)', whiteSpace: 'nowrap' }}>{t}</span>;

  const cards: DeckCard[] = [
    { id: 'quem', size: 'sm', bg: 'var(--deck-skills)', node: (<>
      <Title>Quem vai liderar?</Title><Help>{editing ? 'Dá para ajustar nome, cargo, avatar, squads e pessoas.' : self ? 'Você usa a sua própria carta do Time e continua entrando com a sua conta.' : 'A pessoa entra como manager deste projeto. Crie uma senha provisória e passe o e-mail e a senha para ela.'}</Help>
      {canBeSelf && <button type="button" aria-pressed={self} onClick={toggleSelf} style={{ ...chipStyle(self), alignSelf: 'flex-start', minHeight: 44, padding: '0 16px' }}>{self ? '✓ Eu serei a liderança' : 'Eu serei a liderança'}</button>}
      <Input type="text" aria-label="Nome da liderança" placeholder="Ex.: Marina Lopes" value={form.name} onChange={(e) => { set({ name: e.target.value }); setErrs((x) => ({ ...x, name: false })); }} />
      <Err show={errs.name}>Escreva o nome para seguir.</Err>
      <label htmlFor="lw-cargo" style={label()}>CARGO · OPCIONAL</label>
      <Input id="lw-cargo" type="text" placeholder="Ex.: Head de Design" value={form.title} onChange={(e) => set({ title: e.target.value })} />
      <div role="group" aria-label="Sugestões de cargo" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>{LEADER_TITLES.map((t) => <button key={t} type="button" aria-pressed={form.title === t} className="tw-chip" onClick={() => set({ title: t })} style={chipStyle(form.title === t)}>{t}</button>)}</div>
      {!self && <>
      <label htmlFor="lw-email" style={label()}>E-MAIL DE ACESSO</label>
      <Input id="lw-email" type="email" placeholder="nome@empresa.com" value={form.email} readOnly={!!editing} onChange={(e) => { set({ email: e.target.value }); setErrs((x) => ({ ...x, email: false })); }} style={editing ? { opacity: 0.6 } : undefined} />
      <Err show={errs.email}>Coloque um e-mail válido para o acesso.</Err>
      {!editing && <AccessFields id="lw-senha" email={form.email.trim()} password={password} onPassword={(v) => { setPassword(v); setErrs((x) => ({ ...x, password: false })); }} error={errs.password} />}
      </>}
    </>) },
    { id: 'avatar', size: 'lg', bg: 'var(--paper)', node: (<><Title>Monte o avatar</Title><Help>Ele aparece na carta de liderança e no topo da plataforma para essa pessoa.</Help><AvatarEditor value={form.avatar} onChange={(avatar) => set({ avatar: { ...avatar, crown: true } })} /></>) },
    { id: 'squads', size: 'sm', bg: 'var(--deck-agente)', optional: true, node: (<>
      <Title>Quais squads ficam com essa liderança?</Title><Help>Toque para incluir. As pessoas do squad entram junto e dá para ajustar na próxima carta.</Help>
      {squads.length === 0 && <span style={{ fontSize: 'var(--fs-14)' }}>Ainda não há squads neste projeto. Crie na Gestão de time.</span>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>{squads.map((s) => { const on = form.squadIds.includes(s.id); return (
        <button key={s.id} type="button" aria-pressed={on} onClick={() => toggleSquad(s)} style={rowStyle(on)}>
          <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: '50%', background: s.color, border: '2px solid var(--ink-900)', flex: 'none' }} />
          <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}><span style={{ fontSize: 'var(--fs-15)', fontWeight: 700 }}>{s.name}</span><span style={{ fontSize: 'var(--fs-12)' }}>{s.personIds.length} {s.personIds.length === 1 ? 'pessoa' : 'pessoas'} · {s.leader && s.leader !== editing?.name ? `hoje com ${s.leader}` : 'sem liderança'}</span></span>
          {pillOn(on, on ? 'INCLUÍDO' : 'INCLUIR')}
        </button>); })}</div>
    </>) },
    { id: 'pessoas', size: 'sm', bg: 'var(--deck-saude)', optional: true, node: (<>
      <Title>Quem reporta para essa liderança?</Title><Help>As pessoas dos squads escolhidos já vêm marcadas. Toque para tirar ou incluir alguém.</Help>
      {reports.length === 0 && <span style={{ fontSize: 'var(--fs-14)' }}>Ainda não há outras pessoas no time.</span>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>{reports.map((p) => { const on = form.memberIds.includes(p.id); return (
        <button key={p.id} type="button" aria-pressed={on} onClick={() => toggleMember(p.id)} style={rowStyle(on)}>
          <span style={{ lineHeight: 0, borderRadius: '50%', border: '2px solid var(--ink-900)', flex: 'none' }}><Avatar {...(p.avatar ?? DEFAULT_AVATAR_CFG)} size={36} label="" /></span>
          <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}><span style={{ fontSize: 'var(--fs-15)', fontWeight: 700 }}>{p.name}</span><span style={{ fontSize: 'var(--fs-12)' }}>{[p.title, p.squadNames.join(', ') || 'sem squad', p.leader && p.leader !== editing?.name ? `hoje com ${p.leader}` : ''].filter(Boolean).join(' · ')}</span></span>
          {pillOn(on, on ? 'REPORTA' : 'INCLUIR')}
        </button>); })}</div>
    </>) },
    { id: 'resumo', size: 'sm', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>Confere a liderança?</Title>
      <Help>{!editing && !self && <>Ao confirmar, a pessoa já pode entrar com <span style={{ overflowWrap: 'anywhere' }}>{form.email.trim() || 'o e-mail informado'}</span> e a senha provisória <b style={{ fontFamily: "'JetBrains Mono', monospace", overflowWrap: 'anywhere' }}>{password || 'definida'}</b>. Passe os dois para ela: a Coops não envia e-mail. </>}Squads e pessoas escolhidos saem da liderança anterior.</Help>
      <div style={{ display: 'flex', gap: 'var(--sp-16)', flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <span style={{ lineHeight: 0, borderRadius: '50%', border: '2px solid var(--ink-900)' }} aria-hidden="true"><Avatar {...form.avatar} crown size={110} label="" /></span>
        <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
          <SummaryRow k="LIDERANÇA" v={`${form.name || '—'}${form.title ? ` · ${form.title}` : ''}`} />
          <SummaryRow k="SQUADS" v={form.squadIds.length ? form.squadIds.map((i) => squads.find((s) => s.id === i)?.name).filter(Boolean).join(', ') : 'Nenhum squad'} />
          <SummaryRow k="REPORTAM" v={form.memberIds.length ? `${form.memberIds.length} ${form.memberIds.length === 1 ? 'pessoa' : 'pessoas'}` : 'Ninguém ainda'} />
        </div>
      </div>
      {editing && <Button variant="outline" size="compact" disabled={busy} onClick={() => { if (window.confirm(`Remover a liderança de ${editing.name}? A carta da pessoa continua no time.`)) void call('DELETE'); }} style={{ alignSelf: 'flex-start' }}>Remover esta liderança</Button>}
    </>) },
  ];
  return (
    <BottomSheet tag={TAG} title={editing ? 'Editar liderança' : 'Nova liderança'} onClose={onClose}>
      <QuestionDeck tag={TAG} cards={cards} step={d.step} onGo={go} busy={busy} busyLabel="Salvando…" error={serverError} nextLabel={d.step === LAST ? (editing || self ? 'Salvar liderança' : 'Adicionar liderança') : 'Próxima'} />
    </BottomSheet>
  );
}
