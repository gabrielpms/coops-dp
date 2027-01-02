import { InlineNotice } from '@/components/ds/InlineNotice';
import { plural } from '@/lib/format';

/** Quantos pontos têm contexto salvo e ainda não foram pedidos ao Claude. */
export const AvisoEsperando = ({ n, onPedir }: { n: number; onPedir: () => void }) => <InlineNotice severity="info" role="status" action={{ label: 'Pedir a reanálise', onClick: onPedir }}>{n} {plural(n, 'ponto com contexto espera', 'pontos com contexto esperam')} a reanálise.</InlineNotice>;
