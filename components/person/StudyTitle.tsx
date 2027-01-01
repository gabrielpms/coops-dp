import { CardTitle } from '@/components/ds/Card';

/** Título da carta de conteúdo ou de sugestão, em até 4 linhas. O "›" anda junto da última palavra, para nunca sobrar sozinho; palavra muito longa pode quebrar. */
export function StudyTitle({ children }: { children: string }) {
  const words = children.split(' '), last = words.pop() ?? '';
  return (
    <CardTitle lines={4}>
      {words.length > 0 && `${words.join(' ')} `}
      <span style={last.length > 18 ? undefined : { whiteSpace: 'nowrap' }}>{last}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></span>
    </CardTitle>
  );
}
