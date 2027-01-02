'use client';
import { Input } from '@/components/ds/Field';
import { Button } from '@/components/ds/Button';
import { useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft } from '../wizard/useDeckDraft';
import { Err, Help, SummaryRow, Title } from '../wizard/parts';
import { Avatar, type AvatarConfig } from '../avatar/Avatar';
import { AvatarEditor, DEFAULT_AVATAR_CFG } from '../avatar/AvatarEditor';
import { AccessFields, MIN_PASSWORD } from '../team/AccessFields';
import { chipStyle, label } from '../ds/tokens';
import { EMAIL_RE, LEADER_TITLES } from '@/lib/validation';
import { SquadChoice, type SquadOpt } from '../team/SquadChoice';
import { request } from '@/components/net/request';

export type ManagedUser = { id: string; name: string; email: string; title: string; phone: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null; blocked: boolean; /** squad atual (um só por pessoa) */ squadId: string | null; /** pessoa do projeto que ainda não tem conta: o id é o da pessoa */ pending?: boolean; /** ainda usa a senha provisória, criada pela liderança */ provisional?: boolean; /** a conta também é usada em outro projeto: aqui só muda a carta da pessoa */ shared?: boolean; /** a própria pessoa criou a conta: e-mail e senha são dela */ ownLogin?: boolean; /** caminho do link de convite, enquanto ele está pendente */ inviteLink?: string };
type Form = { name: string; title: string; avatar: AvatarConfig; email: string; phone: string; role: 'IC' | 'MANAGER'; squadId: string | null };
const LAST = 4;
const TAG = 'USUÁRIO · EDITAR';

/** Manager edita um usuário do projeto no mesmo fluxo de "Meus dados": uma carta por vez, do nome ao resumo. */
export function AdminUserDeck({ projectId, user, squads, onClose, onSaved }: { projectId: string; user: ManagedUser; squads: SquadOpt[]; onClose: () => void; onSaved: () => void }) {
  const pending = !!user.pending;
  const shared = !!user.shared, lockedLogin = !pending && (shared || !!user.ownLogin);
  const start: Form = { name: user.name, title: user.title, avatar: { ...DEFAULT_AVATAR_CFG, ...(user.avatar ?? {}) }, email: user.email, phone: user.phone, role: user.role, squadId: user.squadId };
  const d = useDeckDraft<Form>({ scope: 'auser', entityId: user.id, empty: start, last: LAST, persist: false });
  const { form, set } = d;
  const [password, setPassword] = useState(''); // fica só no estado: nunca vai para rascunho
  const [errs, setErrs] = useState<{ name?: boolean; email?: boolean; password?: boolean }>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [copied, setCopied] = useState<'ok' | 'falhou' | null>(null);
  const copyInvite = async () => { try { await navigator.clipboard.writeText(`${window.location.origin}${user.inviteLink}`); setCopied('ok'); setTimeout(() => setCopied(null), 1800); } catch { setCopied('falhou'); } };
  const first = user.name.split(' ')[0];
  const url = pending ? `/api/projects/${projectId}/people/${user.id}/account` : `/api/projects/${projectId}/users/${user.id}`;

  const call = async (method: 'PATCH' | 'POST' | 'DELETE', body?: object) => {
    setBusy(true); setServerError(null);
    try {
      const r = await request(url, { method, headers: { 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { setServerError(data.error ?? 'Não deu para salvar. Tente de novo.'); return false; }
      return true;
    } catch { setServerError('Sem conexão. Tente de novo.'); return false; } finally { setBusy(false); }
  };
  const submit = async () => {
    const body = { name: form.name.trim(), title: form.title.trim(), email: form.email.trim(), role: form.role, avatar: form.avatar, ...(form.squadId !== user.squadId ? { squadId: form.squadId } : {}), ...(pending ? {} : { phone: form.phone.trim() }), ...(password ? { password } : {}) };
    if (await call(pending ? 'POST' : 'PATCH', body)) { d.done(); onSaved(); }
  };
  const validate = (to: number) => {
    if (to > 0 && !form.name.trim()) return { at: 0, flags: { name: true } };
    if (to > 3 && !EMAIL_RE.test(form.email.trim())) return { at: 3, flags: { email: true } };
    if (to > 3 && (pending || password) && password.length < MIN_PASSWORD) return { at: 3, flags: { password: true } };
    return null;
  };
  const go = (k: number) => {
    const to = Math.max(0, k);
    const e = validate(to > LAST ? 99 : to);
    if (e) { setErrs(e.flags); d.goTo(e.at); return; }
    setErrs({});
    if (to > LAST) { void submit(); return; }
    d.goTo(to);
  };
  const toggleBlock = async () => { if (await call('PATCH', { blocked: !user.blocked })) onSaved(); };
  const remove = async () => { if (await call('DELETE')) onSaved(); };

  const cards: DeckCard[] = [
    { id: 'quem', size: 'sm', bg: 'var(--deck-agente)', node: (<>
      <Title>Como {first} aparece no Coops?</Title><Help>Nome e cargo aparecem no hub e nas cartas de liderança.</Help>
      <Input type="text" aria-label="Nome" autoComplete="off" value={form.name} onChange={(e) => { set({ name: e.target.value }); setErrs((x) => ({ ...x, name: false })); }} />
      <Err show={errs.name}>Escreva o nome para seguir.</Err>
      <label htmlFor="au-cargo" style={label()}>CARGO · OPCIONAL</label>
      <Input id="au-cargo" type="text" value={form.title} placeholder="Ex.: Head de Design" onChange={(e) => set({ title: e.target.value })} />
      <div role="group" aria-label="Sugestões de cargo" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>{LEADER_TITLES.map((t) => <button key={t} type="button" aria-pressed={form.title === t} className="tw-chip" onClick={() => set({ title: t })} style={chipStyle(form.title === t)}>{t}</button>)}</div>
      <span style={label()}>PAPEL</span>
      {shared ? <span style={{ fontSize: 'var(--fs-14)' }}><b>{user.role === 'MANAGER' ? 'Manager' : 'IC'}</b> · A conta de {first} também é usada em outro projeto. Aqui você muda o nome, o cargo e o squad.</span> : <div role="radiogroup" aria-label="Papel" style={{ display: 'flex', gap: 'var(--sp-6)', flexWrap: 'wrap' }}>
        {([['IC', 'IC'], ['MANAGER', 'Manager']] as const).map(([k, t]) => <button key={k} type="button" role="radio" aria-checked={form.role === k} className="tw-chip" onClick={() => set({ role: k })} style={chipStyle(form.role === k)}>{t}</button>)}
      </div>}
      {user.inviteLink && <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', alignItems: 'flex-start' }}>
        <span style={label()}>CONVITE PENDENTE</span>
        <span style={{ fontSize: 'var(--fs-14)' }}>Envie o link só para {first}: quem abrir pode entrar no projeto como {user.role === 'MANAGER' ? 'manager' : 'IC'}.</span>
        <Button variant="dark" size="sm" aria-live="polite" onClick={copyInvite}>{copied === 'ok' ? 'Link copiado ✓' : 'Copiar link do convite'}</Button>
        {copied === 'falhou' && <Input type="text" readOnly aria-label="Link do convite" value={`${window.location.origin}${user.inviteLink}`} onFocus={(e) => e.target.select()} />}
      </div>}
      <div style={{ marginTop: 8, borderTop: '1.5px solid var(--ink-900)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
        <span style={label(11, '0.08em')}>{pending ? 'SEM ACESSO · CRIE A SENHA NO PASSO 4' : user.blocked ? 'ACESSO BLOQUEADO' : 'ACESSO LIBERADO'}</span>
        {!confirmDel ? (
          <span style={{ display: 'flex', gap: 'var(--sp-8)', flexWrap: 'wrap' }}>
            {!pending && !shared && <Button variant="dark" size="sm" disabled={busy} onClick={toggleBlock}>{user.blocked ? 'Desbloquear acesso' : 'Bloquear acesso'}</Button>}
            <Button variant="outline" size="sm" onClick={() => setConfirmDel(true)}>Excluir usuário</Button>
          </span>
        ) : (
          <div role="alert" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', fontSize: 'var(--fs-14)' }}>
            <span>{pending ? `Isso tira ${first} do projeto.` : `Isso tira ${first} do projeto${shared || user.ownLogin ? '. A conta continua sendo da pessoa' : ' e apaga a conta'}.`} Não dá para desfazer.</span>
            <span style={{ display: 'flex', gap: 'var(--sp-8)', flexWrap: 'wrap' }}>
              <Button variant="dark" size="sm" disabled={busy} onClick={remove}>{busy ? 'Excluindo…' : 'Sim, excluir'}</Button>
              <Button variant="outline" size="sm" onClick={() => setConfirmDel(false)}>Voltar</Button>
            </span>
          </div>
        )}
      </div>
    </>) },
    { id: 'avatar', size: 'lg', bg: 'var(--paper)', node: (<>{shared ? <><Title>O avatar de {first}</Title><Help>Só {first} muda o próprio avatar, porque a conta também é usada em outro projeto.</Help><span style={{ alignSelf: 'center', lineHeight: 0 }}><Avatar {...form.avatar} size={200} label={`Avatar de ${first}`} /></span></> : <><Title>Monte o avatar</Title><Help>Ele aparece no topo da plataforma, no perfil e nos decks.</Help><AvatarEditor value={form.avatar} onChange={(avatar) => set({ avatar })} /></>}</>) },
    { id: 'squad', size: 'sm', bg: 'var(--deck-agente)', node: (<>
      <Title>Em qual squad {first} fica?</Title><Help>{squads.length ? 'A pessoa senta à mesa do squad escolhido. Quem já estava em outro squad muda para este.' : 'Ainda não há squads neste projeto. Crie um na tela Time.'}</Help>
      <SquadChoice squads={squads} value={form.squadId} onChange={(id) => set({ squadId: id })} />
    </>) },
    { id: 'acesso', size: 'sm', bg: 'var(--deck-saude)', node: (<>
      <Title>Qual o acesso de {first}?</Title><Help>{pending ? 'Crie uma senha provisória para liberar o login e passe os dois para a pessoa.' : shared ? 'A conta também é usada em outro projeto. Só a própria pessoa muda o e-mail e a senha.' : lockedLogin ? 'A própria pessoa criou a conta. Só ela muda o e-mail e a senha.' : `${user.provisional ? `${first} ainda não trocou a senha provisória.` : `${first} já criou a própria senha.`} Se ela for esquecida, crie outra provisória. Deixe em branco para manter a atual.`}</Help>
      <Input type="email" aria-label="E-mail" autoComplete="off" readOnly={lockedLogin} value={form.email} onChange={(e) => { set({ email: e.target.value }); setErrs((x) => ({ ...x, email: false })); }} />
      <Err show={errs.email}>Coloque um e-mail válido para seguir.</Err>
      {!lockedLogin && <AccessFields id="au-senha" email={form.email.trim()} password={password} onPassword={(v) => { setPassword(v); setErrs((x) => ({ ...x, password: false })); }} error={errs.password} />}
      {!pending && !shared && <><label htmlFor="au-tel" style={label()}>TELEFONE · OPCIONAL</label>
      <Input id="au-tel" type="tel" autoComplete="off" value={form.phone} onChange={(e) => set({ phone: e.target.value })} /></>}
    </>) },
    { id: 'resumo', size: 'sm', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>Confere os dados de {first}?</Title><Help>{pending ? 'Ao salvar, a conta é criada e a pessoa já pode entrar.' : shared ? 'As mudanças valem só neste projeto.' : 'As mudanças aparecem também na conta da pessoa.'}</Help>
      <div style={{ display: 'flex', gap: 'var(--sp-16)', flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <span style={{ lineHeight: 0, borderRadius: '50%', border: '2px solid var(--ink-900)' }} aria-hidden="true"><Avatar {...form.avatar} crown={form.role === 'MANAGER'} size={120} label="" /></span>
        <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
          <SummaryRow k="NOME" v={form.name || '—'} /><SummaryRow k="CARGO" v={form.title || 'Sem cargo'} /><SummaryRow k="E-MAIL" v={form.email || '—'} />
          <SummaryRow k="SQUAD" v={squads.find((q) => q.id === form.squadId)?.name ?? 'Sem squad'} /><SummaryRow k="PAPEL" v={form.role === 'MANAGER' ? 'Manager' : 'IC'} /><SummaryRow k="SENHA" v={password ? 'Provisória, vale ao salvar' : pending ? '—' : user.provisional ? 'Provisória, ainda não trocada' : 'Criada pela própria pessoa'} />
        </div>
      </div>
    </>) },
  ];
  return (
    <BottomSheet tag={TAG} title={`Editar ${user.name}`} onClose={onClose}>
      <QuestionDeck tag={TAG} cards={cards} step={d.step} onGo={go} busy={busy} busyLabel="Salvando…" error={serverError} nextLabel={d.step === LAST ? (pending ? 'Criar acesso' : 'Salvar dados') : 'Próxima'} />
    </BottomSheet>
  );
}
