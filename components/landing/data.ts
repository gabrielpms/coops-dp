import type { AvatarConfig } from '../avatar/Avatar';
import type { WishRole } from '@/lib/validation';

/** Opções da wish list por papel. `nome` é o que a pessoa lê (as mesmas palavras do convite); a chave é o valor gravado. */
export const ROLE_OPTIONS: Record<WishRole, { nome: string; short: string; focus: string[]; pains: string[] }> = {
  'Designer IC': { nome: 'Faço design', short: 'quem faz design', focus: ['Agente de iniciativas', 'Meu perfil e skills', 'Brain gym e estudos', 'Tudo'], pains: ['Entender o problema antes de desenhar', 'Defender decisões de design', 'Saber em que evoluir', 'Feedback que chega tarde', 'Mostrar meu impacto', 'Organizar meus estudos'] },
  'Lead / Manager': { nome: 'Gerencio um time', short: 'lead e manager', focus: ['Gestão do time em cartas', 'Agente de iniciativas', 'Os dois'], pains: ['Acompanhar PDI', 'Feedback e 1:1', 'Saúde do time', 'Amadurecer demandas do squad', 'Onboarding de pessoas', 'Distribuir frentes de trabalho'] },
  'Mentor(a)': { nome: 'Faço mentoria', short: 'quem faz mentoria', focus: ['Registro das conversas', 'Objetivos combinados', 'Brain gym e estudos', 'Tudo'], pains: ['Lembrar o que foi combinado', 'Dar continuidade entre conversas', 'Ajudar a definir objetivos', 'Acompanhar o que a pessoa estuda', 'Perceber a evolução', 'Dar feedback na hora certa'] },
  'Head / Diretor(a)': { nome: 'Head / Diretor(a)', short: 'head e direção', focus: ['Visão de vários times', 'Estratégia e indicadores', 'Desenvolvimento de líderes', 'Tudo'], pains: ['Mostrar impacto do design', 'Padronizar práticas entre squads', 'Planejar skills e headcount', 'Conectar design à estratégia', 'Saúde dos times', 'Desenvolver líderes'] },
  'Produto / Outro': { nome: 'Produto / Outro', short: 'produto e outras áreas', focus: ['Agente de iniciativas', 'Colaborar com designers', 'Entender o processo de design'], pains: ['Demandas chegam mal definidas', 'Alinhar com design mais cedo', 'Saber o momento de cada iniciativa', 'Medir resultado das entregas'] },
};

/** Fundo amarelo do avatar em destaque (o Avatar só aceita cor em hexadecimal). */
export const BG_DESTAQUE = '#F3D36B';
// As cinco pessoas fictícias da página. Elas se repetem entre os blocos.
const base = { bg: '#F2F1EE', facialHair: 'nenhum' };
export const LIA: AvatarConfig = { ...base, skin: '#F2D3BC', hairStyle: 'ondulado', shirtStyle: 'listrada', lashes: true, earrings: true };
export const DAVI: AvatarConfig = { ...base, skin: '#5A3825', hairStyle: 'dreads', shirtStyle: 'preta', facialHair: 'barba' };
export const NINA: AvatarConfig = { ...base, skin: '#8D5A3B', hairStyle: 'blackpower', shirtStyle: 'gola-alta', lashes: true, earrings: true };
export const THEO: AvatarConfig = { ...base, skin: '#FFFFFF', hairStyle: 'topete', shirtStyle: 'camisa', glasses: true };
export const BIA: AvatarConfig = { ...base, skin: '#E0B08A', hairStyle: 'chanel', shirtStyle: 'blazer', lashes: true, glasses: true, glassesShape: 'quadrado' };

export const ICONES = {
  conversa: 'M8 14h48v28H28l-12 10V42H8zM18 26h28M18 34h18',
  habilidade: 'M32 6l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 23l16-2z',
  estudo: 'M12 14h16a4 4 0 0 1 4 4v36a4 4 0 0 0-4-4H12zM52 14H36a4 4 0 0 0-4 4v36a4 4 0 0 1 4-4h16z',
  objetivo: 'M8 54c10 0 10-14 20-14s8-14 18-14M46 26V8l10 5-10 5',
  projeto: 'M32 6c10 8 14 20 10 34H22C18 26 22 14 32 6zM22 40l-8 10h12M42 40l8 10H38M32 19a5 5 0 1 0 0 10a5 5 0 1 0 0-10',
};
