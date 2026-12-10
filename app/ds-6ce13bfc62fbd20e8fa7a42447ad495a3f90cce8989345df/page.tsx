import type { Metadata } from 'next';
import { DsPage } from '../ds/DsPage';

// Design system ao vivo em produção, num endereço longo e aleatório: sempre reflete os tokens e componentes do deploy atual.
// O /ds comum continua só em desenvolvimento. Fora de buscadores (noindex aqui e no cabeçalho do next.config.mjs).
export const metadata: Metadata = { title: 'Coops · Design System', robots: { index: false, follow: false, nocache: true } };

export default DsPage;
