'use client';
import { Input, TextArea } from '@/components/ds/Field';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { QuestionDeck, type DeckCard } from '../wizard/QuestionDeck';
import { useDeckDraft, type Draft } from '../wizard/useDeckDraft';
import { Err, Help, SummaryRow, Title } from '../wizard/parts';
import { chipStyle, label } from '../ds/tokens';

export type StudyType = 'CURSO' | 'LIVRO' | 'VIDEO' | 'ARTIGO' | 'PODCAST' | 'LINK';
export const STUDY_META: Record<StudyType, { label: string; hint: string; q: string; unit: string }> = {
  LIVRO: { label: 'Livro', hint: 'Um livro, capítulo a capítulo.', q: 'Qual é o livro?', unit: 'capítulos' },
  VIDEO: { label: 'Vídeo', hint: 'Palestra, aula gravada ou vídeo de referência.', q: 'Qual é o vídeo?', unit: 'partes' },
  ARTIGO: { label: 'Artigo', hint: 'Um texto ou estudo para ler com calma.', q: 'Qual é o artigo?', unit: 'seções' },
  CURSO: { label: 'Curso', hint: 'Um curso com módulos.', q: 'Qual é o curso?', unit: 'módulos' },
  PODCAST: { label: 'Podcast', hint: 'Episódios para ouvir aos poucos.', q: 'Qual é o podcast?', unit: 'episódios' },
  LINK: { label: 'Link', hint: 'Qualquer outro material que vale guardar.', q: 'Qual é o material?', unit: 'blocos' },
};
export type StudyView = { id: string; type: StudyType; title: string; url: string; skillId: string; skillName: string; progress: number; total: number; notes: string; fromPowerUp?: boolean; /** nome de quem sugeriu o conteúdo */ suggestedBy?: string | null; /** o motivo que veio com a sugestão; vazio sem motivo */ suggestedReason?: string };
export type StudyForm = { title: string; total: number; url: string; skillId: string; /** só na sugestão */ reason?: string };
export type StudyDraft = Draft<StudyForm>;
const SIZES = [5, 10, 20];
const REASON_MAX = 500;
const ERR = { title: 'Dê um título ao conteúdo para seguir.', url: 'Confira o link: ele não parece um endereço. Ou deixe em branco.' };
const linkOk = (text: string) => {
  const v = text.trim();
  if (!v) return true;
  if (/\s/.test(v)) return false;
  try { const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`); return u.hostname.includes('.') && !u.username; } catch { return false; }
};

/** Sugestão que nasce em Skills: a skill já está definida, e a folha diz qual é. `returnFocus` é de quem abriu a folha. */
type FromSkill = { skill?: { id: string; name: string }; returnFocus?: RefObject<HTMLElement | null> };
const ForSkill = ({ name, children }: { name: string; children?: string }) => <span style={{ lineHeight: 1.4, overflowWrap: 'anywhere' }}>Para a skill <strong style={{ color: 'var(--paper)' }}>{name}</strong>.{children}</span>;

/** `suggest`: o manager escolhe o tipo do que vai sugerir. */
export function TypePicker({ suggest, skill, returnFocus, onPick, onClose }: FromSkill & { suggest?: boolean; onPick: (t: StudyType) => void; onClose: () => void }) {
  return (
    <BottomSheet tag={suggest ? 'BRAIN GYM · SUGERIR CONTEÚDO' : 'BRAIN GYM · NOVO CONTEÚDO'} title={suggest ? 'O que você quer sugerir?' : 'O que você vai estudar?'} sub={skill ? <ForSkill name={skill.name} /> : null} onClose={onClose} returnFocus={returnFocus}>
      <p style={{ margin: 0, fontSize: 'var(--fs-14)', color: 'var(--ink-300)' }}>Escolha uma carta. Depois vêm as perguntas, uma por carta.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 'var(--sp-12)' }}>
        {(Object.keys(STUDY_META) as StudyType[]).map((t) => (
          <button key={t} type="button" onClick={() => onPick(t)} className="coops-card ev-opt" style={{ ['--evs' as string]: '#B0507F', fontFamily: 'inherit', textAlign: 'left', minHeight: 150, borderRadius: 'var(--r-18)', background: 'var(--deck-brain)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', cursor: 'pointer' }}>
            <span style={{ fontSize: 'var(--fs-20)', fontWeight: 700 }}>{STUDY_META[t].label}</span><span style={{ fontSize: 'var(--fs-13)', lineHeight: 1.4 }}>{STUDY_META[t].hint}</span>
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}

/** Conteúdo novo no próprio deck ou, com `suggestTo` (o primeiro nome da pessoa), sugestão de um manager: outra rota, outro rascunho e a carta do motivo. Com `skill`, a sugestão já nasce ligada a ela: não pergunta qual é e guarda um rascunho por skill. */
export function StudyDeck({ personId, suggestTo, skill, returnFocus, type, skills, draft, onDraftChange, onChangeType, onClose, onSaved }: FromSkill & {
  personId: string; suggestTo?: string; type: StudyType; skills: { id: string; name: string }[]; draft: StudyDraft | null; onDraftChange: (d: StudyDraft | null) => void; onChangeType: () => void; onClose: () => void; onSaved: (title: string, /** só na sugestão */ id?: string) => void;
}) {
  const m = STUDY_META[type], last = suggestTo ? 3 : 2;
  const d = useDeckDraft<StudyForm>({ scope: !suggestTo ? 'study' : skill ? `study-suggestion:${skill.id}` : 'study-suggestion', entityId: personId, empty: { title: '', total: 10, url: '', skillId: '', reason: '' }, draft, last, onDraftChange });
  const { form, set } = d;
  const reason = form.reason ?? '';
  const [err, setErr] = useState<'title' | 'url' | null>(null);
  const sending = useRef(false); // trava na hora: o segundo toque chega antes de `busy` aparecer na tela
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const sheet = useRef<HTMLElement>(null);
  // com o resumo longo, a mensagem e o botão de tentar de novo ficariam abaixo da dobra
  useEffect(() => { if (serverError) sheet.current?.querySelector('.wz-nav')?.scrollIntoView({ block: 'nearest' }); }, [serverError]);
  const TAG = `BRAIN GYM · ${suggestTo ? 'SUGERIR' : 'NOVO CONTEÚDO'} · ${m.label.toUpperCase()}`;

  const submit = async () => {
    sending.current = true; setBusy(true); setServerError(null);
    await d.hold(); // um rascunho ainda a caminho chegaria depois do envio, que o apaga, e voltaria
    const title = form.title.trim();
    let error: string | null = null, id: string | undefined;
    try {
      const r = await fetch(`/api/people/${personId}/${suggestTo ? 'suggestions' : 'study'}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type, title, total: form.total, url: form.url.trim(), skillId: skill?.id ?? (form.skillId || null), ...(suggestTo ? { reason: reason.trim(), ...(skill ? { fromSkill: true } : {}) } : {}) }) });
      if (!r.ok) {
        const said = r.status < 500 ? ((await r.json().catch(() => null)) as { error?: string } | null)?.error : null;
        error = said ?? (suggestTo ? 'Não deu para enviar. O que você escreveu continua aqui. Tente de novo.' : 'Não deu para salvar. Tente de novo.');
      } else if (suggestTo) id = ((await r.json().catch(() => null)) as { suggestion?: { id: string } } | null)?.suggestion?.id;
    } catch { error = 'Sem conexão. Tente de novo.'; }
    // no sucesso a trava fica: a folha fecha em seguida
    if (error) { sending.current = false; setBusy(false); d.release(); setServerError(error); return; }
    d.done(); onSaved(title, id);
  };
  const go = (k: number) => {
    if (sending.current) return;
    const to = Math.max(0, k), bad = to > 0 && !form.title.trim() ? 'title' : suggestTo && to > 1 && !linkOk(form.url) ? 'url' : null;
    setErr(bad); setServerError(null);
    if (bad) { d.goTo(bad === 'title' ? 0 : 1); return; }
    if (to > last) { void submit(); return; }
    d.goTo(to);
  };
  // durante o envio a folha fica: a resposta, boa ou ruim, aparece nela
  const unlessSending = (act: () => void) => () => { if (!sending.current) act(); };
  const cards: DeckCard[] = [
    { id: 'titulo', bg: 'var(--deck-brain)', node: (<>
      <Title>{m.q}</Title><Help>{suggestTo ? 'Vira o título da sugestão.' : 'Vira o título da carta no deck.'}</Help>
      <Input type="text" aria-label="Título do conteúdo" aria-invalid={err === 'title'} maxLength={200} value={form.title} onChange={(e) => { set({ title: e.target.value }); setErr(null); }} />
      <Err show={err === 'title'}>{ERR.title}</Err>
      <span style={label()}>TAMANHO · OPCIONAL</span>
      <div role="radiogroup" aria-label="Tamanho" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>{SIZES.map((n) => <button key={n} type="button" role="radio" aria-checked={form.total === n} className="tw-chip" onClick={() => set({ total: n })} style={chipStyle(form.total === n)}>{n} blocos</button>)}</div>
    </>) },
    { id: 'extra', bg: 'var(--deck-skills)', optional: true, node: (<>
      <Title>{skill ? 'Tem um link?' : suggestTo ? 'Quer completar a sugestão?' : 'Quer completar a carta?'}</Title><Help>{skill ? 'É opcional. Dá para pular.' : suggestTo ? 'Tudo aqui é opcional. Dá para pular.' : 'Tudo aqui é opcional. Dá para pular e adicionar depois.'}</Help>
      {!skill && <label htmlFor="sw-link" style={label()}>LINK</label>}
      <Input id="sw-link" type="text" aria-label={skill ? 'Link' : undefined} placeholder="https://" aria-invalid={err === 'url'} aria-describedby={err === 'url' ? 'sw-link-erro' : undefined} value={form.url} onChange={(e) => { set({ url: e.target.value }); setErr(null); }} />
      {err === 'url' && <span id="sw-link-erro"><Err show>{ERR.url}</Err></span>}
      {!skill && <><span style={label()}>{suggestTo ? 'LIGADA' : 'LIGADO'} A UMA SKILL</span>
      <div role="radiogroup" aria-label="Skill" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-6)' }}>
        <button type="button" role="radio" aria-checked={!form.skillId} className="tw-chip" onClick={() => set({ skillId: '' })} style={chipStyle(!form.skillId)}>Nenhuma</button>
        {skills.map((s) => <button key={s.id} type="button" role="radio" aria-checked={form.skillId === s.id} className="tw-chip" onClick={() => set({ skillId: s.id })} style={chipStyle(form.skillId === s.id)}>{s.name}</button>)}
      </div></>}
    </>) },
    ...(suggestTo ? [{ id: 'motivo', bg: 'var(--deck-agente)', optional: true, node: (<>
      <Title>Por que esta sugestão?</Title><Help>{suggestTo} lê junto com a sugestão. Conte o que chamou a sua atenção ou por onde começar.</Help>
      <TextArea aria-label="Motivo da sugestão" aria-describedby="sw-motivo-conta" rows={5} maxLength={REASON_MAX} value={reason} onChange={(e) => set({ reason: e.target.value })} />
      <span id="sw-motivo-conta" style={{ ...label(), alignSelf: 'flex-end' }}>{reason.length} de {REASON_MAX}</span>
    </>) }] satisfies DeckCard[] : []),
    { id: 'resumo', bg: 'var(--lilac-300)', summary: true, node: (<>
      <Title>{suggestTo ? 'Confere a sugestão?' : 'Confere a carta?'}</Title><Help>{suggestTo ? `${suggestTo} vê no Brain gym e escolhe se põe na fila.` : `Ela entra no seu Brain gym na fila, com 0 de ${form.total} blocos.`}</Help>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', overflowWrap: 'anywhere' }}><SummaryRow k={m.label.toUpperCase()} v={form.title || '—'} /><SummaryRow k="SKILL" v={skill?.name ?? skills.find((s) => s.id === form.skillId)?.name ?? 'Nenhuma'} /><SummaryRow k="LINK" v={form.url || 'Sem link'} />{suggestTo && <SummaryRow k="MOTIVO" v={reason || 'Sem motivo'} />}</div>
    </>) },
  ];
  return (
    <BottomSheet tag={TAG} title={`${suggestTo ? 'Sugerir' : 'Novo'} ${m.label.toLowerCase()}`} onClose={unlessSending(onClose)} sheetRef={sheet} {...(skill ? { sub: <ForSkill name={skill.name}> Uma pergunta por carta.</ForSkill> } : {})} returnFocus={returnFocus}>
      <button type="button" onClick={unlessSending(onChangeType)} style={{ alignSelf: 'flex-start', fontFamily: 'inherit', fontSize: 'var(--fs-14)', color: 'var(--lilac-300)', background: 'none', border: 0, minHeight: 44, cursor: 'pointer', padding: 0 }}>Trocar o tipo</button>
      <QuestionDeck tag={TAG} cards={cards} step={d.step} onGo={go} busy={busy} busyLabel={suggestTo ? 'Enviando…' : 'Criando carta…'} error={serverError} nextLabel={d.step < last ? 'Próxima' : suggestTo ? 'Enviar' : 'Criar carta'} />
    </BottomSheet>
  );
}
