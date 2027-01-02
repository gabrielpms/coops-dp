'use client';
import { Input } from '@/components/ds/Field';
import { useState } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '../wizard/useDeckDraft';
import { Err, Help, SummaryRow, Title } from '../wizard/parts';
import { Avatar, type AvatarConfig } from '../avatar/Avatar';
import { AvatarEditor, DEFAULT_AVATAR_CFG } from '../avatar/AvatarEditor';
import { chipStyle, label } from '../ds/tokens';
import { EMAIL_RE, LEADER_TITLES } from '@/lib/validation';
import { request } from '@/components/net/request';

export type UserForm = { name: string; title: string; phone: string; avatar: AvatarConfig; email: string };
export type UserDraft = Draft<UserForm>;
export type UserData = { id: string; name: string; email: string; title: string; phone: string; avatar: AvatarConfig | null; role: 'IC' | 'MANAGER' };
const LAST = 4;
const TAG = 'MEUS DADOS · EDITAR';

export function UserDeck({ user, draft, onDraftChange, onClose, onSaved }: { user: UserData; draft: UserDraft | null; onDraftChange: (d: UserDraft | null) => void; onClose: () => void; onSaved: () => void }) {
  const start: UserForm = { name: user.name, title: user.title, phone: user.phone, avatar: { ...DEFAULT_AVATAR_CFG, ...(user.avatar ?? {}) }, email: user.email };
  const d = useDeckDraft<UserForm>({ scope: 'udata', entityId: user.id, empty: start, draft, last: LAST, onDraftChange });
  const { form, set } = d;
  // Senhas ficam só neste estado: nunca entram no rascunho salvo no servidor.
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const setP = (patch: Partial<typeof pw>) => setPw((x) => ({ ...x, ...patch }));
  const changingPw = pw.next.length > 0;
  const [errs, setErrs] = useState<{ name?: boolean; email?: boolean; pwCurrent?: boolean; pwNext?: boolean; pwConfirm?: boolean }>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const emailChanged = form.email.trim().toLowerCase() !== user.email;

  const validate = (to: number) => {
    if (to > 0 && !form.name.trim()) return { at: 0, flags: { name: true } };
    if (to > 2 && !EMAIL_RE.test(form.email.trim())) return { at: 2, flags: { email: true } };
    if (to > 3 && changingPw) {
      const flags = { pwNext: pw.next.length < 8, pwConfirm: pw.next !== pw.confirm };
      if (flags.pwNext || flags.pwConfirm) return { at: 3, flags };
    }
    if (to > 2 && emailChanged && !pw.current) return { at: 2, flags: { pwCurrent: true } };
    if (to > 3 && changingPw && !pw.current) return { at: 3, flags: { pwCurrent: true } };
    return null;
  };
  const submit = async () => {
    setBusy(true); setServerError(null);
    try {
      const r = await request('/api/me', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: form.name.trim(), title: form.title.trim(), phone: form.phone.trim(), avatar: form.avatar, email: form.email.trim(), ...(emailChanged || changingPw ? { currentPassword: pw.current } : {}), ...(changingPw ? { newPassword: pw.next } : {}) }) });
      const data = await r.json();
      if (!r.ok) { setServerError(data.error ?? 'Não deu para salvar. Tente de novo.'); return; }
      d.done(); await request(`/api/drafts?scope=udata&entityId=${user.id}`, { method: 'DELETE' }, 8000).catch(() => {}); onSaved();
    } catch { setServerError('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const go = (k: number) => {
    const to = Math.max(0, k);
    const e = validate(to > LAST ? 99 : to);
    if (e) { setErrs(e.flags); d.goTo(e.at); return; }
    setErrs({});
    if (to > LAST) { void submit(); return; }
    d.goTo(to);
  };

  const cards: DeckCard[] = [
    { id: 'quem', size: 'sm', bg: 'var(--deck-agente)', node: (<>
      <Title>Como você aparece no Coops?</Title><Help>Nome e cargo aparecem no hub e nas cartas de liderança.</Help>
      <Input type="text" aria-label="Seu nome" autoComplete="name" value={form.name} onChange={(e) => { set({ name: e.target.value }); setErrs((x) => ({ ...x, name: false })); }} />
      <Err show={errs.name}>Escreva seu nome para seguir.</Err>
      <label htmlFor="uw-cargo" style={label()}>CARGO · OPCIONAL</label>
      <Input id="uw-cargo" type="text" value={form.title} placeholder="Ex.: Head de Design" onChange={(e) => set({ title: e.target.value })} />
      <div role="group" aria-label="Sugestões de cargo" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>{LEADER_TITLES.map((t) => <button key={t} type="button" aria-pressed={form.title === t} className="tw-chip" onClick={() => set({ title: t })} style={chipStyle(form.title === t)}>{t}</button>)}</div>
    </>) },
    { id: 'avatar', size: 'lg', bg: 'var(--paper)', node: (<><Title>Monte o avatar</Title><Help>Ele aparece no topo da plataforma, no seu perfil e nos decks.</Help><AvatarEditor value={form.avatar} onChange={(avatar) => set({ avatar })} /></>) },
    { id: 'email', size: 'sm', bg: 'var(--deck-saude)', node: (<>
      <Title>Qual é o seu e-mail?</Title><Help>É por ele que você entra e recebe os avisos dos projetos.</Help>
      <Input type="email" aria-label="Seu e-mail" autoComplete="email" value={form.email} onChange={(e) => { set({ email: e.target.value }); setErrs((x) => ({ ...x, email: false })); }} />
      <Err show={errs.email}>Coloque um e-mail válido para seguir.</Err>
      {emailChanged && <><label htmlFor="uw-senha" style={label()}>SENHA ATUAL · PARA TROCAR O E-MAIL</label><Input id="uw-senha" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => { setP({ current: e.target.value }); setErrs((x) => ({ ...x, pwCurrent: false })); }} /><Err show={errs.pwCurrent}>Escreva a senha atual para seguir.</Err></>}
      <label htmlFor="uw-tel" style={label()}>TELEFONE · OPCIONAL</label>
      <Input id="uw-tel" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
    </>) },
    { id: 'senha', size: 'sm', bg: '#FFD9A0', node: (<>
      <Title>Quer trocar a senha?</Title><Help>Deixe em branco para manter a atual. Ao trocar, suas outras sessões e as conexões do Claude são encerradas.</Help>
      <label htmlFor="uw-senha-atual" style={label()}>SENHA ATUAL</label>
      <Input id="uw-senha-atual" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => { setP({ current: e.target.value }); setErrs((x) => ({ ...x, pwCurrent: false })); }} />
      <Err show={errs.pwCurrent}>Escreva a senha atual para trocar.</Err>
      <label htmlFor="uw-senha-nova" style={label()}>NOVA SENHA · MÍNIMO 8 CARACTERES</label>
      <Input id="uw-senha-nova" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => { setP({ next: e.target.value }); setErrs((x) => ({ ...x, pwNext: false })); }} />
      <Err show={errs.pwNext}>A nova senha precisa ter pelo menos 8 caracteres.</Err>
      <label htmlFor="uw-senha-conf" style={label()}>CONFIRME A NOVA SENHA</label>
      <Input id="uw-senha-conf" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => { setP({ confirm: e.target.value }); setErrs((x) => ({ ...x, pwConfirm: false })); }} />
      <Err show={errs.pwConfirm}>As senhas não são iguais.</Err>
    </>) },
    { id: 'resumo', size: 'sm', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>Confere seus dados?</Title><Help>As mudanças aparecem em todos os projetos.</Help>
      <div style={{ display: 'flex', gap: 'var(--sp-16)', flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <span style={{ lineHeight: 0, borderRadius: '50%', border: '2px solid var(--ink-900)' }} aria-hidden="true"><Avatar {...form.avatar} size={120} label="" /></span>
        <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)' }}>
          <SummaryRow k="NOME" v={form.name || '—'} /><SummaryRow k="CARGO" v={form.title || 'Sem cargo'} /><SummaryRow k="E-MAIL" v={form.email || '—'} /><SummaryRow k="SENHA" v={changingPw ? 'Será trocada' : 'Sem mudança'} />
        </div>
      </div>
    </>) },
  ];
  return (
    <BottomSheet tag={TAG} title="Editar meus dados" onClose={onClose}>
      <QuestionDeck tag={TAG} cards={cards} step={d.step} onGo={go} busy={busy} busyLabel="Salvando…" error={serverError} nextLabel={d.step === LAST ? 'Salvar meus dados' : 'Próxima'} />
    </BottomSheet>
  );
}
