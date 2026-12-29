import type { ReactNode } from 'react';
import { SummaryRow } from '../wizard/parts';

const A = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 700, textDecoration: 'underline' }}>{children}</a>;

/** Passo a passo de onde achar cada credencial. Vive dentro do deck de cadastro de cada integração, como a primeira carta. */
export const GUIDES = {
  figma: {
    title: 'Onde achar o token do Figma',
    why: 'É o que permite colar um link do Figma na iniciativa e importar as telas para a análise. É opcional: sem ele, dá para subir PNG ou PDF.',
    steps: [
      <>No Figma, clique no seu avatar (canto superior esquerdo) e abra <b>Settings</b>.</>,
      <>Na aba <b>Security</b>, vá em <b>Personal access tokens</b> e clique em <b>Generate new token</b>.</>,
      <>Dê o nome <b>Coops</b>, escolha a validade e marque só a leitura: <b>File content › Read-only</b>. Copie o token (começa com <code>figd_</code>; o Figma só mostra uma vez).</>,
    ],
  },
} as const;

/** Passos de onde achar a credencial: ficam na mesma carta do campo, um por linha, no padrão das cartas de resumo. */
export function GuideSteps({ guide }: { guide: keyof typeof GUIDES }) {
  const g = GUIDES[guide];
  return <>{g.steps.map((t, i) => <SummaryRow key={i} k={`PASSO ${i + 1}`} v={t} />)}</>;
}
