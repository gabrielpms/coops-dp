import { ButtonLink } from '@/components/ds/Button';
import { mono } from '@/components/ds/tokens';
import { plural } from '@/lib/format';

export type EmptyDeckKind = 'eventos' | 'skills' | 'gym' | 'jornada';

const ICONS: Record<EmptyDeckKind, string[]> = {
  eventos: ['M10 14h44v40H10z', 'M10 24h44M22 8v10M42 8v10'],
  skills: ['M32 6l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 23l16-2z'],
  gym: ['M12 14h16a4 4 0 0 1 4 4v36a4 4 0 0 0-4-4H12zM52 14H36a4 4 0 0 0-4 4v36a4 4 0 0 1 4-4h16z'],
  jornada: ['M8 54c10 0 10-14 20-14s8-14 18-14', 'M46 26V8l10 5-10 5'],
};

/** Estado vazio de um deck (Coops16): mesmo formato e cor do deck, em contorno tracejado, com a primeira ação. */
export function EmptyDeckCard({ kind, asManager, skillCount, href, carry, name = 'A pessoa', suggestions = 0 }: { kind: EmptyDeckKind; asManager: boolean; skillCount: number; href: string; /** jornada: "2 cartas ficaram do Q4 2026"; vira o título, e a ação passa a ser decidir o que continua */ carry?: string | null; /** primeiro nome de quem é o deck, nos textos para o manager */ name?: string; /** brain gym: sugestões à espera da própria pessoa; viram o título, e a ação passa a ser vê-las */ suggestions?: number }) {
  const m = asManager;
  const base = {
    eventos: { label: 'REGISTROS', color: 'var(--lilac-300)', tint: 'color-mix(in srgb, var(--lilac-300) 6%, transparent)', title: m ? 'Nenhum check-in ainda' : 'Nenhum registro ainda', hint: m ? 'Registre o primeiro check-in. Feedbacks e entregas também moram aqui.' : 'Adicione feedbacks recebidos e entregas de destaque. Check-ins vêm do manager.', cta: m ? '+ Primeiro check-in' : '+ Feedback ou entrega' },
    skills: { label: 'SKILLS', color: 'var(--deck-skills)', tint: 'rgba(243,211,107,0.06)', title: 'Skills ainda sem nota', hint: m ? `${skillCount} ${plural(skillCount, 'skill', 'skills')} do projeto esperando sua avaliação.` : `Faça sua autoavaliação ${plural(skillCount, 'na skill', `nas ${skillCount} skills`)} do projeto.`, cta: m ? 'Avaliar skills' : 'Fazer autoavaliação' },
    gym: { label: 'BRAIN GYM', color: 'var(--deck-brain)', tint: 'rgba(245,169,214,0.06)', title: 'Nada em estudo', hint: m ? `Indique um livro, curso ou vídeo. ${name} escolhe se entra no deck.` : 'Livros, vídeos, artigos e cursos, com o progresso de cada um.', cta: m ? 'Sugerir conteúdo' : '+ Primeiro estudo' },
    jornada: { label: 'JORNADA', color: 'var(--deck-jornada)', tint: 'rgba(255,138,91,0.06)', title: 'Sem objetivo no ciclo', hint: m ? 'Defina com a pessoa o objetivo, os sinais e o foco do ciclo.' : 'Escreva aonde você quer chegar no ciclo. O check-in é um bom momento para alinhar.', cta: 'Definir objetivo' },
  }[kind];
  const pending = kind === 'jornada' && !!carry;
  const d = pending ? { ...base, title: carry, hint: 'Escolha o que continua neste ciclo e o que se encerra.', cta: 'Decidir o que continua' }
    : kind === 'gym' && suggestions > 0 ? { ...base, title: suggestions === 1 ? 'Uma sugestão espera você' : `${suggestions} sugestões esperam você`, hint: 'Veja o que foi sugerido e escolha o que entra no deck.', cta: plural(suggestions, 'Ver sugestão', 'Ver sugestões') } : base;
  return (
    <article className="coops-card" aria-label={`Deck de ${d.label.toLowerCase()} vazio`} style={{ minHeight: 360, boxSizing: 'border-box', borderRadius: 'var(--r-22)', background: d.tint, border: `2px dashed ${d.color}`, padding: 'var(--sp-20)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-12)' }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', ...mono, fontSize: 'var(--fs-11)', letterSpacing: '0.06em', color: d.color }}><span>{d.label}</span><span>{pending ? '0 NO CICLO' : '0 CARTAS'}</span></span>
      <span style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 120 }}>
        <svg width="84" height="84" viewBox="0 0 64 64" fill="none" stroke={d.color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 3" aria-hidden="true">{ICONS[kind].map((p) => <path key={p} d={p} />)}</svg>
      </span>
      <span style={{ fontSize: 'var(--fs-20)', fontWeight: 700, lineHeight: 1.2 }}>{d.title}</span>
      <span style={{ fontSize: 'var(--fs-14)', lineHeight: 1.45, color: 'var(--ink-300)' }}>{d.hint}</span>
      <ButtonLink variant="accent" color={d.color} size="compact" href={href}>{d.cta}</ButtonLink>
    </article>
  );
}
