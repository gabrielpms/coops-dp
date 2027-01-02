'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button, ButtonLink } from '@/components/ds/Button';
import { PasswordField } from '@/components/ds/PasswordField';
import { ScreenLoader } from '@/components/ds/ScreenLoader';
import { label } from '@/components/ds/tokens';
import { forgetSession } from '@/components/nav/forgetSession';
import { dayLong } from '@/lib/format';
import type { DeletionRequested, DeletionStatus } from '@/lib/privacy/types';
import { PassProjectDeck } from './PassProjectDeck';
import { request } from '@/components/net/request';

const text = { display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', fontSize: 'var(--fs-16)', lineHeight: 1.45, overflowWrap: 'anywhere' } as const;
const quiet = { margin: 0, color: 'var(--ink-300)' } as const;
const box = { borderRadius: 'var(--r-18)', background: 'var(--ink-800)', border: '1px solid var(--ink-600)', padding: 'var(--sp-16)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', overflowWrap: 'anywhere' } as const;
const Alert = ({ children }: { children: ReactNode }) => <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--deck-jornada)' }}>{children}</span>;
const Actions = ({ children }: { children: ReactNode }) => <div style={{ display: 'flex', gap: 'var(--sp-10)', flexWrap: 'wrap', justifyContent: 'flex-end' }}>{children}</div>;
const names = (n: string[]) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} ou ${n.at(-1)}` : n[0]);

type View = 'carregando' | 'erro' | 'pedido' | 'desistir' | 'recusado' | 'passar' | 'pedir';
const TITLES: Record<View, string> = { carregando: 'Excluir minha conta', erro: 'Excluir minha conta', pedido: 'Seu pedido está em andamento', desistir: 'Desistir do pedido?', recusado: 'Seu pedido foi recusado', passar: 'Antes, passe o projeto adiante', pedir: 'Excluir a sua conta?' };

/** "Excluir minha conta": pede, acompanha a situação e desiste. Quem criou projeto com mais contas passa ele adiante primeiro. */
export function DeleteAccountSheet({ status, failed, isManager, onStatus, onReload, onPassed, onClose }: {
  /** null enquanto carrega */ status: DeletionStatus | null; failed: boolean; isManager: boolean; onStatus: (s: DeletionStatus) => void; onReload: () => void; /** um projeto mudou de dono */ onPassed: () => void; onClose: () => void;
}) {
  const [again, setAgain] = useState(false); // leu a recusa e quer pedir de novo
  const [leaving, setLeaving] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const working = useRef(false), sheet = useRef<HTMLElement>(null);
  const open = status?.deletion && !status.deletion.refused ? status.deletion : null;
  const refused = status?.deletion?.refused ?? null;
  const owns = [...(status?.ownsProjects ?? [])].sort((a, b) => Number(!a.managers.length) - Number(!b.managers.length));
  // já não falta resposta, mas algo mudou no caminho (ela saiu de um projeto, ou virou dona de um): quem conclui é ela
  const ready = !!open && open.projects.every((p) => p.answered);
  const waits = !!status?.waits && !ready;
  const view: View = !status ? (failed ? 'erro' : 'carregando') : open && leaving ? 'desistir' : open && !ready ? 'pedido' : refused && !again ? 'recusado' : owns.length ? 'passar' : 'pedir';
  // a folha troca de conteúdo sem fechar: o foco volta para ela, para o leitor de tela anunciar o título novo
  const step = `${view}:${view === 'passar' ? owns[0].id : ''}`, before = useRef(step);
  useEffect(() => { if (before.current !== step) { before.current = step; sheet.current?.focus(); if (sheet.current) sheet.current.scrollTop = 0; } }, [step]);

  const close = () => { if (!working.current) onClose(); };
  const call = async (method: 'POST' | 'DELETE', fallback: string) => {
    if (working.current) return;
    working.current = true; setBusy(true); setError(null);
    let left = false;
    try {
      const r = await request('/api/me/deletion', { method, headers: { 'content-type': 'application/json' }, ...(method === 'POST' ? { body: JSON.stringify({ currentPassword: password }) } : {}) }, 60_000);
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (d.code === 'OWNS_PROJECT' && status) onStatus({ ...status, ownsProjects: d.projects });
        else setError(d.error ?? fallback);
        return;
      }
      if (method === 'DELETE') { onReload(); onClose(); return; } // a carta volta a mostrar que não há pedido
      const done = d as DeletionRequested;
      setPassword('');
      if ('deleted' in done) { left = true; forgetSession(); window.location.replace('/'); return; } // a conta já não existe: o botão segue ocupado até sair
      setAgain(false); onStatus(done);
    } catch { setError('Sem conexão. Tente de novo.'); } finally { if (!left) { working.current = false; setBusy(false); } }
  };
  const ask = () => { if (!password) { setError('Escreva a sua senha atual para continuar.'); return; } void call('POST', 'Não deu para fazer o pedido. Tente de novo.'); };

  return (
    <BottomSheet tag="MEUS DADOS · CONTA" title={TITLES[view]} sub={view === 'passar' && owns.length > 1 ? `Faltam ${owns.length} projetos.` : null} onClose={close} sheetRef={sheet}>
      {view === 'carregando' && <ScreenLoader fill={false} text="Buscando a sua situação…" />}
      {view === 'erro' && <><Alert>Não deu para buscar a situação da sua conta.</Alert><Actions><Button variant="primary" size="md" onClick={onReload}>Tentar de novo</Button></Actions></>}

      {view === 'pedido' && open && <>
        <div style={text}>
          <p style={{ margin: 0 }}>Você pediu em {dayLong(open.createdAt)}. A conta funciona normalmente até a última aprovação e, depois dela, é excluída na hora, sem volta.</p>
          <p style={quiet}>Depois de 15 dias sem resposta, quem criou o projeto também pode responder.</p>
        </div>
        <ul role="list" aria-label="Situação por projeto" style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)' }}>
          {open.projects.map((p) => (
            <li key={p.projectId} style={box}>
              <span style={{ ...label(11), color: p.answered ? 'var(--deck-agente)' : 'var(--deck-skills)' }}>{p.answered ? 'APROVADO' : 'ESPERANDO RESPOSTA'}</span>
              <b style={{ fontSize: 'var(--fs-18)' }}>{p.projectName}</b>
              {!p.answered && <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45, color: 'var(--ink-300)' }}>{p.approvers.length ? `Quem pode responder: ${names(p.approvers)}` : 'Ninguém pode responder agora'}</span>}
            </li>
          ))}
        </ul>
        <Actions><Button variant="ghost" size="md" onClick={() => { setError(null); setLeaving(true); }}>Desistir do pedido</Button><Button variant="primary" size="md" onClick={close}>Entendi</Button></Actions>
      </>}

      {view === 'desistir' && <>
        <p style={{ margin: 0, ...text }}>A sua conta continua como está, e as aprovações já dadas deixam de valer. Se mudar de ideia, é preciso pedir de novo.</p>
        {error && <Alert>{error}</Alert>}
        <Actions><Button variant="ghost" size="md" aria-disabled={busy} onClick={() => { if (!busy) { setError(null); setLeaving(false); onReload(); } }}>Manter o pedido</Button><Button variant="primary" size="md" aria-disabled={busy} onClick={() => call('DELETE', 'Não deu para desistir. Tente de novo.')}>{busy ? 'Desistindo…' : 'Desistir do pedido'}</Button></Actions>
      </>}

      {view === 'recusado' && refused && <>
        <p style={{ margin: 0, ...text }}>A resposta veio do projeto {refused.projectName}, em {dayLong(refused.at)}. Nada foi excluído.</p>
        <div style={box}><span style={{ ...label(11), color: 'var(--ink-300)' }}>MOTIVO</span><span style={{ fontSize: 'var(--fs-16)', lineHeight: 1.5, whiteSpace: 'pre-line' }}>{refused.reason}</span></div>
        <Actions><Button variant="ghost" size="md" onClick={() => setAgain(true)}>Pedir de novo</Button><Button variant="primary" size="md" onClick={close}>Entendi</Button></Actions>
      </>}

      {view === 'passar' && (owns[0].managers.length ? <>
        <p style={{ margin: 0, ...text }}>Você criou um projeto em que outras pessoas têm conta. Para o time não ficar sem ele, escolha quem passa a cuidar.</p>
        <PassProjectDeck key={owns[0].id} project={owns[0]} onPassed={onPassed} />
      </> : <>
        <div style={text}><p style={{ margin: 0 }}>Outras pessoas têm conta em {owns[0].name}, e nenhuma delas é manager. O projeto só pode passar para um manager.</p><p style={quiet}>Cadastre uma liderança com conta na Administração do projeto e volte aqui.</p></div>
        <Actions><ButtonLink variant="primary" size="md" href={`/admin/${owns[0].id}`}>Abrir o projeto</ButtonLink></Actions>
      </>)}

      {view === 'pedir' && status && (
        <form onSubmit={(e) => { e.preventDefault(); ask(); }} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-16)' }}>
          <div style={text}>
            <p style={{ margin: 0 }}>{waits ? 'A sua liderança em cada projeto precisa aprovar. Até a última aprovação, a conta funciona e você pode desistir. Depois, não dá para desfazer.' : 'Ninguém precisa aprovar: a sua conta é excluída agora, e não dá para desfazer.'}</p>
            <div style={box}><span style={{ ...label(11), color: 'var(--deck-jornada)' }}>O QUE SOME</span>
              <span>A conta, as chaves e as conexões, a saúde, a jornada, as notas de skill, os estudos, os power ups e a sua participação em iniciativas.</span>
              {isManager && <span>Projetos em que só você tem conta também somem, com os arquivos e o histórico de quem já saiu deles.</span>}
              {!waits && <span>Os seus registros e as suas entregas também são apagados{ready && open.projects.length ? ', menos onde a liderança escolheu guardar' : ''}.</span>}
            </div>
            <div style={box}><span style={{ ...label(11), color: 'var(--deck-agente)' }}>O QUE FICA</span>
              <span>As iniciativas que você abriu, as decisões e os arquivos da mesa ficam com o time. Os seus comentários em iniciativas e em registros de outras pessoas ficam como “Conta excluída”.</span>
              {waits && <span>A liderança escolhe se os seus registros e as suas entregas são apagados ou guardados com o seu nome e cargo.</span>}
            </div>
            <p style={quiet}>Quer guardar uma cópia? Baixe os seus dados antes, em Meus dados.</p>
          </div>
          <PasswordField id="ec-senha" label="Sua senha atual" autoComplete="current-password" value={password} onChange={(v) => { setPassword(v); setError(null); }} />
          {error && <Alert>{error}</Alert>}
          <Actions>{open ? <Button variant="ghost" size="md" aria-disabled={busy} onClick={() => { if (!busy) { setError(null); setLeaving(true); } }}>Desistir do pedido</Button> : <Button variant="ghost" size="md" aria-disabled={busy} onClick={close}>Cancelar</Button>}<Button variant="primary" size="md" type="submit" aria-disabled={busy} style={{ cursor: busy ? 'wait' : 'pointer' }}>{busy ? (waits ? 'Pedindo…' : 'Excluindo…') : waits ? 'Pedir a exclusão' : 'Excluir minha conta'}</Button></Actions>
        </form>
      )}
    </BottomSheet>
  );
}
