'use client';
import { useState, type ReactNode } from 'react';
import { AppHeader } from '@/components/ds/AppHeader';
import { CoopsLink } from '@/components/nav/useCoopsRouter';
import { ProjectDeck, type ProjectDraft, type ProjectForm } from '@/components/wizard/ProjectDeck';
import { label, segmentIcon } from '@/components/ds/tokens';

type P = { id: string; name: string; segment: string; tagline: string; strategy: string; indicators: string[]; competitors: string[]; links: string[]; skills: string[]; invites: { name: string; email: string; position: 'IC' | 'MANAGER' }[]; counts: { squads: number; people: number; initiatives: number }; pendingInvites: number };

const STEPS = ['Conta criada', 'Primeiro projeto', 'Time e iniciativas'];

function Steps({ now, projectName }: { now: 2 | 3; projectName?: string }) {
  const subs = ['Seu perfil já existe', now === 2 ? 'Empresa, estratégia e time' : projectName ?? 'Primeiro projeto', now === 3 ? 'Escolha por onde seguir' : 'Depois do projeto'];
  return (
    <div role="list" aria-label="Seu começo" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-12)' }}>
      {STEPS.map((t, i) => {
        const n = i + 1, state = n < now ? 'done' : n === now ? 'now' : 'later';
        const bg = state === 'done' ? 'var(--deck-agente)' : state === 'now' ? 'var(--lilac-300)' : 'transparent';
        return (
          <div role="listitem" key={t} style={{ flex: '1 1 220px', display: 'flex', alignItems: 'center', gap: 'var(--sp-12)', borderRadius: 'var(--r-18)', background: bg, color: state === 'later' ? 'var(--ink-300)' : 'var(--ink-900)', border: state === 'later' ? '2px dashed var(--ink-400)' : '2px solid var(--ink-900)', padding: '14px 16px' }}>
            <span style={{ flex: 'none', width: 40, height: 40, borderRadius: 'var(--r-12)', border: `2px solid ${state === 'later' ? 'var(--ink-400)' : 'var(--ink-900)'}`, background: state === 'later' ? 'transparent' : 'var(--paper)', color: state === 'later' ? 'var(--ink-300)' : 'var(--ink-900)', display: 'flex', alignItems: 'center', justifyContent: 'center', ...label(13, '0'), fontWeight: 700 }}>{n}</span>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', minWidth: 0, flex: 1 }}><b style={{ fontSize: 'var(--fs-16)' }}>{t}</b><span style={{ fontSize: 'var(--fs-13)' }}>{subs[i]}</span></span>
            <span style={{ flex: 'none', ...label(10, '0.06em'), fontWeight: 700, border: `1.5px solid ${state === 'later' ? 'var(--ink-400)' : 'var(--ink-900)'}`, borderRadius: 'var(--r-pill)', padding: '3px 8px', background: state === 'done' ? 'var(--paper)' : 'transparent' }}>{state === 'done' ? 'FEITO ✓' : state === 'now' ? 'AGORA' : 'DEPOIS'}</span>
          </div>
        );
      })}
    </div>
  );
}

const Intro = ({ step, title, sub }: { step: number; title: string; sub: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', maxWidth: 760 }}>
    <span style={{ ...label(12, '0.1em'), color: 'var(--lilac-300)' }}>PRIMEIRO ACESSO · PASSO {step} DE 3</span>
    <h1 style={{ margin: 0, fontSize: 'var(--fs-52)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.02 }}>{title}</h1>
    <p style={{ margin: 0, fontSize: 'var(--fs-18)', lineHeight: 1.5, color: 'var(--ink-300)' }}>{sub}</p>
  </div>
);

const toForm = (p: P): ProjectForm => ({ name: p.name, segment: p.segment, tagline: p.tagline, strategy: p.strategy, indicators: p.indicators, competitors: p.competitors, links: p.links, skills: p.skills, invites: p.invites.filter((i) => true).map(({ name, email, position }) => ({ name, email, position })) });

export function PrimeiroAcessoClient({ user, project: initial, createDraft: initialCreate, editDraft: initialEdit }: { user: { name: string; email: string; role: 'IC' | 'MANAGER'; avatar: any }; project: P | null; createDraft: ProjectDraft | null; editDraft: ProjectDraft | null }) {
  const [createDraft, setCreateDraft] = useState<ProjectDraft | null>(initialCreate);
  const [editDraft, setEditDraft] = useState<ProjectDraft | null>(initialEdit);
  const [project, setProject] = useState<P | null>(initial);
  const [deck, setDeck] = useState<'create' | 'edit' | null>(null);
  const first = user.name.split(' ')[0];
  const close = () => setDeck(null);

  const cardLink = { flex: '0 1 290px', height: 330, boxSizing: 'border-box', textDecoration: 'none', borderRadius: 'var(--r-22)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-10)', boxShadow: '0 16px 36px rgba(0,0,0,0.45)' } as const;
  const big = (n: number, l: string) => <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 'var(--fs-44)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>{n}</span><span style={label(11, '0')}>{l}</span></span>;
  const ico = (d: ReactNode, cls = 'fa-ic') => <svg className={cls} width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ overflow: 'visible' }}><g className="fa-a">{d}</g></svg>;

  return (
    <div style={{ position: 'relative', overflow: 'hidden', minHeight: '100vh', boxSizing: 'border-box', padding: '24px 32px 56px' }}>
      <div style={{ maxWidth: 1216, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--sp-40)' }}>
        <AppHeader {...user} />
        {!project ? (
          <div className="fa-in" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
            <Intro step={2} title={`Boas-vindas, ${first}.`} sub="Sua conta está pronta. Agora crie o primeiro projeto: a empresa onde você vai cuidar do time e das iniciativas de design." />
            <Steps now={2} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-28)', alignItems: 'stretch' }}>
              <button type="button" className="hb-add fa-start" onClick={() => setDeck('create')} style={{ flex: '0 1 380px', minHeight: 380, textAlign: 'left', cursor: 'pointer', boxSizing: 'border-box', borderRadius: 'var(--r-26)', background: 'var(--lilac-300)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-28)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', boxShadow: '0 0 0 3px var(--ink-900), 0 0 0 6px var(--lilac-300), 0 24px 50px rgba(0,0,0,0.5)' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  {ico(<><rect x="12" y="20" width="40" height="36" rx="3" /><path d="M24 20v-8h16v8M12 34h40M28 34v6h8v-6" /></>)}
                  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 'var(--fs-52)', fontWeight: 600, lineHeight: 1, letterSpacing: '-0.03em' }}>07</span><span style={label(11, '0')}>CARTAS · ~5 MIN</span></span>
                </span>
                <span style={{ marginTop: 'auto', ...label(11, '0.08em') }}>DECK DE PERGUNTAS</span>
                <span style={{ fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.08 }}>Criar o primeiro projeto</span>
                <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45 }}>Uma pergunta por carta. Você pode pular o que for opcional e completar depois.</span>
                <span style={{ fontWeight: 600, fontSize: 'var(--fs-15)' }}>Começar <span className="fa-arrow">→</span></span>
              </button>
              <div style={{ flex: '1 1 320px', maxWidth: 520, display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', paddingTop: 6 }}>
                <span style={{ ...label(11, '0.08em'), color: 'var(--ink-300)' }}>O QUE VOCÊ VAI CONFIGURAR</span>
                <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {[['Empresa e segmento', true], ['Estratégia'], ['Indicadores-chave'], ['Concorrentes e referências'], ['Skills do time', true], ['Convites'], ['Resumo']].map(([t, req], i) => (
                    <li key={String(t)} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-12)', padding: '10px 0', borderTop: '1px solid var(--ink-600)' }}>
                      <span style={{ ...label(11, '0'), color: 'var(--lilac-300)' }}>{String(i + 1).padStart(2, '0')}</span><span style={{ flex: 1, fontSize: 'var(--fs-15)' }}>{t}</span>
                      {req && <span style={{ ...label(9.5), color: 'var(--ink-300)' }}>OBRIGATÓRIO</span>}
                    </li>
                  ))}
                </ol>
                <p style={{ margin: 0, fontSize: 'var(--fs-14)', lineHeight: 1.5, color: 'var(--ink-300)', borderTop: '1px solid var(--ink-600)', paddingTop: 12 }}>Tudo isso fica na administração do projeto. Dá para mudar quando quiser.</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="fa-in" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-28)' }}>
            <Intro step={3} title="Projeto criado. Bora pro time?" sub={project.pendingInvites ? `${project.name} está no ar e ${project.pendingInvites} ${project.pendingInvites === 1 ? 'convite espera' : 'convites esperam'} você enviar o link, em Administração › Usuários. Depois, monte os squads.` : `${project.name} está no ar. Monte os squads e chame o time quando quiser.`} />
            <Steps now={3} projectName={project.name} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-20)', alignItems: 'flex-end' }}>
              <div className="fa-pop" style={{ flex: '0 1 360px', position: 'relative', padding: '14px 18px 0 0' }}>
                <div aria-hidden="true" style={{ position: 'absolute', left: 18, top: 0, right: 0, bottom: 18, borderRadius: 'var(--r-26)', background: 'var(--lilac-700)', border: '2px solid var(--ink-900)', transform: 'rotate(3deg)' }} />
                <div aria-hidden="true" style={{ position: 'absolute', left: 9, top: 7, right: 9, bottom: 9, borderRadius: 'var(--r-26)', background: 'var(--lilac-500)', border: '2px solid var(--ink-900)', transform: 'rotate(1.5deg)' }} />
                <article style={{ position: 'relative', height: 330, boxSizing: 'border-box', borderRadius: 'var(--r-26)', background: 'var(--lilac-300)', color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)', boxShadow: '0 20px 40px rgba(0,0,0,0.45)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    {ico(<path d={segmentIcon(project.segment)} />)}
                    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--sp-6)' }}><span style={label(11, '0')}>{project.segment.toUpperCase()}</span><span style={{ ...label(10, '0'), background: 'var(--paper)', border: '1.5px solid var(--ink-900)', borderRadius: 'var(--r-pill)', padding: '2px 8px' }}>PROJETO CRIADO ✓</span></span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}><h2 style={{ margin: 0, fontSize: 'var(--fs-28)', fontWeight: 800, letterSpacing: '-0.03em' }}>{project.name}</h2><span style={{ fontSize: 'var(--fs-14)' }}>{project.tagline || 'Projeto novo'}</span></div>
                  <div style={{ marginTop: 'auto', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 'var(--sp-8)', borderTop: '1.5px solid var(--ink-900)', paddingTop: 12 }}>
                    {[[project.indicators.length, project.indicators.length === 1 ? 'indicador' : 'indicadores'], [project.skills.length, project.skills.length === 1 ? 'skill' : 'skills'], [project.pendingInvites, project.pendingInvites === 1 ? 'convite' : 'convites']].map(([v, l]) => <span key={String(l)} style={{ display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 'var(--fs-28)', fontWeight: 600 }}>{v}</span><span style={{ fontSize: 'var(--fs-12)' }}>{l}</span></span>)}
                  </div>
                </article>
              </div>
              <CoopsLink href={`/p/${project.id}/time`} className="coops-card fa-next" style={{ ...cardLink, background: 'var(--deck-saude)' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  {ico(<><circle cx="22" cy="20" r="7" /><circle cx="44" cy="22" r="6" /><path d="M8 50c1-10 7-15 14-15s13 5 14 15M34 50c1-8 5-12 10-12s9 4 10 12" /></>)}
                  {big(project.pendingInvites, project.pendingInvites === 1 ? 'CONVITE' : 'CONVITES')}
                </span>
                <span style={{ marginTop: 'auto', ...label(11, '0.08em') }}>GESTÃO DE TIME</span>
                <span style={{ fontSize: 'var(--fs-22)', fontWeight: 700, lineHeight: 1.15 }}>Montar squads e chamar o time</span>
                <span style={{ borderTop: '1.5px solid var(--ink-900)', paddingTop: 10, fontSize: 'var(--fs-13)' }}>{project.pendingInvites ? 'Convites para enviar' : 'Squads e pessoas'}</span>
              </CoopsLink>
              <CoopsLink href={`/p/${project.id}/iniciativas`} className="coops-card fa-next" style={{ ...cardLink, background: 'var(--deck-agente)' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  {ico(<path className="fa-flag" d="M18 56V10M18 12h30l-6 10 6 10H18" />)}
                  {big(0, 'INICIATIVAS')}
                </span>
                <span style={{ marginTop: 'auto', ...label(11, '0.08em') }}>INICIATIVAS COM AGENTE</span>
                <span style={{ fontSize: 'var(--fs-22)', fontWeight: 700, lineHeight: 1.15 }}>Abrir a primeira iniciativa</span>
                <span style={{ borderTop: '1.5px solid var(--ink-900)', paddingTop: 10, fontSize: 'var(--fs-13)' }}>Descreva a demanda; o agente joga junto</span>
              </CoopsLink>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-12)', alignItems: 'center' }}>
              <CoopsLink href="/hub" className="hb-new" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-10)', minHeight: 48, padding: '0 18px', borderRadius: 'var(--r-14)', border: '1.5px solid var(--ink-400)', color: 'var(--paper)', textDecoration: 'none', fontWeight: 600, fontSize: 'var(--fs-15)' }}>
                <svg width="20" height="20" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="10" y="12" width="20" height="18" rx="3" /><rect x="34" y="12" width="20" height="18" rx="3" /><rect x="10" y="34" width="20" height="18" rx="3" /><rect x="34" y="34" width="20" height="18" rx="3" /></svg>
                Ir para o hub de projetos
              </CoopsLink>
              <button type="button" onClick={() => setDeck('edit')} style={{ minHeight: 48, padding: '0 18px', borderRadius: 'var(--r-14)', border: 0, background: 'transparent', color: 'var(--lilac-300)', fontWeight: 600, fontSize: 'var(--fs-15)', cursor: 'pointer' }}>Ajustar o projeto</button>
            </div>
          </div>
        )}
      </div>
      {deck === 'create' && <ProjectDeck mode="create" title="Seu primeiro projeto" draft={createDraft} onDraftChange={setCreateDraft} onClose={close} onSaved={(p) => { setProject(p); close(); window.scrollTo({ top: 0 }); }} />}
      {deck === 'edit' && project && <ProjectDeck mode="edit" projectId={project.id} initial={toForm(project)} draft={editDraft} onDraftChange={setEditDraft} onClose={close} onSaved={(p) => { setProject(p); close(); }} />}
    </div>
  );
}
