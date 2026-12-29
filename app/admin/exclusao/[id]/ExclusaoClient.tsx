'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppHeader, DEFAULT_AVATAR } from '@/components/ds/AppHeader';
import { AdminBanner, AdminCard } from '@/components/admin/AdminBanner';
import { DeletionAnswerDeck, EMPTY_ANSWER, type AnswerForm, type Answered } from '@/components/admin/DeletionAnswerDeck';
import { DEFAULT_AVATAR_CFG } from '@/components/avatar/AvatarEditor';
import type { AvatarConfig } from '@/components/avatar/Avatar';
import { Button } from '@/components/ds/Button';
import { EmptyBox } from '@/components/ds/EmptyState';
import { ScreenLoader } from '@/components/ds/ScreenLoader';
import { IconIdCard } from '@/components/ds/icons/AdminIcons';
import { dayLong, firstName, plural } from '@/lib/format';
import type { DeletionReview } from '@/lib/privacy/types';

const DONE: Record<Answered, (fn: string) => [string, string]> = {
  deleted: (fn) => ['A conta foi excluída', `Era a última aprovação que faltava. A conta de ${fn} já não existe.`],
  approved: (fn) => ['Aprovação registrada', `A conta é excluída quando todos os projetos aprovarem. Até lá, ${fn} ainda pode desistir.`],
  refused: (fn) => ['Pedido recusado', `O pedido terminou, e ${fn} lê o motivo que você escreveu.`],
};

export function ExclusaoClient({ id, user }: { id: string; user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: AvatarConfig | null } }) {
  const [review, setReview] = useState<DeletionReview | null>(null);
  const [state, setState] = useState<'carregando' | 'pronto' | 'fechado' | 'erro'>('carregando');
  const [openId, setOpenId] = useState<string | null>(null);
  const [forms, setForms] = useState<Record<string, AnswerForm>>({}); // fechar a folha não perde o que foi escrito
  const [done, setDone] = useState<Answered | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/deletions/${id}`, { cache: 'no-store' });
      if (r.ok) { setReview(await r.json()); setState('pronto'); } else setState(r.status === 403 || r.status === 404 ? 'fechado' : 'erro');
    } catch { setState('erro'); }
  }, [id]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (done) result.current?.focus(); }, [done]);

  const answered = (projectId: string, how: Answered) => {
    setOpenId(null); setDone(how);
    setReview((v) => v && { ...v, projects: v.projects.map((p) => (p.projectId === projectId ? { ...p, answered: true } : p)) });
  };
  const fn = review ? firstName(review.person.name) : '';
  const over = done === 'deleted' || done === 'refused'; // o pedido terminou: não há mais o que responder
  const left = review && !over ? review.projects.filter((p) => !p.answered) : [];
  const project = review?.projects.find((p) => p.projectId === openId);
  const waiting = review ? (review.days < 1 ? 'hoje' : `há ${review.days} ${plural(review.days, 'dia', 'dias')}, em ${dayLong(review.createdAt)}`) : '';

  return (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 64px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
        <AppHeader name={user.name} email={user.email} role={user.role} avatar={user.avatar} />
        <AdminBanner view="me" meAvatar={{ ...DEFAULT_AVATAR_CFG, ...(user.avatar ?? DEFAULT_AVATAR) }} back={{ href: '/hub', label: 'Hub de projetos' }} title="Pedido de exclusão"
          desc={review ? `${review.person.name} pediu para excluir a conta ${waiting}.` : 'Alguém pediu para excluir a conta, e a resposta é sua.'} />
        {state === 'carregando' && <ScreenLoader fill={false} text="Buscando o pedido…" />}
        {state === 'erro' && <div role="alert"><EmptyBox title="Não deu para abrir o pedido"><span>Confira a conexão e tente de novo.</span><Button variant="accent" size="md" onClick={() => { setState('carregando'); void load(); }}>Tentar de novo</Button></EmptyBox></div>}
        {state === 'fechado' && <EmptyBox title="Este pedido não está aberto para você"><span>Ele pode ter terminado, a pessoa pode ter desistido, ou a resposta agora é de outra liderança.</span></EmptyBox>}
        {done && <div ref={result} role="status" tabIndex={-1} style={{ outline: 'none' }}><EmptyBox title={DONE[done](fn)[0]}><span>{DONE[done](fn)[1]}</span></EmptyBox></div>}
        {state === 'pronto' && review && !over && <>
          {left.length > 0 && <p style={{ margin: 0, maxWidth: 680, fontSize: 'var(--fs-16)', lineHeight: 1.5 }}>Você responde por {left.length === 1 ? 'um projeto' : `${left.length} projetos`}. Aprovar não tem volta: com a última aprovação, a conta de {fn} é excluída na hora.</p>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--sp-20)' }}>
            {review.projects.map((p) => (
              <AdminCard key={p.projectId} bg={p.answered ? 'var(--deck-agente)' : 'var(--deck-skills)'} icon={<IconIdCard bg={p.answered ? 'var(--deck-agente)' : 'var(--deck-skills)'} />} big={p.answered ? 'OK' : String(review.days)} bigLabel={p.answered ? 'RESPONDIDO' : plural(review.days, 'DIA DE ESPERA', 'DIAS DE ESPERA')}
                kicker={p.projectName.toUpperCase()} title={review.person.name} foot={p.answered ? 'Aprovado neste projeto' : 'Aprovar ou recusar →'} aria={p.answered ? `Pedido de ${review.person.name} aprovado em ${p.projectName}` : `Responder ao pedido de ${review.person.name} em ${p.projectName}`} onClick={p.answered ? undefined : () => { setDone(null); setOpenId(p.projectId); }} />
            ))}
          </div>
        </>}
      </div>
      {review && project && <DeletionAnswerDeck id={id} person={review.person.name} project={project} form={forms[project.projectId] ?? EMPTY_ANSWER} onForm={(f) => setForms((x) => ({ ...x, [project.projectId]: f }))} onClose={() => setOpenId(null)} onAnswered={(how) => answered(project.projectId, how)} />}
    </div>
  );
}
