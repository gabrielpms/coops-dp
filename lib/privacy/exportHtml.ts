import type { MyData } from './export';

// O arquivo para ler. Todo texto passa por `esc`, e nenhum endereço vira link: o arquivo abre fora da plataforma e não carrega nem executa nada.

export const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const LABEL: Record<string, string> = {
  email: 'E-mail', posicao: 'Posição', nivel: 'Nível', criadaEm: 'Criada em', atualizadaEm: 'Atualizada em', ultimaTrocaDeSenhaEm: 'Última troca de senha', integracoes: 'Integrações', anthropicLigada: 'Anthropic ligada', skillsDesligadas: 'Skills desligadas', conexoesDoClaude: 'Conexões do Claude',
  ultimoUsoEm: 'Último uso', pedidoDeExclusao: 'Pedido de exclusão', conteudo: 'Conteúdo', criadoPorVoceEm: 'Projeto criado por você em', cartas: 'Seu perfil no projeto', entrouNoTimeEm: 'Entrou no time em', cartaCriadaEm: 'Perfil criado em', saiuEm: 'Saiu do projeto em',
  referencia: 'Referência', cartasDoSquadComoReferencia: 'Cartas do squad em que você é a referência', titulo: 'Título', acordoDaSaudeEm: 'Acordo da saúde em', saude: 'Saúde', saudeNoPeriodo: 'Saúde no período', estrategiaDeDesign: 'Estratégia do time de design', estrategiaDoProduto: 'Estratégia do produto', estrategiaDeNegocio: 'Estratégia de negócio', comentario: 'Comentário',
  porque: 'Por quê', nivelDeHoje: 'Nível de hoje', nivelDaMeta: 'Meta', pratica: 'Prática', decisao: 'Decisão', notasDeSkill: 'Notas de skill', autoavaliacao: 'Autoavaliação', notaDoManager: 'Nota do manager', anotacoes: 'Anotações', concluidoEm: 'Concluído em', sugestoesDeConteudo: 'Sugestões de conteúdo que recebeu', powerUps: 'Power ups', frequencia: 'Frequência', descricao: 'Descrição', situacao: 'Situação',
  registros: 'Registros', registradoPor: 'Registrado por', comentarios: 'Comentários', participouDasIniciativas: 'Iniciativas de que participou', iniciativasQueAbriu: 'Iniciativas que abriu', comentariosEmIniciativas: 'Comentários em iniciativas', contextosParaReanalise: 'Contextos que deu para a reanálise de pontos', ponto: 'Ponto', comentariosEmRegistrosDeOutrasPessoas: 'Seus comentários em registros de outras pessoas', decisoes: 'Decisões', analisesPedidas: 'Análises pedidas',
  cartasCriadasParaOTime: 'Cartas que criou para o time', msg: 'Mensagem', proximo: 'Próximo encontro', radar: 'Radar', retomados: 'Retomado do check-in anterior', pedidos: 'Pedidos', combinados: 'Combinados', de: 'De', para: 'Para', desde: 'Desde', v: 'Notas', note: 'Comentário', title: 'Título', description: 'Descrição', impact: 'Impacto', role: 'Papel', date: 'Data', status: 'Situação', type: 'Tipo', name: 'Nome', why: 'Por quê', activities: 'Atividades', signal: 'Sinal', practice: 'Prática', measure: 'Medida', product: 'Produto', problem: 'Problema', need: 'Necessidade', text: 'Texto', body: 'Texto', negocio: 'Negócio',
};
const VALUE: Record<string, string> = {
  ENTREGUE: 'Entregue', EM_ANDAMENTO: 'Em andamento', PAUSADA: 'Pausada', CURSO: 'Curso', LIVRO: 'Livro', VIDEO: 'Vídeo', ARTIGO: 'Artigo', PODCAST: 'Podcast', LINK: 'Link', MENTORIA: 'Mentoria', PROJETO: 'Projeto', CONTINUADA: 'Continuada', ENCERRADA: 'Encerrada', PEDIDO: 'Pedido', COMBINADO: 'Combinado', CONTINUA: 'Continua', FEITO: 'Feito', NAO_VALE: 'Não vale mais', PENDENTE: 'À espera de resposta', ACEITA: 'Na fila', RECUSADA: 'Agora não', RETIRADA: 'Retirada',
  health: 'Saúde', study: 'Estudos', 'study-suggestion': 'Sugestão de conteúdo', delivery: 'Entregas', powerup: 'Power ups', 'journey:OBJETIVO': 'Objetivo da jornada', 'journey:FOCO': 'Foco da jornada', 'journey:carry': 'Virada do ciclo', 'event:FEEDBACK': 'Feedback', 'event:CHECKIN': 'Check-in', 'event:PROMOCAO': 'Promoção', 'event:MERITO': 'Mérito', 'event:MUDANCA_TIME': 'Mudança de time',
  initiative: 'Nova iniciativa', 'initiative-edit': 'Editar iniciativa', 'initiative-close': 'Finalizar iniciativa', project: 'Projeto', pdata: 'Dados do projeto', udata: 'Dados do usuário', member: 'Nova pessoa', leadership: 'Liderança', category: 'Categoria de skill', position: 'Posição', squad: 'Squad', DESAFIO: 'Desafios', FRENTE: 'Frentes', ESTRATEGIA: 'Estratégia', INDICADOR: 'Indicadores', ALAVANCA: 'Alavancas',
};
/** Campos em que o valor é da plataforma, e não um texto da pessoa. */
const CODED = new Set(['tipo', 'situacao', 'decisao', 'lista', 'estado', 'deck']);
const label = (k: string) => { const t = LABEL[k] ?? k.replace(/([A-Z])/g, (c) => ` ${c.toLowerCase()}`); return t[0].toUpperCase() + t.slice(1); };
const when = (d: Date) => d.toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
const empty = (v: unknown): boolean => v === null || v === undefined || v === '' || (Array.isArray(v) ? !v.length : typeof v === 'object' && !(v instanceof Date) && Object.values(v).every(empty));

function text(v: unknown, k: string): string {
  if (v instanceof Date) return when(v);
  if (typeof v === 'boolean') return v ? 'Sim' : 'Não';
  const s = String(v), d = k !== 'titulo' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return esc(d ? `${d[3]}/${d[2]}/${d[1]}` : CODED.has(k) ? VALUE[s] ?? s : s);
}
/** O que está vazio não aparece. */
function render(v: unknown, k = ''): string {
  if (Array.isArray(v)) return `<ul>${v.filter((x) => !empty(x)).map((x) => `<li>${render(x, k)}</li>`).join('')}</ul>`;
  if (v && typeof v === 'object' && !(v instanceof Date)) return `<dl>${Object.entries(v).filter(([, x]) => !empty(x)).map(([n, x]) => `<dt>${esc(label(n))}</dt><dd>${render(x, n)}</dd>`).join('')}</dl>`;
  return text(v, k);
}

export function toHtml(d: MyData): string {
  const projects = d.projetos.map(({ nome, ...p }) => `<section><h2>${esc(nome)}</h2>${render(withoutAvatar(p))}</section>`).join('');
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Meus dados na Coops</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:46rem;margin:0 auto;padding:1.5rem;overflow-wrap:anywhere;color-scheme:light dark}section{border-top:2px solid;margin-top:2rem}dl{margin:0}dt{font-weight:700;margin-top:.6rem}dd{margin:0 0 0 1rem;white-space:pre-wrap;overflow-wrap:anywhere}ul{margin:0;padding-left:1.2rem;white-space:normal}li{margin:.6rem 0}</style></head>
<body><h1>Meus dados na Coops</h1>
<p>Arquivo gerado em ${when(d.geradoEm)}. Tem o que a plataforma guarda sobre você, em todos os projetos, inclusive os de que você saiu. De outras pessoas, traz só o nome de quem registrou ou comentou. O que você registrou no perfil de outra pessoa é dela e não está aqui.</p>
<section><h2>Conta</h2>${render(withoutAvatar(d.conta))}</section>${projects}</body></html>`;
}

/** As escolhas do avatar são códigos: ficam só no JSON. */
function withoutAvatar(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(withoutAvatar);
  if (v && typeof v === 'object' && !(v instanceof Date)) return Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'avatar').map(([k, x]) => [k, withoutAvatar(x)]));
  return v;
}
