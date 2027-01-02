import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ProjectProvider } from '@/components/ds/ProjectContext';
import { CurtainGuard } from '@/components/nav/useCoopsRouter';
import { alvoDe, CategoriaClient, ParecerClient, type AnaliseProps } from './AnaliseClient';
import { aplicarH0, EXEMPLOS } from './exemplos';
import { rodadaDe, type Reanalise } from './reanalise';
import { rodou, type Categoria } from './textos';

/** #cheio, #sem-telas, #limite, #reanalise, #encerrada, #usabilidade, #limite-usabilidade… */
const ler = () => { const m = location.hash.slice(1).match(/^(?:(cheio|sem-telas|limite|minimo|reanalise|encerrada)-?)?(prioridades|usabilidade|metricas|estrategia)?$/); return { ex: m?.[1] ?? 'cheio', cat: (m?.[2] ?? null) as Categoria | null }; };
const PROJETO = { id: 'exemplo', name: 'Nimbo Pay', mePersonId: 'exemplo', manager: { name: 'Marina Gestora', isMe: false } };
const USER = { name: 'Joana Reis', email: 'joana@exemplo.com', role: 'IC' as const, avatar: { skin: '#E0B08A', hairStyle: 'longo' as const, shirtStyle: 'blazer' as const, bg: 'var(--deck-skills)' } };

function App() {
  const [rota, setRota] = useState(ler);
  useEffect(() => { const on = () => { setRota(ler()); scrollTo({ top: 0, behavior: 'instant' }); }; addEventListener('hashchange', on); return () => removeEventListener('hashchange', on); }, []);
  const [dados, setDados] = useState(EXEMPLOS);
  const { results, telas, rean } = dados[rota.ex], ex = rota.ex;
  const muda = (f: (d: (typeof EXEMPLOS)[string]) => Partial<(typeof EXEMPLOS)[string]>) => setDados((t) => ({ ...t, [ex]: { ...t[ex], ...f(t[ex]) } }));
  const pontos = (f: (p: Reanalise['pontos']) => void) => muda((t) => { const x = structuredClone(t.rean); f(x.pontos); return { rean: x }; });
  const passa = (de: string[], para: 'REAVALIANDO') => pontos((p) => Object.values(p).forEach((q) => { const x = q.rodadas.at(-1); if (x && de.includes(x.estado)) x.estado = para; }));
  // só no protótipo: no app, salvar e apagar vão para a API, e a resposta chega pelo conector do Claude
  const acoes = {
    alvo: (id: string) => alvoDe(results, telas, id),
    salvar: (id: string, contexto: string) => pontos((p) => { const q = (p[id] ??= { rodadas: [] }), x = q.rodadas.at(-1), nova = { contexto, autor: USER.name, meu: true, quando: new Date().toISOString(), estado: 'SALVO' as const }; if (x && ['SALVO', 'FALHOU'].includes(x.estado)) q.rodadas[q.rodadas.length - 1] = nova; else q.rodadas.push(nova); }),
    apagar: (id: string) => pontos((p) => { p[id].rodadas.pop(); if (!p[id].rodadas.length && !p[id].origem) delete p[id]; }),
    simular: { comecar: () => passa(['SALVO', 'FALHOU'], 'REAVALIANDO'), terminar: () => muda((t) => {
      const quando = new Date().toISOString(); let cur: { results: typeof t.results; rean: Reanalise } = { results: t.results, rean: structuredClone(t.rean) };
      for (const id of Object.keys(cur.rean.pontos)) { const x = rodadaDe(cur.rean, id); if (x?.estado !== 'REAVALIANDO') continue;
        if (id === 'h0' && (ex === 'cheio' || ex === 'limite') && cur.rean.pontos.h0.rodadas.length === 1) { cur = aplicarH0(cur.results, cur.rean, quando); continue; }
        x.estado = 'MANTIDO'; x.resposta = { quando, texto: 'Resposta simulada no protótipo. Aqui o Claude diz o que considerou do contexto e por que ele não muda este ponto.' }; }
      return cur; }) },
  };
  const pre = rota.ex === 'cheio' ? '' : `${rota.ex}-`;
  const props: AnaliseProps = { user: USER, rean, ...acoes, initiative: { id: 'exemplo', product: 'Abertura de conta' }, results, telas, when: '2026-12-28T15:00:00.000Z', model: 'claude (usuário)', hrefs: { mesa: '/mesa', momento: '/momento', parecer: `#${rota.ex}`, de: (k) => `#${pre}${k}` } };
  const cat = rota.cat && rodou(results, rota.cat) ? rota.cat : null; // categoria que não rodou volta para a abertura
  return <ProjectProvider value={PROJETO}>{cat ? <CategoriaClient key={rota.ex + cat} categoria={cat} {...props} /> : <ParecerClient key={rota.ex} {...props} />}</ProjectProvider>;
}
createRoot(document.getElementById('raiz')!).render(<StrictMode><CurtainGuard /><App /></StrictMode>);
