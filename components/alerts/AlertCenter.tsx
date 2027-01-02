'use client';
import { FilterPill } from '@/components/ds/FilterPill';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useProject } from '../ds/ProjectContext';
import { useCoopsRouter } from '../nav/useCoopsRouter';
import { RETRIGGER_EVENT, SHEET_EVENT } from '@/lib/alerts/client';
import { RESOLVER_LABEL, SEVERITY, actionFor, pillSummary, retriggerIds, visibleAlerts, type Alert, type AlertPage, type Dismissed } from '@/lib/alerts/rules';
import { ALERT_ICONS } from '@/components/ds/icons/AlertIcons';
import { request } from '@/components/net/request';

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const groupTitle = (items: Alert[]) => items[0].groupKey === 'invite-pending' ? `${items.length} convites pendentes há mais de 3 dias` : `${items.length} ${items[0].category.toLowerCase()} pedem a mesma ação`;
const plural = (n: number, one: string, many: string) => (n > 1 ? many : one);

/**
 * Pill agrupado + bottom sheet de avisos (DS · Avisos, opção C).
 * Fica na linha do "Voltar" (`<BackLink alerts="página" />`), só na página onde o aviso acontece. Sem avisos, não renderiza nada.
 */
export function AlertCenter({ page }: { page: AlertPage }) {
  const project = useProject();
  const { go } = useCoopsRouter();
  const uid = useId();
  const [raw, setRaw] = useState<Alert[]>([]);
  const [dismissed, setDismissed] = useState<Dismissed>({});
  const [openSheet, setOpenSheet] = useState(false);
  const [filter, setFilter] = useState('Todos');
  const [toast, setToast] = useState<string | null>(null);
  const [live, setLive] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [portal, setPortal] = useState(false); // o portal só entra depois da hidratação: no servidor não há document
  useEffect(() => setPortal(true), []);
  const pillRef = useRef<HTMLButtonElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef(new Map<string, HTMLElement>());
  const lastCount = useRef<number | null>(null);
  const dismissing = useRef(false);
  const settled = useRef(false); // a primeira carga não conta como "aviso novo"
  const lastFocus = useRef<HTMLElement | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const projectId = project?.id;
  const viewerRole = project?.viewerRole ?? 'member';
  const base = `/api/projects/${projectId}/alerts`;
  const api = `${base}?page=${page}`; // só o GET leva a página

  const list = useMemo(() => visibleAlerts(raw, { dismissed, groupTitle }), [raw, dismissed]);
  const summary = pillSummary(list);

  const load = useCallback(async () => {
    if (!projectId) return;
    try {
      const res = await fetch(api, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setRaw(data.alerts ?? []); setDismissed(data.dismissed ?? {});
    } catch { /* sem conexão: mantém o que já tem */ }
  }, [api, projectId]);

  // carga inicial e atualização quando a pessoa volta para a aba
  useEffect(() => {
    load();
    const vis = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, [load]);

  const say = (msg: string, ms = 2000) => {
    setToast(msg); setLive(msg);
    clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(null), ms);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const close = useCallback(() => { setOpenSheet(false); }, []);
  const open = (f = 'Todos') => {
    if (!list.length) return;
    lastFocus.current = document.activeElement as HTMLElement | null;
    document.dispatchEvent(new CustomEvent(SHEET_EVENT, { detail: uid }));
    setFilter(f); setOpenSheet(true);
  };

  // uma sheet por vez: outra abriu, esta fecha
  useEffect(() => {
    const other = (e: Event) => { if ((e as CustomEvent).detail !== uid) setOpenSheet(false); };
    document.addEventListener(SHEET_EVENT, other);
    return () => document.removeEventListener(SHEET_EVENT, other);
  }, [uid]);

  // foco, Esc, foco preso, scroll travado, foco volta para o pill
  useEffect(() => {
    if (!openSheet) return;
    const body = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => sheetRef.current?.querySelector<HTMLElement>('.coops-filter, button')?.focus(), 50);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpenSheet(false); return; }
      if (e.key !== 'Tab') return;
      const f = [...(sheetRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [])];
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { clearTimeout(t); document.removeEventListener('keydown', key); document.body.style.overflow = body; (lastFocus.current ?? pillRef.current)?.focus?.(); };
  }, [openSheet]);

  // regra 06 · contar, não piscar: número rola, pill pula quando chega aviso novo; zerou: "Tudo certo" e o pill some
  useEffect(() => {
    const n = summary.count, prev = lastCount.current;
    lastCount.current = n;
    if (prev === null || prev === n) return;
    if (!settled.current) { settled.current = true; return; }
    if (n === 0 && prev > 0) { say('Tudo certo: nenhum aviso no projeto'); setOpenSheet(false); return; }
    if (reduced() || !numRef.current) return;
    const up = n > prev;
    numRef.current.animate([{ transform: `translateY(${up ? '' : '-'}100%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, easing: 'cubic-bezier(.65,0,.25,1)' });
    if (up) pillRef.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  }, [summary.count]);
  // se o pill some com a sheet aberta, a sheet fecha
  useEffect(() => { if (!list.length && openSheet) setOpenSheet(false); }, [list.length, openSheet]);

  const flyOut = (id: string, done: () => void) => {
    const el = cardRefs.current.get(id);
    if (!el || reduced()) { done(); return; }
    setLeaving(true);
    el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(60px,-40px) rotate(10deg) scale(.92)', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' })
      .onfinish = () => { setLeaving(false); done(); };
  };

  const onAction = async (a: Alert) => {
    const act = actionFor(a, viewerRole);
    if (act.key.startsWith('notify-manager:')) {
      const ids = a.children ?? [a.id];
      const res = await request(`${base}/notify`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ alertId: ids[0] }) }).catch(() => null);
      if (!res?.ok) { say('Não deu para avisar agora. Tente de novo.'); return; }
      const { to } = await res.json().catch(() => ({})); // o dono do projeto, que pode não ser a liderança do cabeçalho
      say(to ? `Aviso enviado para ${to}.` : 'Aviso enviado.', 4000);
      return;
    }
    // o passo a passo vive em outra tela do app; o aviso some quando o backend deixar de devolvê-lo
    const to: Record<string, string> = { 'open-integrations': '/admin/integracoes', 'open-team': `/p/${projectId}/time`, 'open-admin': `/admin/${projectId}` };
    if (to[act.key]) { setOpenSheet(false); go(to[act.key]); }
  };

  const onDismiss = async (a: Alert) => {
    if (dismissing.current) return;
    dismissing.current = true;
    const ids = a.children ?? [a.id];
    // a carta só sai depois de salvar: a tela não diz que dispensou o que o servidor não gravou
    const res = await request(`${base}/dismiss`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ alertIds: ids }) }).catch(() => null);
    dismissing.current = false;
    if (!res?.ok) { say('Não deu para dispensar agora. Tente de novo.'); return; }
    flyOut(a.id, () => {
      const now = Date.now();
      setDismissed((d) => ({ ...d, ...Object.fromEntries(ids.map((i) => [i, now])) }));
      say('Aviso dispensado. Volta se você tentar essa ação.');
    });
  };

  // regra 04 · a pessoa tentou uma ação afetada: o dispensado volta
  useEffect(() => {
    const h = (e: Event) => {
      const ids = retriggerIds(raw, dismissed, String((e as CustomEvent).detail));
      if (!ids.length) return;
      setDismissed((d) => { const n = { ...d }; ids.forEach((i) => delete n[i]); return n; });
      fetch(`${base}/dismiss`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ alertIds: ids }) }).catch(() => {});
    };
    window.addEventListener(RETRIGGER_EVENT, h);
    return () => window.removeEventListener(RETRIGGER_EVENT, h);
  }, [raw, dismissed, base]);

  if (!projectId) return null;
  const blocks = list.filter((a) => a.severity === 'block').length;
  const cats = ['Todos', ...new Set(list.map((a) => a.category))];
  const active = cats.includes(filter) ? filter : 'Todos';
  const shown = list.filter((a) => active === 'Todos' || a.category === active);

  return (
    <>
      <div className="coops-asr" aria-live="polite">{live}</div>
      {summary.count > 0 && (
        <button ref={pillRef} type="button" className="coops-apill" data-sev={summary.top ?? undefined} aria-haspopup="dialog" aria-controls={`${uid}-sheet`} aria-expanded={openSheet} onClick={() => open()}
          aria-label={`${summary.count} ${plural(summary.count, 'aviso', 'avisos')} no projeto${blocks ? `, ${blocks} ${plural(blocks, 'bloqueio', 'bloqueios')}` : ''}. Abrir avisos`}>
          <span ref={numRef} className="coops-apill__n">{summary.count}</span><span>{plural(summary.count, 'Aviso', 'Avisos')}</span>
          <span className="coops-apill__dots" aria-hidden="true">{summary.dots.map((d, i) => <span key={i} className="coops-adot" data-sev={d} />)}</span>
          {summary.more > 0 && <span className="coops-apill__more" aria-hidden="true">+{summary.more}</span>}
        </button>
      )}
      {portal && createPortal(
        <>
          <div className={`coops-ascrim${openSheet ? ' is-on' : ''}`} onClick={close} />
          <div ref={sheetRef} id={`${uid}-sheet`} className={`coops-asheet${openSheet ? ' is-on' : ''}`} role="dialog" aria-modal="true" aria-labelledby={`${uid}-t`}>
            <div className="coops-asheet__grab" aria-hidden="true" />
            <div className="coops-asheet__in">
              <div className="coops-asheet__head">
                <div><span className="coops-asheet__kicker coops-amono">Projeto {project?.name}</span><h3 className="coops-asheet__title" id={`${uid}-t`}>Avisos · {list.length}</h3></div>
                <button type="button" className="coops-abtn coops-abtn--ghost" style={{ color: 'var(--coops-paper)' }} onClick={close}>Fechar</button>
              </div>
              <div className="coops-afpills" role="group" aria-label="Filtrar avisos">
                {cats.map((c) => (
                  <FilterPill key={c} as="toggle" on={active === c} onClick={() => setFilter(c)}>{c} · {c === 'Todos' ? list.length : list.filter((a) => a.category === c).length}</FilterPill>
                ))}
              </div>
              <div className="coops-alist">
                {!shown.length && <div className="coops-aempty"><b>Tudo certo</b>Nenhum aviso por aqui.</div>}
                {shown.map((a) => {
                  const act = actionFor(a, viewerRole);
                  return (
                    <article key={a.id} ref={(el) => { if (el) cardRefs.current.set(a.id, el); else cardRefs.current.delete(a.id); }} className="coops-acard" data-sev={a.severity} aria-labelledby={`${uid}-${a.id}`}>
                      <div className="coops-acard__hd">
                        <span className="coops-aicbox"><svg className="coops-aic" viewBox="0 0 64 64" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ALERT_ICONS[a.icon] ?? ALERT_ICONS.info }} /></span>
                        <span className="coops-acard__sev">{SEVERITY[a.severity].label} · {a.category}</span>
                      </div>
                      <h4 className="coops-acard__title" id={`${uid}-${a.id}`}>{a.title}</h4>
                      <p className="coops-acard__body">{a.body}</p>
                      <span className="coops-acard__who">{RESOLVER_LABEL[a.resolver]}</span>
                      <div className="coops-acard__acts">
                        <button type="button" className="coops-abtn" disabled={leaving} onClick={() => onAction(a)}>{act.label}</button>
                        {SEVERITY[a.severity].dismissible && <button type="button" className="coops-abtn coops-abtn--ghost" disabled={leaving} onClick={() => onDismiss(a)}>Dispensar</button>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
          <div className={`coops-atoast${toast ? ' is-on' : ''}`} role="status" aria-live="polite">{toast}</div>
        </>,
        document.body,
      )}
    </>
  );
}
