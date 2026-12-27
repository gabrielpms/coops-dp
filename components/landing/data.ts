import type { AvatarConfig } from '../avatar/avatarSvg';
import type { Expressao } from '../avatar/expressoes';
import type { WishRole } from '@/lib/validation';

/** Opções da wish list por papel. `nome` é o que a pessoa lê (as mesmas palavras do convite); a chave é o valor gravado. */
export const ROLE_OPTIONS: Record<WishRole, { nome: string; short: string; focus: string[]; pains: string[] }> = {
  'Designer IC': { nome: 'Faço design', short: 'quem faz design', focus: ['Agente de iniciativas', 'Meu perfil e skills', 'Brain gym e estudos', 'Tudo'], pains: ['Entender o problema antes de desenhar', 'Defender decisões de design', 'Saber em que evoluir', 'Feedback que chega tarde', 'Mostrar meu impacto', 'Organizar meus estudos'] },
  'Lead / Manager': { nome: 'Gerencio um time', short: 'lead e manager', focus: ['Gestão do time em cartas', 'Agente de iniciativas', 'Os dois'], pains: ['Acompanhar PDI', 'Feedback e 1:1', 'Saúde do time', 'Amadurecer demandas do squad', 'Onboarding de pessoas', 'Distribuir frentes de trabalho'] },
  'Mentor(a)': { nome: 'Faço mentoria', short: 'quem faz mentoria', focus: ['Registro das conversas', 'Objetivos combinados', 'Brain gym e estudos', 'Tudo'], pains: ['Lembrar o que foi combinado', 'Dar continuidade entre conversas', 'Ajudar a definir objetivos', 'Acompanhar o que a pessoa estuda', 'Perceber a evolução', 'Dar feedback na hora certa'] },
  'Head / Diretor(a)': { nome: 'Head / Diretor(a)', short: 'head e direção', focus: ['Visão de vários times', 'Estratégia e indicadores', 'Desenvolvimento de líderes', 'Tudo'], pains: ['Mostrar impacto do design', 'Padronizar práticas entre squads', 'Planejar skills e headcount', 'Conectar design à estratégia', 'Saúde dos times', 'Desenvolver líderes'] },
  'Produto / Outro': { nome: 'Produto / Outro', short: 'produto e outras áreas', focus: ['Agente de iniciativas', 'Colaborar com designers', 'Entender o processo de design'], pains: ['Demandas chegam mal definidas', 'Alinhar com design mais cedo', 'Saber o momento de cada iniciativa', 'Medir resultado das entregas'] },
};

/** Uma pessoa fictícia da página: o avatar do produto, o jeito dela em repouso e a cor que a acompanha em todos os blocos. */
export type Gente = { nome: string; faz: string; cor: `var(--${string})`; quem: AvatarConfig; jeito: Expressao };
export const LIA: Gente = { nome: 'Lia', faz: 'faz design', cor: 'var(--deck-jornada)', quem: { skin: '#F2D3BC', hairStyle: 'ondulado', shirtStyle: 'listrada', lashes: true, earrings: true },
  jeito: { giro: 5, sobE: -0.9, sobD: -0.9, larg: 3.6, cima: 2.2, baixo: 2.2, olhar: [0.45, -0.25] } }; // curiosa
export const DAVI: Gente = { nome: 'Davi', faz: 'faz design', cor: 'var(--deck-saude)', quem: { skin: '#5A3825', hairStyle: 'dreads', shirtStyle: 'preta', facialHair: 'barba' },
  jeito: { giro: -5, larg: 4.8, cima: 0.9, baixo: 4.7, sobE: -0.4, sobD: -0.4, olhar: [0.25, 0.05] } }; // riso aberto
export const NINA: Gente = { nome: 'Nina', faz: 'gerencia o time', cor: 'var(--deck-skills)', quem: { skin: '#8D5A3B', hairStyle: 'blackpower', shirtStyle: 'gola-alta', lashes: true, earrings: true },
  jeito: { giro: -1.5, larg: 4.6, cima: 2.7, baixo: 2.7, torta: 0.7, sobD: -0.8, olhar: [0, 0] } }; // segura
export const THEO: Gente = { nome: 'Theo', faz: 'faz design', cor: 'var(--deck-agente)', quem: { skin: '#FFFFFF', hairStyle: 'topete', shirtStyle: 'camisa', glasses: true },
  jeito: { giro: 4, larg: 3.8, cima: 1.1, baixo: 1.1, torta: 1.5, sobE: 0.3, sobD: -1.7, olhar: [-0.5, -0.35] } }; // intrigado
export const BIA: Gente = { nome: 'Bia', faz: 'faz mentoria', cor: 'var(--deck-brain)', quem: { skin: '#E0B08A', hairStyle: 'chanel', shirtStyle: 'blazer', lashes: true, glasses: true, glassesShape: 'quadrado' },
  jeito: { giro: -6, larg: 4.4, cima: 3, baixo: 3, ang: 6, sobE: -0.3, sobD: -0.3, olhar: [-0.4, 0.1] } }; // acolhedora
/** As cinco, na ordem em que aparecem lado a lado. A do meio é a maior. */
export const TIME: Gente[] = [LIA, DAVI, NINA, THEO, BIA];
export const MEIO = 2;
/** Quem, no time da página, faz o que a pessoa disse que faz. */
export const PESSOA_DO_PAPEL: Record<WishRole, Gente> = { 'Designer IC': LIA, 'Lead / Manager': NINA, 'Mentor(a)': BIA, 'Head / Diretor(a)': THEO, 'Produto / Outro': DAVI };
