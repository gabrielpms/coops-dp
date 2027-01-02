// Reanálise de um ponto do parecer: os tipos que o servidor devolve e a tela lê. Sem banco aqui, para o cliente poder importar.
// O contrato está em docs/iniciativas/resultados-da-analise/especificacao.md ("Contrato").

export const CONTEXT_MAX = 1000;
/** Chave do ponto: a letra da lista e a posição nela, no parecer a que pertence. p = prioridades, h = achados, m = pontos de métrica, e = gaps. */
export const POINT_KEY = /^[phme]\d{1,2}$/;
export type Categoria = 'prioridades' | 'usabilidade' | 'metricas' | 'estrategia';
export const CATEGORIA_DE: Record<string, Categoria> = { p: 'prioridades', h: 'usabilidade', m: 'metricas', e: 'estrategia' };

/** FALHOU não fica no banco: é uma reanálise que começou e passou do prazo sem resposta. */
export type Estado = 'SALVO' | 'REAVALIANDO' | 'MANTIDO' | 'AJUSTADO' | 'DESCARTADO' | 'FALHOU';
/** `agora` só vem nos campos curtos; nos longos, o texto novo já está na carta. */
export type Mudanca = { campo: string; antes: string; agora?: string };
export type Rodada = {
  id: string; contexto: string; autor: string; /** quem está lendo escreveu */ meu: boolean; /** ISO */ quando: string; estado: Estado;
  resposta: { texto: string; quando: string; mudou: Mudanca[] } | null;
};
export type Ponto = { rodadas: Rodada[]; /** mudou por causa de outro ponto: `de` é a chave dele */ origem: { de: string; texto: string; mudou: Mudanca[] } | null };
export type Reanalise = {
  runId: string;
  pontos: Record<string, Ponto>;
  /** nota da análise original, quando a reanálise mudou */ notas: Partial<Record<Categoria, number>>;
  /** conclusão de antes e o ponto que a mudou */ conclusoes: Partial<Record<Categoria, { antes: string; de: string }>>;
  /** iniciativa encerrada: só leitura */ encerrada: boolean;
};
/** Tela do material, na ordem em que a análise numerou. `src` nulo: a imagem saiu da mesa. */
export type TelaDoMaterial = { nome: string; src: string | null };
