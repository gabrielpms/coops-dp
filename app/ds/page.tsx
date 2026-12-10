import { DsPage } from './DsPage';

// Página interna de conferência visual do DS (PRD §4): só em desenvolvimento. Em produção, o mesmo conteúdo fica no endereço longo app/ds-<token>.
export default function DS() {
  if (process.env.NODE_ENV === 'production') return null;
  return <DsPage />;
}
