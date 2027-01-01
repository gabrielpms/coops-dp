import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ProjectProvider } from '@/components/ds/ProjectContext';
import { CurtainGuard } from '@/components/nav/useCoopsRouter';
import { CategoriaClient, ParecerClient, type AnaliseProps } from './AnaliseClient';
import { EXEMPLOS } from './exemplos';
import { rodou, type Categoria } from './textos';

/** #cheio, #sem-telas, #limite, #usabilidade, #limite-usabilidade… */
const ler = () => { const m = location.hash.slice(1).match(/^(?:(cheio|sem-telas|limite|minimo)-?)?(prioridades|usabilidade|metricas|estrategia)?$/); return { ex: m?.[1] ?? 'cheio', cat: (m?.[2] ?? null) as Categoria | null }; };
const PROJETO = { id: 'exemplo', name: 'Nimbo Pay', mePersonId: 'exemplo', manager: { name: 'Marina Gestora', isMe: false } };
const USER = { name: 'Joana Reis', email: 'joana@exemplo.com', role: 'IC' as const, avatar: { skin: '#E0B08A', hairStyle: 'longo' as const, shirtStyle: 'blazer' as const, bg: 'var(--deck-skills)' } };

function App() {
  const [rota, setRota] = useState(ler);
  useEffect(() => { const on = () => { setRota(ler()); scrollTo({ top: 0, behavior: 'instant' }); }; addEventListener('hashchange', on); return () => removeEventListener('hashchange', on); }, []);
  const { results, telas } = EXEMPLOS[rota.ex], pre = rota.ex === 'cheio' ? '' : `${rota.ex}-`;
  const props: AnaliseProps = { user: USER, initiative: { id: 'exemplo', product: 'Abertura de conta' }, results, telas, when: '2026-12-28T15:00:00.000Z', model: 'claude (usuário)', hrefs: { mesa: '/mesa', momento: '/momento', parecer: `#${rota.ex}`, de: (k) => `#${pre}${k}` } };
  const cat = rota.cat && rodou(results, rota.cat) ? rota.cat : null; // categoria que não rodou volta para a abertura
  return <ProjectProvider value={PROJETO}>{cat ? <CategoriaClient key={rota.ex + cat} categoria={cat} {...props} /> : <ParecerClient key={rota.ex} {...props} />}</ProjectProvider>;
}
createRoot(document.getElementById('raiz')!).render(<StrictMode><CurtainGuard /><App /></StrictMode>);
