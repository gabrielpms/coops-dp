import { FIELD_TONES, Input, TextArea, type FieldTone } from '@/components/ds/Field';
import { Avatar, BGS, HAIRS, SHIRTS, SKINS } from '@/components/avatar/Avatar';
import { label, mono, chipStyle } from '@/components/ds/tokens';
import { BUTTON_SIZES, BUTTON_VARIANTS, Button, ButtonLink, type ButtonVariant } from '@/components/ds/Button';
import { OpenDeckBanner } from '@/components/ds/OpenDeckBanner';
import { BannerDemo, DsDemos, VideoDemo } from './DsDemos';
import { InfoTip } from '@/components/ds/InfoTip';
import { BannerBrain, BannerDelivery, BannerEvents, BannerJourney, BannerStar, DeliveryCardIcon } from '@/components/ds/icons/BannerIcons';
import { BannerHeart, DimIcon } from '@/components/ds/icons/HealthIcons';
import { StudyTypeIcon } from '@/components/ds/icons/StudyTypeIcon';
import { EventTypeIcon } from '@/components/ds/icons/EventTypeIcon';
import { JourneyCardIcon } from '@/components/ds/icons/JourneyCardIcon';
import { AgentCardIcon, type AgentKind } from '@/components/ds/icons/AgentIcons';
import { SegBar } from '@/components/ds/SegBar';
import { EmptyDeckCard } from '@/components/ds/EmptyDeckCard';
import { UsageBars } from '@/components/admin/UsageBars';
import { TOOL_ICON_PARTS } from '@/components/ds/icons/ToolIcons';
import { ICP } from '@/components/ds/icons/SquadDeckIcons';
import { ECO_ICONS, EcoIcon, type EcoIconName } from '@/components/ds/icons/EcosystemIcons';
import { AlertsDemo, CardsDemo, LoaderDemo, MotionDemo, NewsDemo, WizardDemo } from './DsExtra';
import { HelpBuoy, NewsBell } from '@/components/ds/icons/NewsIcons';
import { Lua, Sol } from '@/components/ds/icons/ThemeIcons';
import { BannerIcon, IconBars, IconBino, IconBrief, IconBuild, IconCycle, IconDeck, IconHeart, IconPlug, IconRank, IconUsers } from '@/components/ds/icons/AdminIcons';
import { PiBrain, PiEntregas, PiEventos, PiJornada, PiSaude, PiSkills } from '@/components/ds/icons/ProfileIcons';
import { AvatarEditorDemo, BannersDemo, CloseDemo, EcoEmptyDemo, ChoiceDemo, DetailDemo, FilterDemo, FormPiecesDemo, HeaderDemo, PileDemo, SheetDemo, SuggestionDemo, YearTagDemo } from './DsPieces';
import { TIMING } from '@/lib/motion/deckMotion';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';



const slug = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const Sec = ({ t, d, children }: { t: string; d?: string; children: React.ReactNode }) => <section id={slug(t)} className="ds-sec" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}><div><h2 style={{ margin: 0, fontSize: 28 }}><a href={`#${slug(t)}`} className="ds-anchor">{t}</a></h2>{d && <p style={{ margin: '4px 0 0', color: 'var(--ink-300)', fontSize: 15 }}>{d}</p>}</div>{children}</section>;
const GroupHead = ({ id, title, desc }: { id: string; title: string; desc: string }) => <header id={id} className="ds-group"><span className="ds-kicker">{title.toUpperCase()}</span><p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 15 }}>{desc}</p></header>;
const Cell = ({ bg, name, children }: { bg: string; name: string; children: React.ReactNode }) => <div className="coops-card" tabIndex={0} style={{ width: 150, boxSizing: 'border-box', borderRadius: 20, background: bg, color: 'var(--ink-900)', border: '2px solid var(--ink-900)', padding: 14, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>{children}<span style={{ ...mono, fontSize: 11 }}>{name}</span></div>;
const row = { display: 'flex', flexWrap: 'wrap', gap: 16 } as const;
// Variáveis e animações lidas direto do CSS do app: a página não envelhece quando um token ou @keyframes muda.
const css = (f: string) => { try { return readFileSync(join(process.cwd(), 'styles', f), 'utf8'); } catch { return ''; } };
const vars = (f: string) => [...css(f).matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)].map(([, k, v]) => [k, v.trim()] as [string, string]);
const KEYFRAME_FILES = ['motion.css', 'prototype.css', 'profile.css', 'deck-motion.css', 'avisos.css', 'ecosystem.css', 'novidades.css'];
const keyframes = KEYFRAME_FILES.map((f) => [f, [...new Set([...css(f).matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]))]] as [string, string[]]).filter(([, k]) => k.length);
const isColor = (v: string) => /^(#|rgb|color-mix)/i.test(v) || /^var\(--(ink|lilac|paper|deck)/.test(v);



// Inventário do pacote: lido de components/ds (arquivos e exports). Ícone ou componente novo nessa pasta aparece aqui sozinho.
const pkg = (sub: string) => { try { const dir = join(process.cwd(), 'components/ds', sub); return readdirSync(dir).filter((f) => /\.tsx?$/.test(f) && !/^tokens\.ts$/.test(f)).sort().map((f) => { const src = readFileSync(join(dir, f), 'utf8'); const names = [...new Set([...src.matchAll(/export\s+(?:default\s+)?(?:async\s+)?(?:function|const|class)\s+(\w+)/g)].map((m) => m[1]))]; return { file: f, names, lines: src.split('\n').length }; }); } catch { return []; } };
const GROUPS = [["fundamentos","Fundamentos","Cores, tokens e tipografia: a base de tudo.",["Cores","Tokens","Tipografia","Pacote do design system"]],["componentes","Componentes","Controles, cartas, decks, avisos e estados da interface.",["Botões e controles","Seleção e campos","Como os detalhes abrem","Mais informação","Peças dos decks","Cabeçalho","Painel que sobe da base","Cartas e pilha","Cartas do app","Banner do deck","Deck de perguntas","Calendário e carta em foco","Avisos","Novidades","Ano da pessoa","Estados vazios","Barra do objetivo","Barras por mês","Carregamento","Vídeo"]],["icones","Ícones e avatares","Um ícone animado por deck, tipo e pergunta; o avatar da pessoa.",["Avatar","Editor de avatar","Ícones de banner","Administração · ícones de banner","Administração · ícones de carta","Perfil · ícones dos decks","Saúde · um ícone por pergunta","Brain gym · tipos de estudo","Deck de registros · tipos de carta","Entregas · carta de entrega","Jornada · objetivo e foco","Mesa do time · decks do squad","Ecossistema · decks e tipos de carta","Agente · confere o entendimento","Deck de ferramentas · ícone por tipo","Novidades · ícones"]],["movimento","Movimento","Como as cartas entram, voam e reagem.",["Movimento · carta nova","Catálogo de animações"]]] as const;
const DS_CSS = `
html{scroll-behavior:smooth}
.ds-shell{display:grid;grid-template-columns:260px minmax(0,1fr);max-width:1536px;margin:0 auto}
.ds-nav{position:sticky;top:0;align-self:start;max-height:100vh;overflow-y:auto;padding:28px 12px 28px 24px;border-right:1px solid var(--ink-600);display:flex;flex-direction:column;gap:14px;box-sizing:border-box}
.ds-nav input{font:inherit;font-size:14px;color:var(--paper);background:var(--ink-800);border:1.5px solid var(--ink-600);border-radius:10px;padding:0 12px;min-height:40px}
.ds-nav-g{border-top:1px solid var(--ink-600);padding-top:8px}
.ds-nav-g p{margin:0;font:700 11px/1 'JetBrains Mono',monospace;letter-spacing:.1em;color:var(--lilac-300);min-height:36px;display:flex;align-items:center}
.ds-nav a{display:block;font-size:14px;color:var(--ink-300);text-decoration:none;padding:7px 10px;border-radius:8px;line-height:1.3}
.ds-nav [hidden]{display:none}
.ds-nav a:hover{background:var(--ink-800);color:var(--paper)}
.ds-nav a[aria-current=true]{background:var(--lilac-300);color:var(--ink-900);font-weight:600}
.ds-nav .ds-top{font-size:13px;color:var(--ink-300)}
.ds-side{display:flex;flex-direction:column;gap:14px}
.ds-chips{display:none}
.ds-main{padding:48px 32px 96px;display:flex;flex-direction:column;gap:48px;min-width:0;overflow-x:clip}
.ds-group{display:flex;flex-direction:column;gap:6px;padding-top:24px;border-top:2px solid var(--ink-600);scroll-margin-top:16px}
.ds-kicker{font:700 12px/1 'JetBrains Mono',monospace;letter-spacing:.14em;color:var(--lilac-300)}
.ds-sec{scroll-margin-top:24px}
.ds-anchor{color:inherit;text-decoration:none}.ds-anchor:hover::after{content:' #';color:var(--ink-400)}
.ds-jump{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.ds-jump a{display:flex;flex-direction:column;gap:6px;padding:16px;border:1.5px solid var(--ink-600);border-radius:18px;background:var(--ink-800);color:var(--paper);text-decoration:none}
.ds-jump a:hover{border-color:var(--lilac-300)}
/* Como os detalhes abrem */
.dd{display:flex;flex-direction:column;gap:16px}
.dd .nm{color:var(--lilac-300)}.dd>.nm{margin-top:12px}
.dd .am{min-height:52px;display:flex;flex-wrap:wrap;align-items:center;gap:12px}
.dd-prom{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:12px}
.dd-prom>div{background:var(--ink-800);border:1.5px solid var(--ink-600);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:6px;font-size:14px;line-height:1.4}
.dd-prom b{font-size:15px}.dd-prom>div>span{color:var(--ink-300)}
.dd-mini{width:38px;height:50px;border-radius:10px;background:var(--deck-skills);display:flex;align-items:center;justify-content:center}
.dd-link{color:var(--lilac-300);font-weight:600;text-decoration:underline}
.dd-ex{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:12px;align-items:start}
.dd-ex>div{border:1.5px solid var(--ink-600);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:10px;min-width:0}
.dd-ex .ds-card{width:100%}.dd-ex .ds-long{font-size:14px;line-height:1.4}
.dd-pares{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.dd-par{display:grid;grid-template-columns:1fr 1fr;border:1.5px solid var(--ink-600);border-radius:18px;overflow:hidden}
.dd-par>div{padding:16px;display:flex;flex-direction:column;gap:8px;min-width:0}
.dd-par>.no{border-left:1.5px solid var(--ink-600);background:var(--ink-800)}
.dd-par p{margin:0;font-size:14px;line-height:1.4;color:var(--ink-300)}.dd-par .am{min-height:132px;justify-content:center}
.dd-selo{display:inline-flex;align-items:center;gap:6px;font:700 11px/1 'JetBrains Mono',monospace;letter-spacing:.08em;color:var(--deck-agente)}.no .dd-selo{color:var(--deck-jornada)}
.dd-falso{display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600}.dd-falso[data-tag]{min-height:34px;box-sizing:border-box;padding:7px 14px;border:1.5px solid var(--ink-400);border-radius:999px}.dd-falso[data-txt]{min-height:44px;text-decoration:underline;text-underline-offset:3px}
.dd-cena{position:relative;box-sizing:border-box;width:120px;height:124px;border-radius:12px;border:1.5px solid var(--ink-500);padding:10px;display:flex;flex-direction:column;gap:8px;overflow:hidden}
.dd-cena i{display:block;flex:none;box-sizing:border-box;height:22px;border-radius:5px;background:var(--ink-500)}.dd-cena i:first-child{width:60%;height:16px;background:var(--deck-skills)}
.dd-cena i[data-abre]{height:52px;background:transparent;border:1.5px dashed var(--deck-jornada)}
.dd-cena i[data-por]{position:absolute;inset:22px 14px 16px;height:auto;border-radius:10px;background:var(--deck-skills);border:2px solid var(--ink-900);box-shadow:0 0 0 40px color-mix(in srgb,var(--ink-900) 55%,transparent)}
.dd-txt{width:100%;max-width:170px;display:flex;flex-direction:column;align-items:flex-start;gap:8px}.dd-ln{display:block;height:8px;border-radius:4px;background:var(--ink-500)}
.dd-foco{width:130px;box-sizing:border-box;border-radius:14px;background:var(--deck-skills);color:var(--ink-900);padding:12px;display:flex;flex-direction:column;gap:7px}.dd-foco>b{height:12px;width:70%;border-radius:4px;background:var(--ink-900)}.dd-foco .dd-ln{height:5px;background:color-mix(in srgb,var(--ink-900) 45%,transparent)}
.dd-foco span{display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:600;border-top:1.5px solid var(--ink-900);padding-top:5px}
.dd-anat{margin:0;padding-left:28px;display:flex;flex-direction:column;gap:8px;font-size:15px;line-height:1.5;max-width:760px}.dd-anat li::marker{color:var(--lilac-300);font-family:'JetBrains Mono',monospace;font-size:13px}
@media (max-width:900px){
  .dd-pares{grid-template-columns:minmax(0,1fr)}
  .ds-shell{grid-template-columns:minmax(0,1fr)}
  .ds-nav{position:sticky;top:0;z-index:40;max-height:none;overflow:visible;padding:10px 16px;border-right:0;border-bottom:1px solid var(--ink-600);background:color-mix(in srgb, var(--ink-900) 94%, transparent);backdrop-filter:blur(8px)}
  .ds-side{display:none}
  .ds-chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none}
  .ds-chips a{flex:none;white-space:nowrap;border:1px solid var(--ink-500);border-radius:999px;padding:6px 12px}
  .ds-main{padding:32px 16px 64px}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}`;
// Destaque do item da seção visível e filtro do menu; script inline para funcionar também na página estática.
const DS_JS = `(function(){var nav=document.querySelector('.ds-nav');if(!nav)return;var links=[].slice.call(nav.querySelectorAll('a[href^="#"]'));var secs=links.map(function(a){return document.getElementById(a.getAttribute('href').slice(1))}).filter(Boolean);
function mark(id){links.forEach(function(a){if(a.getAttribute('href')==='#'+id){a.setAttribute('aria-current','true');if(window.innerWidth<=900)a.scrollIntoView({inline:'center',block:'nearest'})}else a.removeAttribute('aria-current')})}
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)mark(e.target.id)})},{rootMargin:'-20% 0px -70% 0px'});secs.forEach(function(s){io.observe(s)})}
var q=nav.querySelector('input');if(q)q.addEventListener('input',function(){var t=q.value.trim().toLowerCase();nav.querySelectorAll('.ds-nav-g').forEach(function(d){var any=false;d.querySelectorAll('a').forEach(function(a){var ok=!t||a.textContent.toLowerCase().indexOf(t)>-1;a.hidden=!ok;if(ok)any=true});d.hidden=!any})})})();`;
// O script marca a seção visível antes de o React assumir a página: por isso o suppressHydrationWarning nos links.
const DsNav = () => (
  <nav className="ds-nav" aria-label="Seções do design system">
    <div className="ds-side">
      <input type="search" id="ds-search" aria-label="Buscar no design system" placeholder="Buscar seção ou ícone…" />
      <a href="#topo" suppressHydrationWarning className="ds-top">↑ Início</a>
      {GROUPS.map(([gid, gt, , items]) => <div key={gid} className="ds-nav-g"><p>{gt.toUpperCase()}</p>{items.map((t) => <a key={t} suppressHydrationWarning href={`#${slug(t)}`}>{t}</a>)}</div>)}
    </div>
    <div className="ds-chips">{GROUPS.flatMap(([, , , items]) => items).map((t) => <a key={t} suppressHydrationWarning href={`#${slug(t)}`}>{t}</a>)}</div>
  </nav>
);

// Página interna de conferência visual do DS (PRD §4): reúne os componentes reais do app. Passe o mouse ou foque para ver as micro-interações.
// O mesmo conteúdo também é servido ao vivo, em produção, no endereço longo e secreto (app/ds-<token>): não existe cópia que envelheça.
export function DsPage() {
  const toolKinds = Object.keys(TOOL_ICON_PARTS);
  const agentKinds: AgentKind[] = ['prod', 'prob', 'nec', 'ask', 'ctx'];
  const study = ['LIVRO', 'VIDEO', 'ARTIGO', 'CURSO', 'PODCAST', 'LINK'] as const;
  const events = ['CHECKIN', 'FEEDBACK', 'PROMOCAO', 'MERITO', 'MUDANCA_TIME', 'ENTREGA'] as const;
  return (
    <div className="ds-shell">
    <style>{DS_CSS}</style>
    <DsNav />
    <main className="ds-main">
      <div id="topo" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h1 style={{ margin: 0, fontSize: 64, fontWeight: 800, letterSpacing: '-0.035em' }}>Design System</h1>
        <p style={{ margin: 0, color: 'var(--ink-300)', fontSize: 17, maxWidth: 680 }}>Os componentes reais do Coops, na ordem em que se usam: fundamentos, componentes, ícones e movimento. Passe o mouse ou foque (Tab) para ver as micro-interações.</p>
        <div className="ds-jump">{GROUPS.map(([gid, gt, gd, items]) => <a key={gid} href={`#${gid}`}><span className="ds-kicker">{gt.toUpperCase()}</span><span style={{ fontSize: 14, color: 'var(--ink-300)', lineHeight: 1.4 }}>{gd}</span><span style={{ fontSize: 12, color: 'var(--lilac-300)' }}>{items.length} seções</span></a>)}</div>
      </div>
      <GroupHead id="fundamentos" title="Fundamentos" desc="Cores, tokens e tipografia: a base de tudo." />
      <Sec t="Cores"><div style={row}>{vars('tokens.css').filter(([, v]) => isColor(v)).map(([n, c]) => <div key={n} style={{ width: 120 }}><div style={{ height: 64, borderRadius: 14, background: `var(${n})`, border: '2px solid var(--ink-600)' }} /><span style={label(11, '0')}>{n.slice(2)}<br />{c}</span></div>)}</div></Sec>
      <Sec t="Tokens" d="Lidos de styles/tokens.css e styles/avisos.css."><div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {(['tokens.css', 'avisos.css'] as const).map((f) => { const all = vars(f); const cols = all.filter(([, v]) => isColor(v)), others = all.filter(([, v]) => !isColor(v)); return (
          <div key={f} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}><span style={label(12, '0.1em')}>{f.toUpperCase()}</span>
            <div style={row}>{cols.map(([k, v]) => <div key={k} style={{ width: 150 }}><div style={{ height: 44, borderRadius: 12, background: v, border: '2px solid var(--ink-600)' }} /><span style={label(11, '0')}>{k}<br />{v}</span></div>)}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 8 }}>{others.map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, borderBottom: '1px solid var(--ink-600)', padding: '6px 0' }}><span style={label(11, '0')}>{k}</span><span style={{ ...label(11, '0'), color: 'var(--ink-300)', textAlign: 'right' }}>{v}</span></div>)}</div>
          </div>); })}
        <div style={row}>{[['r-input', 10], ['r-button', 14], ['r-card', 22], ['r-card-lg', 26], ['r-sheet', 32]].map(([n, r]) => <div key={n} style={{ width: 120 }}><div style={{ height: 64, borderRadius: Number(r), background: 'var(--ink-800)', border: '2px solid var(--ink-400)' }} /><span style={label(11, '0')}>{n} · {r}px</span></div>)}</div>
      </div></Sec>
      <Sec t="Pacote do design system" d="Tudo o que mora em components/ds, lido do disco: o que está aqui é o que a plataforma reutiliza."><div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {([['components/ds/icons', 'icons'], ['components/ds', '']] as const).map(([title, sub]) => { const items = pkg(sub); return (
          <div key={title} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><span style={label(12, '0.1em')}>{title.toUpperCase()} · {items.length} ARQUIVOS</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 8 }}>{items.map((i) => <div key={i.file} style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: 12, border: '1.5px solid var(--ink-600)', borderRadius: 'var(--r-14)', background: 'var(--ink-800)' }}><span style={label(12, '0')}>{i.file} · {i.lines} linhas</span><span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-300)' }}>{i.names.join(', ') || '—'}</span></div>)}</div>
          </div>); })}
      </div></Sec>
      <Sec t="Tipografia" d="Schibsted Grotesk para texto; JetBrains Mono para rótulos e números pequenos."><div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: 52, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1 }}>Título 52 · 800</span><span style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.025em' }}>Título de painel 28 · 800</span><span style={{ fontSize: 20, fontWeight: 600 }}>Título de carta 20 · 600</span><span style={{ fontSize: 16 }}>Texto 16, para leitura confortável em cartas e formulários.</span><span style={{ fontSize: 13 }}>Apoio 13</span><span style={{ ...mono, fontSize: 11, letterSpacing: '0.08em' }}>RÓTULO MONO 11 · LETRA ESPAÇADA</span></div></Sec>
      <GroupHead id="componentes" title="Componentes" desc="Controles, cartas, decks, avisos e estados da interface." />
      <Sec t="Botões e controles" d="Button e ButtonLink de components/ds, os mesmos das telas. A aparência mora em styles/button.css: mudou lá, muda aqui e na plataforma."><div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {(Object.keys(BUTTON_VARIANTS) as ButtonVariant[]).map((v) => <div key={v} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><span style={label(11, '0')}>{v} · {BUTTON_VARIANTS[v]}</span>
          <div style={{ ...row, alignItems: 'center', ...(v === 'dark' || v === 'outline' ? { background: 'var(--paper)', borderRadius: 14, padding: 16 } : {}) }}>{(v === 'primary' ? ['md'] as const : BUTTON_SIZES).map((z) => <Button key={z} variant={v} size={z}>{v} {z}</Button>)}</div></div>)}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><span style={label(11, '0')}>ButtonLink, quando o botão leva a outra página · accent com a cor do deck</span><div style={{ ...row, alignItems: 'center' }}><ButtonLink variant="ghost" size="md" href="#componentes">ButtonLink</ButtonLink><ButtonLink variant="accent" color="var(--deck-saude)" size="md" href="#componentes">Cor do deck</ButtonLink></div></div>
        <CloseDemo />
      </div></Sec>
      <Sec t="Seleção e campos" d="FilterPill, RadioPills, Input e TextArea de components/ds, os mesmos das telas. A aparência mora em styles/filter.css e styles/field.css."><div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 560 }}>
        <div style={{ ...row, background: 'var(--paper)', borderRadius: 14, padding: 16 }}>{['Um', 'Dois', 'Três'].map((t, i) => <button key={t} type="button" className="tw-chip" aria-pressed={i === 0} style={chipStyle(i === 0)}>{t}</button>)}</div>
        <FilterDemo />
        <ChoiceDemo />
        {(Object.keys(FIELD_TONES) as FieldTone[]).map((t) => <div key={t} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><span style={label(11, '0')}>{t} · {FIELD_TONES[t]}</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, ...(t === 'card' ? { background: 'var(--deck-skills)', borderRadius: 14, padding: 16 } : {}) }}>
            <Input tone={t} aria-label={`Exemplo de campo ${t}`} placeholder="Campo de texto" />
            <TextArea tone={t} aria-label={`Exemplo de área ${t}`} rows={3} placeholder="Área de texto" />
            {t === 'card' && <TextArea compact aria-label="Exemplo de área compacta" rows={2} placeholder="Área compacta" />}
          </div></div>)}
      </div></Sec>
      <Sec t="Como os detalhes abrem" d="Informação a mais abre na carta em foco, por cima da tela. Nada abre no lugar nem empurra o que está embaixo."><DetailDemo /></Sec>
      <Sec t="Mais informação" d="Ícone ao lado do título de uma área; o balão abre ao clicar, focar ou passar o mouse. Fecha com Esc."><div style={{ ...row, alignItems: 'center' }}><h3 style={{ margin: 0, fontSize: 24, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>Título da área<InfoTip label="Mais informação sobre a área">Texto de apoio curto que explica a área sem ocupar espaço na tela.</InfoTip></h3></div></Sec>
      <Sec t="Peças dos decks" d="Campos, escolhas e linhas de resumo que entram nas cartas dos decks de perguntas."><FormPiecesDemo /></Sec>
      <Sec t="Cabeçalho" d="AppHeader, igual em todas as telas logadas. Aqui é só vitrine: não navega."><HeaderDemo /></Sec>
      <Sec t="Painel que sobe da base" d="BottomSheet: um por vez, com o foco preso dentro dele."><SheetDemo /></Sec>
      <Sec t="Cartas e pilha" d="Carta, pilha, carta encerrada e cartas de criar, com os componentes das telas."><PileDemo /></Sec>
      <Sec t="Cartas do app" d="Cartas reais da Administração, do Hub e do Time, com dados de exemplo."><CardsDemo /><SuggestionDemo /></Sec>
      <Sec t="Banner do deck" d="Ícone animado no hover ou foco do banner; o avatar leva de volta ao perfil."><BannerDemo avatar={{ hairStyle: 'coque', skin: SKINS[4] }} /><BannersDemo /></Sec>
      <Sec t="Deck de perguntas" d="Uma carta por vez; as próximas aparecem atrás e as respondidas saem pela esquerda."><WizardDemo /></Sec>
      <Sec t="Calendário e carta em foco" d="Demos interativas dos componentes reais."><DsDemos /></Sec>
      <Sec t="Avisos" d="Pill agrupado por gravidade, cartas de aviso (bloqueio, atenção, info), ícones, aviso em linha e toast."><AlertsDemo /></Sec>
      <Sec t="Novidades" d="Botão de ícone com contador e carta-link de histórico: clara quando é nova, escura depois de lida. A cor do deck fica só na placa."><NewsDemo /></Sec>
      <Sec t="Ano da pessoa" d="YearTag do hero do perfil: a última conversa e um ícone por tipo de novidade. Os detalhes abrem em carta em foco, como no resto da plataforma, e não em dropdown. A aparência mora em styles/year-tag.css."><YearTagDemo /></Sec>
      <Sec t="Estados vazios" d="Contorno tracejado na cor do deck, com a primeira ação."><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>{(['eventos', 'skills', 'gym', 'jornada'] as const).map((k) => <EmptyDeckCard key={k} kind={k} asManager name="Ana" skillCount={5} href="/ds" />)}<EmptyDeckCard kind="gym" asManager={false} skillCount={5} href="/ds" /><EmptyDeckCard kind="gym" asManager={false} suggestions={2} skillCount={5} href="/ds" /><EmptyDeckCard kind="jornada" asManager={false} skillCount={5} href="/ds" carry="2 cartas ficaram do Q4 2026" /></div><EcoEmptyDemo /></Sec>
      <Sec t="Barra do objetivo" d="Um segmento por atividade: cheio é alcançada, metade é parcial, vazio é não alcançada."><div style={{ background: 'var(--deck-jornada)', borderRadius: 'var(--r-14)', padding: 16, maxWidth: 320 }}><SegBar goal={{ progress: 0, activities: [{ title: '1', signal: '', status: 'ATINGIDA' }, { title: '2', signal: '', status: 'PARCIAL' }, { title: '3', signal: '', status: 'NAO' }] }} /></div></Sec>
      <Sec t="Barras por mês" d="UsageBars: uma série curta de parte e total. A altura toda é o total; traço é sem total, contorno sem preenchimento é zero, listras são o mês em andamento."><div style={{ background: 'var(--lilac-300)', color: 'var(--ink-900)', borderRadius: 'var(--r-14)', padding: 16, maxWidth: 360 }}><UsageBars label="Exemplo de seis meses" bars={[
        { label: 'AGO', n: 0, total: 0, text: 'agosto de 2026: sem registro' }, { label: 'SET', n: 0, total: 4, text: 'setembro de 2026: 0 de 4' }, { label: 'OUT', n: 1, total: 40, text: 'outubro de 2026: 1 de 40' },
        { label: 'NOV', n: 9, total: 19, text: 'novembro de 2026: 9 de 19' }, { label: 'DEZ', n: 20, total: 20, text: 'dezembro de 2026: 20 de 20' }, { label: 'JAN', n: 7, total: 20, now: true, note: 'até hoje', text: 'janeiro de 2027, até hoje: 7 de 20' },
      ]} /></div></Sec>
      <Sec t="Carregamento"><LoaderDemo /></Sec>
      <Sec t="Vídeo" d="VideoPlayer de components/ds, o mesmo da landing: recebe vídeo, capa, ponto de início e cenas. A aparência mora em styles/video.css."><VideoDemo /></Sec>
      <GroupHead id="icones" title="Ícones e avatares" desc="Um ícone animado por deck, tipo e pergunta; o avatar da pessoa." />
      <Sec t="Avatar"><div style={row}>
        {HAIRS.map((h, i) => <Avatar key={h} hairStyle={h} skin={SKINS[i % SKINS.length]} bg={BGS[i % BGS.length]} shirtStyle={SHIRTS[i % SHIRTS.length]} crown={i % 4 === 0} glasses={i % 3 === 0} size={96} label={h} />)}
      </div></Sec>
      <Sec t="Editor de avatar" d="AvatarEditor, a carta de avatar do cadastro e dos seus dados."><AvatarEditorDemo /></Sec>
      <Sec t="Ícones de banner" d="Um por deck: Skills, Brain gym, Jornada, Entregas, Registros e Saúde."><div style={row}>
        {[['skills', 'var(--deck-skills)', <BannerStar key="a" size={56} />], ['brain gym', 'var(--deck-brain)', <BannerBrain key="b" size={56} />], ['jornada', 'var(--deck-jornada)', <BannerJourney key="c" size={56} />], ['entregas', 'var(--deck-agente)', <BannerDelivery key="d" size={56} />], ['eventos', 'var(--lilac-300)', <BannerEvents key="e" size={56} />]].map(([n, bg, ic]) => <Cell key={String(n)} bg={String(bg)} name={String(n)}>{ic}</Cell>)}
        <Cell bg="var(--deck-saude)" name="saúde"><BannerHeart /></Cell>
      </div></Sec>
      <Sec t="Administração · ícones de banner"><div style={row}>{(['admin', 'me', 'lid', 'hab', 'dados', 'usr', 'int', 'pos', 'uso'] as const).map((k) => <Cell key={k} bg="var(--lilac-300)" name={k}><BannerIcon kind={k} bg="var(--lilac-300)" /></Cell>)}</div></Sec>
      <Sec t="Administração · ícones de carta"><div style={row}>{([['projeto', IconBrief], ['deck', IconDeck], ['time', IconUsers], ['liderança', IconRank], ['ciclo', IconCycle], ['mercado', IconBino], ['saúde', IconHeart], ['integração', IconPlug], ['empresa', IconBuild], ['dados', IconBars]] as const).map(([n, I]) => <Cell key={n} bg="var(--lilac-300)" name={n}><I bg="var(--lilac-300)" /></Cell>)}</div></Sec>
      <Sec t="Perfil · ícones dos decks"><div style={row}>{([['saúde', PiSaude], ['eventos', PiEventos], ['skills', PiSkills], ['brain gym', PiBrain], ['jornada', PiJornada], ['entregas', PiEntregas]] as const).map(([n, I]) => <Cell key={n} bg="var(--deck-saude)" name={n}><I /></Cell>)}</div></Sec>
      <Sec t="Saúde · um ícone por pergunta"><div style={row}>{(['saude', 'design', 'produto', 'negocio'] as const).map((k) => <Cell key={k} bg="var(--deck-saude)" name={k}><DimIcon id={k} ink="var(--ink-900)" bg="var(--deck-saude)" /></Cell>)}</div></Sec>
      <Sec t="Brain gym · tipos de estudo"><div style={row}>{study.map((t) => <Cell key={t} bg="var(--deck-brain)" name={t.toLowerCase()}><StudyTypeIcon type={t} /></Cell>)}</div></Sec>
      <Sec t="Deck de registros · tipos de carta"><div style={row}>{events.map((t) => <Cell key={t} bg="var(--lilac-300)" name={t.toLowerCase()}><EventTypeIcon type={t} /></Cell>)}</div></Sec>
      <Sec t="Entregas · carta de entrega"><div style={row}><Cell bg="var(--deck-agente)" name="entrega"><DeliveryCardIcon bg="var(--deck-agente)" /></Cell></div></Sec>
      <Sec t="Jornada · objetivo e foco"><div style={row}>{(['prog', 'goal', 'foco', 'past'] as const).map((k) => <Cell key={k} bg="var(--deck-jornada)" name={k}><JourneyCardIcon kind={k} /></Cell>)}</div></Sec>
      <Sec t="Mesa do time · decks do squad"><div style={row}>{Object.entries(ICP).map(([k, parts]) => <Cell key={k} bg="var(--lilac-300)" name={k}><svg width="56" height="56" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ overflow: 'visible' }}>{parts.map(([c, d], i) => <path key={i} className={c || undefined} d={d} />)}</svg></Cell>)}</div></Sec>
      <Sec t="Ecossistema · decks e tipos de carta" d="Cada deck e cada tipo de carta tem o seu gesto."><div style={row}>{(Object.keys(ECO_ICONS) as EcoIconName[]).map((k) => <Cell key={k} bg="var(--deck-saude)" name={k}><EcoIcon name={k} /></Cell>)}</div></Sec>
      <Sec t="Agente · confere o entendimento"><div style={row}>{agentKinds.map((k) => <Cell key={k} bg="var(--deck-agente)" name={k}><AgentCardIcon kind={k} /></Cell>)}</div></Sec>
      <Sec t="Deck de ferramentas · ícone por tipo"><div style={row}>{toolKinds.map((k) => <Cell key={k} bg="var(--deck-skills)" name={k}><svg width="52" height="52" viewBox="0 0 64 64" fill="none" stroke="var(--ink-900)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ overflow: 'visible' }}>{TOOL_ICON_PARTS[k].map(([c, , d], i) => <path key={i} className={c || undefined} d={d} />)}</svg></Cell>)}</div></Sec>
      <Sec t="Versão clara e escura · ícones"><div style={row}><Cell bg="var(--lilac-300)" name="lua (vai para a escura)"><Lua size={52} /></Cell><Cell bg="var(--lilac-300)" name="sol (vai para a clara)"><Sol size={52} /></Cell></div></Sec>
      <Sec t="Novidades · ícones"><div style={row}><Cell bg="var(--lilac-100)" name="pedido (boia)"><HelpBuoy /></Cell><Cell bg="var(--lilac-300)" name="sino"><NewsBell size={52} /></Cell><Cell bg="var(--lilac-300)" name="sino, vazio"><NewsBell size={52} dashed /></Cell></div></Sec>
      <GroupHead id="movimento" title="Movimento" desc="Como as cartas entram, voam e reagem." />
      <Sec t="Movimento · carta nova" d="Entrada em escada e voo da carta nova (módulo lib/motion/deckMotion). Respeita prefers-reduced-motion."><MotionDemo />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 8, marginTop: 8 }}>{Object.entries(TIMING).map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--ink-600)', padding: '6px 0' }}><span style={label(11, '0')}>{k}</span><span style={{ ...label(11, '0'), color: 'var(--ink-300)' }}>{v}</span></div>)}</div></Sec>
      <Sec t="Catálogo de animações" d="Todos os @keyframes do app, por arquivo de estilo. Os ícones animam ao passar o mouse nas seções acima."><div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>{keyframes.map(([f, ks]) => <div key={f} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><span style={label(12, '0.1em')}>{f.toUpperCase()} · {ks.length}</span><div style={row}>{ks.map((k) => <span key={k} style={{ ...label(11, '0'), border: '1.5px solid var(--ink-600)', borderRadius: 999, padding: '4px 10px' }}>{k}</span>)}</div></div>)}</div></Sec>
    </main>
    <script dangerouslySetInnerHTML={{ __html: DS_JS }} />
    </div>
  );
}
