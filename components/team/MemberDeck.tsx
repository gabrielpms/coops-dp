'use client';
import { AccessFields, MIN_PASSWORD } from './AccessFields';
import { DateCalendar } from '@/components/ds/DateCalendar';
import { tenureLong } from '@/lib/format';
import { useState, type ReactNode } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '../wizard/useDeckDraft';
import { Avatar, type AvatarConfig } from '../avatar/Avatar';
import { AvatarEditor, DEFAULT_AVATAR_CFG } from '../avatar/AvatarEditor';
import { cardInput, chipStyle, label } from '../ds/tokens';
import { EMAIL_RE } from '@/lib/validation';
import { SquadChoice, type SquadOpt } from './SquadChoice';

export type MemberForm = { name: string; title: string; avatar: AvatarConfig; mainSkill: string; joinedAt: string; email: string; squadId: string | null };
export type MemberDraft = Draft<MemberForm>;
const empty = (squadId: string | null): MemberForm => ({ name: '', title: '', avatar: { ...DEFAULT_AVATAR_CFG }, mainSkill: '', joinedAt: '', email: '', squadId });
const TAG = 'TIME · NOVO MEMBRO';

const Title = ({ children }: { children: ReactNode }) => <span style={{ fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15 }}>{children}</span>;
const Help = ({ children }: { children: ReactNode }) => <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>{children}</span>;
const Err = ({ show, children }: { show?: boolean; children: ReactNode }) => (show ? <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600 }}>{children}</span> : null);

export function MemberDeck({ projectId, skills, squads = [], defaultSquadId = null, lockedSquad, draft, onDraftChange, onClose, onSaved }: {
  projectId: string; skills: string[]; squads?: SquadOpt[]; defaultSquadId?: string | null; /** quando o cadastro começa dentro de um squad: não pergunta, a pessoa já entra nele */ lockedSquad?: { id: string; name: string };
  draft: MemberDraft | null; onDraftChange: (d: MemberDraft | null) => void; onClose: () => void; onSaved: () => void;
}) {
  const askSquad = !lockedSquad && squads.length > 0;
  const EMAIL_AT = askSquad ? 5 : 4; // posição da carta de e-mail e senha
  const LAST = EMAIL_AT + 1;
  const d = useDeckDraft<MemberForm>({ scope: 'member', entityId: projectId, empty: empty(lockedSquad?.id ?? defaultSquadId), draft, last: LAST, onDraftChange });
  const { form, set } = d;
  const [errs, setErrs] = useState<{ name?: boolean; email?: boolean; password?: boolean }>({});
  const [password, setPassword] = useState(''); // fora do rascunho: a senha nunca é salva no banco como rascunho
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const emailOk = EMAIL_RE.test(form.email.trim());
  const validate = (to: number) => {
    if (to > 0 && !form.name.trim()) return { at: 0, flags: { name: true } };
    if (to > EMAIL_AT && (!emailOk || password.length < MIN_PASSWORD)) return { at: EMAIL_AT, flags: { email: !emailOk, password: password.length < MIN_PASSWORD } };
    return null;
  };
  const submit = async () => {
    setBusy(true); setServerError(null);
    try {
      const r = await fetch(`/api/projects/${projectId}/members`, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: form.name.trim(), title: form.title.trim(), avatar: form.avatar, mainSkill: form.mainSkill.trim(), joinedAt: form.joinedAt, email: form.email.trim(), password, squadId: lockedSquad ? lockedSquad.id : askSquad ? form.squadId : null }) });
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
    if (to > LAST) { void submit(); return; }
    d.goTo(to);
  };

  const cards: DeckCard[] = [
    { id: 'quem', size: 'sm', bg: 'var(--lilac-300)', node: (<>
      <Title>Quem está chegando?</Title><Help>Nome e cargo aparecem na carta da pessoa.</Help>
      <input type="text" aria-label="Nome da pessoa" placeholder="Ex.: Joana Reis" value={form.name} onChange={(e) => { set({ name: e.target.value }); setErrs((x) => ({ ...x, name: false })); }} style={cardInput} />
      <Err show={errs.name}>Escreva o nome da pessoa para seguir.</Err>
      <label htmlFor="mw-cargo" style={label()}>CARGO · OPCIONAL</label>
      <input id="mw-cargo" type="text" placeholder="Ex.: Senior Product Designer" value={form.title} onChange={(e) => set({ title: e.target.value })} style={cardInput} />
    </>) },
    { id: 'avatar', size: 'lg', bg: 'var(--paper)', node: (<><Title>Monte o avatar</Title><Help>Ele aparece na carta, na mesa do squad e nos decks.</Help><AvatarEditor value={form.avatar} onChange={(avatar) => set({ avatar })} /></>) },
    { id: 'skill', size: 'sm', bg: 'var(--deck-skills)', optional: true, node: (<>
      <Title>Qual é a skill principal?</Title><Help>Escreva com as suas palavras ou use uma sugestão. Vira o selo amarelo da carta.</Help>
      <input type="text" aria-label="Skill principal" placeholder="Ex.: Pesquisa" value={form.mainSkill} onChange={(e) => set({ mainSkill: e.target.value })} style={cardInput} />
      {skills.length > 0 && <><span style={label()}>SUGESTÕES DO PROJETO</span>
        <div role="group" aria-label="Sugestões de skill" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>{skills.map((s) => <button key={s} type="button" aria-pressed={form.mainSkill === s} className="tw-chip" onClick={() => set({ mainSkill: s })} style={chipStyle(form.mainSkill === s)}>{s}</button>)}</div></>}
    </>) },
    { id: 'entrada', size: 'sm', bg: 'var(--deck-brain)', optional: true, node: (<>
      <Title>Quando a pessoa entrou?</Title><Help>Escolha o dia no calendário. A data calcula o tempo de casa na carta.</Help>
      <DateCalendar value={form.joinedAt} onChange={(iso) => set({ joinedAt: iso })} max={new Date().toISOString().slice(0, 10)} />
      <span style={{ fontSize: 'var(--fs-14)', fontWeight: 600 }}>{form.joinedAt ? `Tempo de casa: ${tenureLong(form.joinedAt).replace(' de casa', '')}` : 'Escolha a data para calcular o tempo de casa.'}</span>
    </>) },
    ...(askSquad ? [{ id: 'squad', size: 'sm' as const, bg: 'var(--deck-agente)', optional: true, node: (<>
      <Title>Em qual squad entra?</Title><Help>A pessoa senta à mesa do squad escolhido. Quem já estava em outro squad muda para este. Dá para mudar depois.</Help>
      <SquadChoice squads={squads} value={form.squadId} onChange={(id) => set({ squadId: id })} />
    </>) } as DeckCard] : []),
    { id: 'email', size: 'sm', bg: 'var(--deck-saude)', node: (<>
      <Title>Qual o acesso da pessoa?</Title><Help>Ela entra no Coops com este e-mail e a senha que você criar aqui. Passe os dois para ela.</Help>
      <input type="email" aria-label="E-mail da pessoa" placeholder="nome@empresa.com" value={form.email} onChange={(e) => { set({ email: e.target.value }); setErrs((x) => ({ ...x, email: false })); }} style={cardInput} />
      <Err show={errs.email}>Coloque um e-mail válido para o acesso.</Err>
      <AccessFields id="mb-senha" email={form.email.trim()} password={password} onPassword={(v) => { setPassword(v); setErrs((x) => ({ ...x, password: false })); }} error={errs.password} />
    </>) },
    { id: 'resumo', size: 'sm', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>Confere a carta?</Title><Help>Ao criar, a carta entra no time e a pessoa já pode entrar com {form.email.trim() || 'o e-mail informado'} e a senha <b style={{ fontFamily: "'JetBrains Mono', monospace" }}>{password || 'definida'}</b>.</Help>
      <div aria-hidden="true" style={{ alignSelf: 'flex-start', width: 220, borderRadius: 'var(--r-18)', background: 'var(--ink-800)', color: 'var(--paper)', border: '2px solid var(--ink-900)', overflow: 'hidden' }}>
        <div style={{ background: form.avatar.bg ?? 'var(--lilac-300)', padding: '14px 14px 0', display: 'flex', justifyContent: 'center', borderBottom: '1.5px solid var(--ink-900)' }}><Avatar {...form.avatar} size={120} label="" /></div>
        <div style={{ padding: 'var(--sp-12)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--sp-4)', textAlign: 'center' }}>
          <span style={{ fontSize: 'var(--fs-18)', fontWeight: 700 }}>{form.name || 'Nome da pessoa'}</span>
          <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>{form.title || 'Cargo'}</span>
          {form.mainSkill && <span style={{ marginTop: 6, fontSize: 'var(--fs-12)', fontWeight: 600, color: 'var(--ink-900)', background: 'var(--deck-skills)', borderRadius: 'var(--r-pill)', padding: '4px 10px' }}>{form.mainSkill}</span>}
          {(lockedSquad?.name ?? squads.find((q) => q.id === form.squadId)?.name) && <span style={{ marginTop: 6, ...label(10, '0.06em') }}>SQUAD · {(lockedSquad?.name ?? squads.find((q) => q.id === form.squadId)?.name ?? '').toUpperCase()}</span>}
        </div>
      </div>
    </>) },
  ];
  return (
    <BottomSheet tag={TAG} title="Novo membro" onClose={onClose}>
      <QuestionDeck tag={TAG} cards={cards} step={d.step} onGo={go} busy={busy} busyLabel="Criando carta…" error={serverError} nextLabel={d.step === LAST ? 'Criar e liberar acesso' : 'Próxima'} />
    </BottomSheet>
  );
}
