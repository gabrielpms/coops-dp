'use client';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { WISH_CHANNELS, WISH_ROLES, WISH_TEAM_SIZES, EMAIL_RE, type WishRole } from '@/lib/validation';
import { trapTab } from '../ds/trapTab';
import { useCena } from '../avatar/AvatarVivo';
import { NINA, PESSOA_DO_PAPEL, ROLE_OPTIONS } from './data';
import { Cara } from './pecas';
import { request } from '@/components/net/request';

const LS = 'coops.wishlist';
type Form = { name: string; email: string; role: WishRole | null; teamSize: string; focus: number; pains: number[]; channels: number[]; beta: boolean; consent: boolean };
/** Pedido para abrir a lista. `papel` já vem marcado; null = a pessoa escolhe. */
export type Pedido = { papel: WishRole | null };
/** o que falta preencher, na ordem da tela */
const FALTA = { email: 'Precisamos de um e-mail válido.', papel: 'Escolha o seu papel para entrar na lista.', aceite: 'Marque o aceite de comunicações para entrar na lista.' };
type Campo = keyof typeof FALTA;
const ALVO: Record<Campo, string> = { email: '#wl-email', papel: '#wl-papeis button', aceite: '#wl-aceite' };
const ETAPAS = [['Beta fechado', 'Primeiras mesas, com times escolhidos a dedo.'], ['Beta aberto', 'Novas ondas a cada mês, por ordem da lista.'], ['Lançamento', 'Quem está na lista entra antes e com power up.']];

const VAZIO: Form = { name: '', email: '', role: null, teamSize: WISH_TEAM_SIZES[0], focus: 0, pains: [], channels: [0], beta: true, consent: false };
const toggle = (arr: number[], i: number) => (arr.includes(i) ? arr.filter((x) => x !== i) : [...arr, i]);
const guardado = (): { email?: string; token?: string } => { try { return JSON.parse(localStorage.getItem(LS) ?? '{}') ?? {}; } catch { return {}; } };
const useAntesDePintar = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Uma pergunta respondida com botões. */
function Escolhas({ id, titulo, itens, on, escolhe, erro }: { id: string; titulo: string; itens: readonly string[]; on: (i: number) => boolean; escolhe: (i: number) => void; /** id da mensagem que fala desta pergunta */ erro?: string }) {
  return (
    <div className="campo"><span className="rot" id={id}>{titulo}</span>
      <div className="chips" role="group" aria-labelledby={id}>{itens.map((x, i) => <button key={x} className="chip" type="button" aria-pressed={on(i)} aria-describedby={i ? undefined : erro} onClick={() => escolhe(i)}><span>{x}</span></button>)}</div>
    </div>
  );
}
const Aceite = ({ on, muda, obrigatorio, erro, children }: { on: boolean; muda: () => void; obrigatorio?: boolean; erro?: string; children: ReactNode }) => (
  <label className="marca-ok"><input type="checkbox" id={obrigatorio ? 'wl-aceite' : 'wl-beta'} checked={on} aria-required={obrigatorio} aria-invalid={erro ? true : undefined} aria-describedby={erro} onChange={muda} />{children}</label>
);

/** Lista de espera. Fica montada com a página, para o que a pessoa digitou continuar ali se ela fechar e abrir de novo. */
export function WishlistSheet({ pedido, onClose }: { pedido: Pedido | null; onClose: () => void }) {
  const [f, setF] = useState<Form>(VAZIO);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  /** campos com a mensagem à vista; `foco` é o que recebeu o foco, o único anunciado */ const [falta, setFalta] = useState<{ campos: Campo[]; foco?: Campo }>({ campos: [] });
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  /** saída da lista: a pergunta na tela, ou já fora */ const [saida, setSaida] = useState<'pergunta' | 'fora' | null>(null);
  const ref = useRef<HTMLDialogElement>(null), buscou = useRef(false);
  /** depois de desenhar: para onde vai o foco */ const foco = useRef<string | null>(null);
  const cena = useCena(ref);
  const set = (p: Partial<Form>) => setF((x) => ({ ...x, ...p }));
  const aberta = pedido !== null;

  useAntesDePintar(() => {
    const el = ref.current!;
    if (!pedido) return;
    if (!sent && pedido.papel && pedido.papel !== f.role) { set({ role: pedido.papel, focus: 0, pains: [] }); }
    setErr(''); setFalta({ campos: [] }); setSaida(null);
    const ov = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    if (!el.open) el.showModal();
    el.scrollTop = 0;
    return () => { document.documentElement.style.overflow = ov; };
    // só quando a lista abre: depois disso, quem manda no papel é a pessoa
  }, [pedido]);
  useAntesDePintar(() => {
    if (!foco.current) return;
    const el = ref.current?.querySelector<HTMLElement>(foco.current); foco.current = null;
    el?.focus();
    el?.closest('[data-campo]')?.scrollIntoView({ block: 'center', behavior: 'instant' }); // só o foco pode deixar a mensagem abaixo da borda
  }, [sent, saida, falta]);
  useEffect(() => {
    if (!aberta) return;
    const tab = (e: KeyboardEvent) => trapTab(e, ref.current);
    document.addEventListener('keydown', tab);
    return () => document.removeEventListener('keydown', tab);
  }, [aberta]);

  // Reabrir no mesmo navegador traz as respostas de volta (e-mail + token guardados).
  useEffect(() => {
    if (!aberta || buscou.current) return;
    buscou.current = true;
    const saved = guardado();
    if (!saved.email || !saved.token) return;
    fetch(`/api/wishlist?email=${encodeURIComponent(saved.email)}`, { headers: { 'x-wishlist-token': saved.token } }).then((r) => (r.ok ? r.json() : null)).then((d) => {
      const e = d?.entry; if (!e) return;
      const role = WISH_ROLES.find((x) => x === e.role) ?? null; // papel que não existe mais: a pessoa escolhe de novo ao editar
      const o = role ? ROLE_OPTIONS[role] : { focus: [] as string[], pains: [] as string[] };
      setF({ name: e.name, email: e.email, role, teamSize: e.teamSize, focus: Math.max(0, o.focus.indexOf(e.focus)), pains: e.pains.map((p: string) => o.pains.indexOf(p)).filter((i: number) => i >= 0), channels: e.channels.map((c: string) => WISH_CHANNELS.indexOf(c as never)).filter((i: number) => i >= 0), beta: e.beta, consent: true });
      setSent(true);
    }).catch(() => {});
  }, [aberta]);

  const o = f.role && ROLE_OPTIONS[f.role];
  const idErro = (c: Campo) => (falta.campos.includes(c) ? `wl-erro-${c}` : undefined);
  const mensagem = (c: Campo) => idErro(c) && <p className="erro" id={idErro(c)} role={falta.foco === c ? 'alert' : undefined}><span>{FALTA[c]}</span></p>;
  const corrigiu = (c: Campo) => setFalta((x) => (x.campos.includes(c) ? { ...x, campos: x.campos.filter((y) => y !== c) } : x));
  const submit = async () => {
    const campos: Campo[] = [];
    if (!EMAIL_RE.test(f.email.trim())) campos.push('email');
    if (!f.role || !o) campos.push('papel');
    if (!f.consent) campos.push('aceite');
    setErr(''); setFalta({ campos, foco: campos[0] });
    if (campos.length || !f.role || !o) { foco.current = ALVO[campos[0]]; return; }
    setBusy(true);
    const saved = guardado();
    try {
      const r = await request('/api/wishlist', {
        method: 'POST', headers: { 'content-type': 'application/json', ...(saved.email === f.email.trim().toLowerCase() && saved.token ? { 'x-wishlist-token': saved.token } : {}) },
        body: JSON.stringify({ name: f.name.trim(), email: f.email.trim(), role: f.role, teamSize: f.teamSize, focus: o.focus[f.focus] ?? '', pains: f.pains.map((i) => o.pains[i]), channels: f.channels.map((i) => WISH_CHANNELS[i]), beta: f.beta, consent: true }),
      });
      const d = await r.json();
      if (!r.ok) { setErr(d.error ?? 'Não deu para salvar. Tente de novo.'); return; }
      try { localStorage.setItem(LS, JSON.stringify({ email: f.email.trim().toLowerCase(), token: d.token })); } catch {}
      foco.current = '#wl-copia'; setSent(true);
      if (ref.current) ref.current.scrollTop = 0;
    } catch { setErr('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const copy = () => { try { navigator.clipboard?.writeText(`${location.origin}/?convite=time`); } catch {} setCopied(true); };
  const trocaSaida = (para: typeof saida, alvo: string) => { setErr(''); foco.current = alvo; setSaida(para); };
  const sair = async () => {
    const saved = guardado();
    setBusy(true); setErr('');
    try {
      const r = await request('/api/wishlist', { method: 'DELETE', headers: { 'x-wishlist-token': saved.token ?? '' } });
      if (!r.ok) { setErr((await r.json().catch(() => ({}))).error ?? 'Não deu para sair da lista. Tente de novo.'); return; }
      try { localStorage.removeItem(LS); } catch {}
      setF(VAZIO); setSent(false); setCopied(false); trocaSaida('fora', '#wl-fora');
      if (ref.current) ref.current.scrollTop = 0;
    } catch { setErr('Sem conexão. Tente de novo.'); } finally { setBusy(false); }
  };
  const fecha = () => ref.current?.close();
  const canais = f.channels.length ? f.channels.map((i) => (i ? WISH_CHANNELS[i] : 'e-mail')).join(' e ') : 'e-mail';

  return (
    <dialog ref={ref} className="lista" id="lista" aria-label="Lista de espera" onClose={() => { if (!ref.current?.open) onClose(); /* o aviso de fechar pode chegar depois de a pessoa já ter reaberto */ }} onClick={(e) => { if (e.target === e.currentTarget) fecha(); }}>
      {aberta && <>
        <div className="fecha"><button type="button" aria-label="Fechar" onClick={fecha}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
        {saida === 'fora' ? (
          <div className="dentro">
            <div className="pronto"><h2 id="wl-fora" tabIndex={-1}>Você saiu da lista.</h2><p>Apagamos a sua inscrição e as suas respostas.</p></div>
            <div className="pronto"><button className="btn" type="button" onClick={fecha}><span>Fechar</span></button><div><button className="volta" type="button" onClick={() => trocaSaida(null, '#wl-nome')}>Entrar de novo</button></div></div>
          </div>
        ) : sent ? (
          <div className="dentro">
            <div className="pronto" role="status"><Cara p={f.role ? PESSOA_DO_PAPEL[f.role] : NINA} cena={cena} reacao="Oi" /><h2>Cadeira reservada{f.name.trim() ? `, ${f.name.trim().split(' ')[0]}` : ''}.</h2></div>
            <div className="pronto">
              <p>Vamos mandar o andamento por {canais}. Quando a sua onda abrir, você recebe o convite primeiro.</p>
              <div className="reg"><span><b>Suba na fila</b>Cada pessoa do seu time que entrar adianta sua onda.</span><button className="btn" type="button" id="wl-copia" onClick={copy}><span>{copied ? 'Link copiado' : 'Copiar convite'}</span></button></div>
              <button className="volta" type="button" onClick={() => { foco.current = '#wl-nome'; setSent(false); setCopied(false); setSaida(null); setErr(''); }}>Editar minhas respostas</button>
              {saida !== 'pergunta' ? <div><button className="volta" type="button" id="wl-sair" onClick={() => trocaSaida('pergunta', '#wl-fico')}>Sair da lista</button></div> : (
                <div role="group" aria-labelledby="wl-saida">
                  <p id="wl-saida">Sair da lista? A sua inscrição e as suas respostas são apagadas. Para voltar, é preciso se inscrever de novo.</p>
                  {err && <p className="erro" role="alert"><span>{err}</span></p>}
                  <div className="envia"><button className="btn sec" type="button" id="wl-fico" onClick={() => trocaSaida(null, '#wl-sair')}>Continuar na lista</button><button className="btn" type="button" disabled={busy} onClick={sair}><span>{busy ? 'Saindo…' : 'Sair da lista'}</span></button></div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="dentro">
            <div>
              <h2>Entre na lista.</h2>
              <p className="apoio">Ganhe acesso antecipado e acompanhe cada etapa do lançamento.</p>
              <ol className="etapas" aria-label="Etapas de abertura">{ETAPAS.map(([t, s]) => <li key={t}><b>{t}</b><span>{s}</span></li>)}</ol>
            </div>
            <form noValidate aria-label="Lista de espera" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
              <section><h3>Sobre você</h3>
                <div className="par">
                  <div className="campo"><label htmlFor="wl-nome">Nome</label><input id="wl-nome" type="text" autoComplete="name" placeholder="Como te chamamos?" maxLength={120} value={f.name} onChange={(e) => set({ name: e.target.value })} /></div>
                  <div data-campo><div className="campo"><label htmlFor="wl-email">E-mail de trabalho</label><input id="wl-email" type="email" autoComplete="email" placeholder="voce@empresa.com" maxLength={200} required aria-invalid={!!idErro('email')} aria-describedby={idErro('email')} value={f.email} onChange={(e) => { set({ email: e.target.value }); setErr(''); corrigiu('email'); }} /></div>{mensagem('email')}</div>
                </div>
                <div id="wl-papeis" data-campo><Escolhas id="wl-papel" erro={idErro('papel')} titulo="Seu papel" itens={WISH_ROLES.map((r) => ROLE_OPTIONS[r].nome)} on={(i) => f.role === WISH_ROLES[i]} escolhe={(i) => { if (f.role === WISH_ROLES[i]) return; set({ role: WISH_ROLES[i], focus: 0, pains: [] }); corrigiu('papel'); }} />{mensagem('papel')}</div>
                <div className="campo curto"><label htmlFor="wl-time">Tamanho do time de design</label><select id="wl-time" value={f.teamSize} onChange={(e) => set({ teamSize: e.target.value })}>{WISH_TEAM_SIZES.map((t) => <option key={t}>{t}</option>)}</select></div>
              </section>
              <section><h3>Seu interesse</h3>
                {!o ? <p className="miudo">Escolha o seu papel para ver as opções.</p> : <>
                  <Escolhas id="wl-foco" titulo="O que mais te interessou?" itens={o.focus} on={(i) => f.focus === i} escolhe={(i) => set({ focus: i })} />
                  <Escolhas id="wl-dores" titulo="O que mais pesa hoje? Escolha quantos quiser" itens={o.pains} on={(i) => f.pains.includes(i)} escolhe={(i) => set({ pains: toggle(f.pains, i) })} />
                </>}
              </section>
              <section><h3>Novidades</h3>
                <Escolhas id="wl-canais" titulo="Onde prefere receber o andamento?" itens={WISH_CHANNELS} on={(i) => f.channels.includes(i)} escolhe={(i) => set({ channels: toggle(f.channels, i) })} />
                <Aceite on={f.beta} muda={() => set({ beta: !f.beta })}>Topo testar o beta e conversar 30 min com o time.</Aceite>
                <div data-campo><Aceite obrigatorio erro={idErro('aceite')} on={f.consent} muda={() => { set({ consent: !f.consent }); corrigiu('aceite'); }}>Aceito receber comunicações sobre o lançamento. Dá para sair quando quiser.</Aceite>{mensagem('aceite')}</div>
              </section>
              {err && <p className="erro" id="wl-erro" role="alert"><span>{err}</span></p>}
              <div className="envia"><span>Leva menos de 1 minuto.</span><button className="btn sec" type="button" onClick={fecha}>Agora não</button><button className="btn" type="submit" disabled={busy}><span>{busy ? 'Enviando…' : 'Entrar na lista'}</span></button></div>
            </form>
          </div>
        )}
      </>}
    </dialog>
  );
}
