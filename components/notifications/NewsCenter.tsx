'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { usePathname } from 'next/navigation';
import { SHEET_EVENT } from '@/lib/alerts/client';
import type { NotificationItem } from '@/lib/notifications/types';
import { BottomSheet } from '../ds/BottomSheet';
import { Button } from '../ds/Button';
import { InlineNotice } from '../ds/InlineNotice';
import { NewsButton } from '../ds/NewsButton';
import { NewsCard } from '../ds/NewsCard';
import { ScreenLoader } from '../ds/ScreenLoader';
import { NewsBell } from '../ds/icons/NewsIcons';
import { useCoopsRouter } from '../nav/useCoopsRouter';
import { NEWS_LOOK } from './newsLook';
import { loadNews, markAll, markOne, serverSnapshot, snapshot, subscribe } from './newsStore';

const EMPTY = {
  MANAGER: 'Quando alguém do seu time registrar uma entrega, abrir uma iniciativa, comentar em um evento ou pedir a sua ajuda, a carta aparece aqui.',
  IC: 'Quando alguém registrar algo em Eventos, der nota em uma skill sua, criar uma carta na sua jornada ou comentar, a carta aparece aqui.',
};
const LIMIT = 50;

/** Caixa de Novidades: botão com contador no cabeçalho e folha com as cartas. `who` é o e-mail de quem está na sessão. */
export function NewsCenter({ who, role }: { who: string; role: 'IC' | 'MANAGER' }) {
  const saved = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const inbox = saved?.who === who ? saved : null;
  const items = inbox?.items ?? null, unread = inbox?.unread ?? 0;
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<'load' | 'mark' | null>(null);
  const [live, setLive] = useState('');
  const button = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const path = usePathname();
  const { refresh } = useCoopsRouter();

  const loadList = useCallback(async () => {
    const ok = await loadNews(who, 'list');
    setError((e) => (ok ? (e === 'load' ? null : e) : 'load'));
  }, [who]);

  // ao carregar e quando a pessoa volta à aba: só o contador; com a folha aberta, a lista também muda
  useEffect(() => { void loadNews(who, 'count'); }, [who]);
  useEffect(() => {
    const vis = () => { if (document.visibilityState !== 'visible') return; if (open) void loadList(); else void loadNews(who, 'count'); };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, [who, open, loadList]);

  const openSheet = () => {
    document.dispatchEvent(new CustomEvent(SHEET_EVENT, { detail: 'news' })); // fecha os Avisos antes de abrir, para eles devolverem foco e rolagem primeiro
    setError(null); setLive(''); setOpen(true); void loadList();
  };
  const retry = () => { sheet.current?.focus(); setError(null); void loadList(); };
  const readAll = async () => {
    sheet.current?.focus({ preventScroll: true }); // o botão some; o foco não pode sumir junto
    setError(null); setLive('Todas as novidades foram marcadas como lidas');
    if (!(await markAll(who))) { setLive(''); setError('mark'); }
  };
  const pick = (e: MouseEvent<HTMLAnchorElement>, n: NotificationItem) => {
    markOne(who, n.id);
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // outra aba: a folha continua aberta
    setOpen(false);
    if (n.href === path) { e.preventDefault(); refresh(); } // já está na tela: só atualiza os dados
  };

  return (
    <>
      <NewsButton buttonRef={button} unread={inbox ? unread : null} open={open} onClick={openSheet} />
      {open && (
        <BottomSheet tag="TODOS OS SEUS PROJETOS" title="Novidades" sub="O que outras pessoas fizeram e pede a sua atenção." onClose={() => setOpen(false)} width={980} trapFocus portal sheetRef={sheet} returnFocus={button}>
          <span className="coops-asr" aria-live="polite">{live}</span>
          {error === 'load' && <div className="coops-nvmsg"><InlineNotice action={{ label: 'Tentar de novo', onClick: retry }}>Não deu para carregar as novidades.</InlineNotice></div>}
          {!items && !error && <ScreenLoader fill={false} />}
          {items?.length === 0 && !error && (
            <div className="coops-nvempty">
              <span className="coops-nvempty__c" aria-hidden="true"><NewsBell size={56} dashed /></span>
              <span className="coops-nvempty__x"><b>Nenhuma novidade por enquanto</b><span>{EMPTY[role]}</span></span>
            </div>
          )}
          {!!items?.length && (
            <>
              <div className="coops-nvtop">
                <p>{unread ? <b>{unread} {unread === 1 ? 'não lida' : 'não lidas'}</b> : 'Tudo lido'}</p>
                {unread > 0 && <Button variant="ghost" size="compact" onClick={readAll}>Marcar todas como lidas</Button>}
              </div>
              {error === 'mark' && <InlineNotice>Não deu para marcar como lidas. Tente de novo.</InlineNotice>}
              <ul className="coops-nvlist" role="list" aria-label="Novidades">
                {items.map((n, i) => (
                  <li key={n.id}><NewsCard {...NEWS_LOOK[n.type]} href={n.href} at={n.at} title={n.title} detail={n.detail} footer={n.project.name} read={n.read} index={i} onClick={(e) => pick(e, n)} /></li>
                ))}
              </ul>
              {items.length >= LIMIT && <p className="coops-nvend">Aqui ficam as 50 novidades mais recentes dos últimos 90 dias.</p>}
            </>
          )}
        </BottomSheet>
      )}
    </>
  );
}
