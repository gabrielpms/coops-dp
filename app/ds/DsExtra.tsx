'use client';
import { AddCard } from '@/components/ds/Card';
import { TextArea } from '@/components/ds/Field';
import { useRef, useState } from 'react';
import { AdminCard } from '@/components/admin/AdminBanner';
import { IconBrief, IconUsers } from '@/components/ds/icons/AdminIcons';
import { ProjectCard } from '@/components/ds/ProjectCard';
import { PersonCard } from '@/components/team/PersonCard';
import { cardName, type Signal } from '@/lib/signals';
import { SquadTableCard } from '@/components/team/SquadTableCard';
import { InlineNotice } from '@/components/ds/InlineNotice';
import { Toast, type ToastMessage } from '@/components/ds/Toast';
import { NewsButton } from '@/components/ds/NewsButton';
import { NewsCard } from '@/components/ds/NewsCard';
import { BottomSheet } from '@/components/ds/BottomSheet';
import { Button } from '@/components/ds/Button';
import { NEWS_LOOK } from '@/components/notifications/newsLook';
import { ALERT_ICONS } from '@/components/ds/icons/AlertIcons';
import { QuestionDeck, type DeckCard } from '@/components/wizard/QuestionDeck';
import { Err, Help, Title } from '@/components/wizard/parts';
import { ScreenLoader, Spinner } from '@/components/ds/ScreenLoader';
import { label, mono } from '@/components/ds/tokens';
import { useDeckEntry } from '@/lib/motion/useDeckEntry';
import { SKINS } from '@/components/avatar/Avatar';

const row = { display: 'flex', flexWrap: 'wrap', gap: 16 } as const;
const noop = () => {};
const signals: Signal[] = [{ kind: 'SAUDE', text: 'Saúde em baixa', cycle: '2026-Q4' }, { kind: 'CHECKIN', days: 42 }];

/** Cartas reais do app (Administração, Hub e Time), com dados de exemplo. */
export function CardsDemo() {
  const av = { hairStyle: 'coque', skin: SKINS[4] } as never;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
        <AdminCard bg="var(--lilac-300)" icon={<IconBrief bg="var(--lilac-300)" />} big="03" bigLabel="SQUADS" kicker="PROJETO" title="Nimbo Pay" foot="2 lideranças · 3 categorias de skills" onClick={noop} aria="Abrir projeto" />
        <AdminCard bg="var(--deck-skills)" icon={<IconUsers bg="var(--deck-skills)" />} big="12" bigLabel="USUÁRIOS" kicker="ACESSOS" title="Usuários" foot="Edite, bloqueie ou exclua acessos" onClick={noop} aria="Abrir usuários" />
        <AddCard title="Novo projeto" sub="Empresa, estratégia, skills e mercado em um só deck" onClick={noop} />
      </div>
      <div style={{ ...row, alignItems: 'flex-start' }}>
        <ProjectCard p={{ id: 'x', name: 'Nimbo Pay', segment: 'Fintech', tagline: 'Pagamentos para pequenas empresas', counts: { squads: 3, people: 14, initiatives: 6 }, manager: { name: 'Carla', isMe: true } }} depth={2} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(196px, 1fr))', gap: 20 }}>
        <PersonCard href="#" ariaLabel="Abrir Mariana" person={{ id: 'p1', name: 'Mariana Costa', title: 'Product Designer', mainSkill: 'Pesquisa', avatar: av }} top="PAGAMENTOS" topRight="2 ANOS" />
        <PersonCard href="#" ariaLabel="Abrir Ana" person={{ id: 'p2', name: 'Ana Lima', title: 'Design Lead', mainSkill: 'Estratégia', invited: true, avatar: av }} top="SEM SQUAD" topRight="NOVA" />
        <PersonCard href="#" ariaLabel={cardName('Rui', signals)} person={{ id: 'p3', name: 'Rui Prado', title: 'UX Writer', mainSkill: 'Conteúdo', avatar: av }} top="PAGAMENTOS" topRight="8M" signals={signals} />
        <SquadTableCard href="#" squad={{ id: 's1', name: 'Pagamentos', description: 'Cuida da jornada de pagamentos' }} seats={[{ avatar: av, crown: true }, { avatar: av, crown: false }, { avatar: av, crown: false }]} />
      </div>
    </div>
  );
}

/** Avisos (DS · Avisos): pill, cartas por gravidade, aviso em linha, toast e ícones. */
export function AlertsDemo() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const cards: [string, string, string, string, string, keyof typeof ALERT_ICONS, string, boolean][] = [
    ['block', 'BLOQUEIO', 'Integrações', 'As iniciativas não podem ser analisadas agora', 'Todas as frentes de análise estão desligadas. Ligue ao menos uma em Integrações. Até lá, você ainda pode montar a mesa e anexar material.', 'plug', 'Ligar uma frente', false],
    ['warn', 'ATENÇÃO', 'Time', 'Mariana ainda não entrou no projeto', 'O convite está pendente há mais de 3 dias. Reenvie ou confira o e-mail.', 'people', 'Ver o time', true],
    ['info', 'INFO', 'Uso', 'As notas de skills ficam vazias até o projeto ter skills', 'Defina as skills na Administração para o time começar a se avaliar.', 'info', 'Definir skills', true],
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ ...row, alignItems: 'center' }}>
        {(['block', 'warn', 'info'] as const).map((s, i) => (
          <button key={s} type="button" className="coops-apill" data-sev={s}><span className="coops-apill__n">{3 - i}</span><span>Avisos</span>
            <span className="coops-apill__dots" aria-hidden="true">{Array.from({ length: 3 - i }, (_, k) => <span key={k} className="coops-adot" data-sev={['block', 'warn', 'info'][i + k] ?? 'info'} />)}</span></button>
        ))}
        <span style={{ color: 'var(--ink-300)', fontSize: 14 }}>O pill usa a cor do aviso mais grave; o ponto de bloqueio pulsa.</span>
      </div>
      <div className="coops-alist" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        {cards.map(([sev, lab, cat, title, body, icon, act, dismiss]) => (
          <article key={sev} className="coops-acard" data-sev={sev}>
            <div className="coops-acard__hd"><span className="coops-aicbox"><svg className="coops-aic" viewBox="0 0 64 64" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ALERT_ICONS[icon] }} /></span><span className="coops-acard__sev">{lab} · {cat}</span></div>
            <h4 className="coops-acard__title">{title}</h4><p className="coops-acard__body">{body}</p><span className="coops-acard__who">MANAGER RESOLVE</span>
            <div className="coops-acard__acts"><button type="button" className="coops-abtn">{act}</button>{dismiss && <button type="button" className="coops-abtn coops-abtn--ghost">Dispensar</button>}</div>
          </article>
        ))}
      </div>
      <div style={row}>{(Object.keys(ALERT_ICONS) as (keyof typeof ALERT_ICONS)[]).map((k) => (
        <div key={k} className="coops-card" tabIndex={0} style={{ width: 110, boxSizing: 'border-box', borderRadius: 18, background: 'var(--deck-skills)', border: '2px solid var(--ink-900)', color: 'var(--ink-900)', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <svg viewBox="0 0 64 64" width="44" height="44" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ALERT_ICONS[k] }} /><span style={{ ...mono, fontSize: 11 }}>{k}</span>
        </div>))}</div>
      <InlineNotice action={{ label: 'Tentar de novo', onClick: noop }}>Não deu para salvar a mudança.</InlineNotice>
      <InlineNotice severity="info" role="status">Iniciativa excluída.</InlineNotice>
      <Button variant="ghost" size="compact" style={{ alignSelf: 'flex-start' }} onClick={() => setToast({ text: 'Tudo certo' })}>Mostrar o toast</Button>
      <Toast message={toast} onEnd={() => setToast(null)} />
    </div>
  );
}

/** Novidades: botão com contador, folha larga e uma carta de cada tipo, com dados de exemplo. */
export function NewsDemo() {
  const [n, setN] = useState(3);
  const [open, setOpen] = useState(false);
  const from = useRef<HTMLButtonElement>(null);
  const cards: [keyof typeof NEWS_LOOK, string, string, boolean][] = [
    ['ENTREGA', 'Joana Reis registrou uma entrega', 'Novo fluxo de recuperação de senha', false],
    ['COMENTARIO', '3 comentários novos em um check-in', 'O mais recente é de Joana Reis · Prioridades do trimestre', false],
    ['INICIATIVA', 'Téo Martins abriu uma iniciativa', 'Onboarding do cartão adicional', false],
    ['PEDIDO', 'Dani Rocha pediu a sua ajuda com um aviso', 'Não dá para importar telas por link do Figma', false],
    ['SAUDE', 'Marina Alves passou a ver as suas respostas de saúde', 'Inclui as que você já deu. Mudança feita por Dani Rocha.', true],
    ['ACESSO', 'Dani Rocha criou uma senha provisória para você', 'Suas sessões e as conexões do Claude foram encerradas. Se você não pediu, fale com a sua liderança.', true],
    ['CONTA', 'Joana Reis pediu a exclusão da conta', 'Abra o pedido para aprovar ou recusar.', true],
    ['EVENTO', 'Marina Alves registrou algo em Eventos', 'Abra Eventos para ver o que é.', true],
    ['NOTA_SKILL', 'Suas skills têm notas novas', 'A mais recente é de Marina Alves · Pesquisa com usuários', true],
    ['JORNADA', 'Marina Alves criou um objetivo na sua jornada', 'Conduzir uma descoberta do começo ao fim', true],
  ];
  const list = (
    <ul className="coops-nvlist" role="list" aria-label="Exemplos de cartas de novidade">{cards.map(([type, title, detail, read], i) => (
      <li key={type}><NewsCard {...NEWS_LOOK[type]} href="#novidades" at={new Date(Date.now() - (i * 9 + 0.2) * 3_600_000).toISOString()} title={title} detail={detail} footer="Nimbo Pay" read={read} index={i} onClick={(e) => e.preventDefault()} /></li>))}</ul>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ ...row, alignItems: 'center' }}>
        <NewsButton unread={0} open={false} onClick={noop} />
        <NewsButton unread={n} open={open} onClick={() => setOpen(true)} buttonRef={from} />
        <NewsButton unread={14} open={false} onClick={noop} />
        <Button variant="ghost" size="compact" onClick={() => setN((x) => x + 1)}>Chega uma novidade</Button>
        <span style={{ color: 'var(--ink-300)', fontSize: 14 }}>O selo some no zero e vira 9+ acima de 9. O do meio abre a folha de 980 px.</span>
      </div>
      {list}
      {open && <BottomSheet tag="EXEMPLO" title="Novidades" sub="BottomSheet com width, portal e returnFocus." onClose={() => setOpen(false)} width={980} portal returnFocus={from}>{list}</BottomSheet>}
    </div>
  );
}

/** Movimento: entrada em escada (com replay), voo da carta nova (módulo real) e pull/hover das cartas. */
export function MotionDemo() {
  const [n, setN] = useState(0);
  const [items, setItems] = useState([1, 2, 3]);
  const { gridRef, capture } = useDeckEntry(items.map(String));
  const card = (i: number, extra = {}) => (
    <div key={i} data-card-id={String(i)} className="coops-card" tabIndex={0} style={{ height: 150, boxSizing: 'border-box', borderRadius: 22, background: ['var(--deck-skills)', 'var(--deck-brain)', 'var(--deck-jornada)', 'var(--deck-agente)', 'var(--deck-saude)'][i % 5], color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', ...extra }}><span style={{ ...mono, fontSize: 11 }}>CARTA {String(i).padStart(2, '0')}</span></div>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ ...row, alignItems: 'center' }}><Button variant="accent" size="md" onClick={() => setN((x) => x + 1)}>Repetir a entrada</Button><span style={{ color: 'var(--ink-300)', fontSize: 14 }}>coopsRise · 460 ms · escada de 70 ms · começa depois da cortina (300 ms)</span></div>
        <div key={n} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 16 }}>{[1, 2, 3, 4, 5].map((i) => <div key={i} className="coops-enter" style={{ height: 90, borderRadius: 18, background: 'var(--ink-800)', border: '1.5px solid var(--ink-600)', display: 'flex', alignItems: 'flex-end', padding: 12, ...mono, fontSize: 11 } as never}>#{i}</div>)}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ ...row, alignItems: 'center' }}>
          <Button variant="accent" size="md" onClick={() => { capture(); setItems((a) => [...a, Math.max(0, ...a) + 1]); }}>Criar carta</Button>
          <Button variant="ghost" size="md" onClick={() => setItems([1, 2, 3])}>Reiniciar</Button>
          <span style={{ color: 'var(--ink-300)', fontSize: 14 }}>Voo da carta de resumo até o grid, FLIP das outras, amassado, traços, anel e selo NOVA.</span>
        </div>
        <div data-deck-summary className="coops-card" style={{ width: 220, height: 120, boxSizing: 'border-box', borderRadius: 26, background: 'var(--lilac-300)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 16, ...mono, fontSize: 11 } as never}>RESUMO · CONFERE A CARTA?</div>
        <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>{items.map((i) => card(i))}</div>
      </div>
    </div>
  );
}

/** Deck de perguntas (QuestionDeck) com 3 cartas e resumo. */
export function WizardDemo() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const cards: DeckCard[] = [
    { id: 'a', bg: 'var(--deck-jornada)', node: (<><Title>Qual é o objetivo?</Title><Help>Vira o título da carta.</Help><TextArea aria-label="Objetivo" value={name} onChange={(e) => setName(e.target.value)} style={{ minHeight: 110 }} /><Err show={step === 0 && name.length > 0 && name.length < 3}>Escreva um pouco mais.</Err></>) },
    { id: 'b', bg: 'var(--paper)', optional: true, node: (<><Title>Por que agora?</Title><Help>Opcional. O contexto ajuda a lembrar o combinado.</Help><TextArea aria-label="Por quê" style={{ minHeight: 110 }} /></>) },
    { id: 'r', bg: 'var(--lilac-300)', summary: true, node: (<><Title>Confere a carta?</Title><Help>Ela entra na jornada do ciclo.</Help><span style={{ fontSize: 15 }}>{name || '—'}</span></>) },
  ];
  return <div style={{ maxWidth: 560 }}><QuestionDeck tag="DS · DECK DE PERGUNTAS" cards={cards} step={step} onGo={(k) => setStep(Math.max(0, Math.min(2, k)))} nextLabel={step === 2 ? 'Criar carta' : 'Próxima'} /></div>;
}

/** Carregamento: spinner e a tela "Embaralhando as cartas". */
export function LoaderDemo() {
  return (
    <div style={{ ...row, alignItems: 'center' }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, color: 'var(--ink-300)' }}><Spinner size={22} /> Salvando…</span>
      <div style={{ position: 'relative', width: 320, height: 200, borderRadius: 22, border: '1.5px solid var(--ink-600)', overflow: 'hidden' }}><ScreenLoader fill={false} /></div>
      <span style={label(11, '0')}>aparece só se a espera passar de 250 ms</span>
    </div>
  );
}
