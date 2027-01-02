import type { Prisma } from '@prisma/client';
import { hasScreens, readable, sendable, type RunInput } from './agent/context';
import { withSkipped, type RunState } from './agent/orchestrator';
import { pontosDe, tituloDe } from './agent/reanalysisRules';
import type { Resultados } from './agent/schemas';
import { db } from './db';
import { JA_FINALIZADA, travar, TX } from './initiativeClose';
import { NAO_ENCONTRADA } from './initiatives';
import { isText } from './material';
import type { Estado, Mudanca, Ponto, Reanalise, Rodada, TelaDoMaterial } from './reanalysis';
import { PONTO_INVALIDO } from './validation';

// Os contextos que o time dá a pontos do parecer e o que a reanálise respondeu. Quem chama já conferiu o acesso ao projeto.
// As regras do que muda estão em agent/reanalysisRules.ts; o ciclo pelo Claude, em mcp/reanalysis.ts.

type Tx = Pick<Prisma.TransactionClient, 'agentRun' | 'analysisNote'>;
type Parecer = { id: string; source: string; state: unknown; input: unknown };

/** Depois disto sem resposta, a reanálise é lida como não concluída, e dá para editar ou pedir de novo. */
export const PRAZO_MS = 30 * 60_000;
export const estadoDe = (n: { status: string; startedAt: Date | null }, agora = Date.now()): Estado => (n.status === 'REAVALIANDO' && (!n.startedAt || agora - n.startedAt.getTime() > PRAZO_MS) ? 'FALHOU' : (n.status as Estado));
/** Ainda sem resposta: nem mantido, nem ajustado, nem descartado. */
export const SEM_RESPOSTA = ['SALVO', 'REAVALIANDO'];

/** O parecer que vale: a análise concluída mais recente, pela chave ou pelo conector. */
export const parecerAtual = (initiativeId: string, tx: Pick<Tx, 'agentRun'> = db) => tx.agentRun.findFirst({ where: { initiativeId, status: 'DONE' }, orderBy: { createdAt: 'desc' } });
export const estadoDoParecer = (run: { state: unknown }) => run.state as RunState;
export const resultadosDe = (run: { state: unknown; input: unknown }): Resultados => withSkipped(estadoDoParecer(run).results, run.input as RunInput | null);

export async function reanaliseDe(run: Pick<Parecer, 'id' | 'state'>, userId: string, encerrada: boolean): Promise<Reanalise> {
  const notes = await db.analysisNote.findMany({ where: { runId: run.id }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
  const { results, review = {} } = estadoDoParecer(run), pontos: Record<string, Ponto> = {};
  const ponto = (k: string) => (pontos[k] ??= { rodadas: [], origem: null });
  for (const n of notes) {
    const rodada: Rodada = {
      id: n.id, contexto: n.text, autor: n.authorName, meu: n.authorId === userId, quando: n.createdAt.toISOString(), estado: estadoDe(n),
      resposta: n.answeredAt ? { texto: n.reply ?? '', quando: n.answeredAt.toISOString(), mudou: (n.changes as Mudanca[] | null) ?? [] } : null,
    };
    ponto(n.point).rodadas.push(rodada);
  }
  for (const [k, origem] of Object.entries(review.origens ?? {})) ponto(k).origem = origem;
  // uma nota que mudou e voltou ao valor original não tem "era"
  const score = { usabilidade: results.heuristica?.score, estrategia: results.estrategia?.score } as Record<string, number | undefined>;
  return { runId: run.id, pontos, notas: Object.fromEntries(Object.entries(review.notas ?? {}).filter(([k, n]) => n !== score[k])), conclusoes: review.conclusoes ?? {}, encerrada };
}

/** As telas na ordem em que a análise as numerou (Tela 1, Tela 2…). Nulo quando um arquivo pode ter várias telas: não dá para saber a numeração. */
export async function telasDo(run: Pick<Parecer, 'source' | 'input'>): Promise<TelaDoMaterial[] | null> {
  const input = run.input as RunInput | null;
  if (!input) return null;
  const viaMcp = run.source === 'MCP';
  if (!hasScreens(input, viaMcp ? 'MCP' : 'API')) return [];
  const telas = viaMcp ? readable(input).filter((a) => !isText(a.mime)) : sendable(input).filter((a) => a.material === 'tela' || a.material === 'apresentacao');
  if (telas.some((a) => !a.mime.startsWith('image/'))) return null;
  const naMesa = new Set((await db.attachment.findMany({ where: { id: { in: telas.map((a) => a.id) }, uploaded: true }, select: { id: true } })).map((a) => a.id));
  return telas.map((a) => ({ nome: a.name, src: naMesa.has(a.id) ? `/api/attachments/${a.id}` : null }));
}

// ---------- escrever, editar e apagar o contexto ----------
type Recusa = { ok: false; status: 400 | 403 | 404 | 409; error: string; code?: string };
type Feito = { ok: true; run: Parecer };
const recusa = (status: Recusa['status'], error: string, code?: string): Recusa => ({ ok: false, status, error, code });
export const SEM_PARECER = 'Esta iniciativa ainda não tem parecer.';

/** Trava a iniciativa e entrega o parecer que vale. Encerrar, excluir, outra pessoa escrevendo e a resposta do Claude esperam a vez. */
const comParecer = (initiativeId: string, fazer: (tx: Prisma.TransactionClient, run: Parecer) => Promise<Recusa | null>) => db.$transaction(async (tx): Promise<Recusa | Feito> => {
  const i = await travar(tx, initiativeId);
  if (!i) return recusa(404, NAO_ENCONTRADA);
  if (i.status === 'ENCERRADA') return recusa(409, JA_FINALIZADA, 'CLOSED');
  const run = await parecerAtual(initiativeId, tx);
  if (!run) return recusa(404, SEM_PARECER);
  return (await fazer(tx, run)) ?? { ok: true, run };
}, TX);

const ANTIGO = () => recusa(409, 'Já existe uma análise mais nova desta iniciativa. Atualize a página para ver.', 'OLD_RUN');

export const salvarContexto = (actor: { id: string; name: string }, initiativeId: string, b: { runId: string; point: string; text: string }) => comParecer(initiativeId, async (tx, run) => {
  if (run.id !== b.runId) return ANTIGO();
  const item = pontosDe(estadoDoParecer(run).results).get(b.point);
  if (!item) return recusa(400, PONTO_INVALIDO);
  const aberta = await tx.analysisNote.findFirst({ where: { runId: run.id, point: b.point, status: { in: SEM_RESPOSTA } }, select: { authorId: true, text: true } });
  if (aberta?.authorId === actor.id && aberta.text === b.text) return null; // já gravado: a resposta se perdeu no caminho, e a pessoa tentou de novo
  if (aberta) return recusa(409, 'Este ponto já tem um contexto esperando a reanálise. Atualize a página para ver.', 'OPEN_NOTE');
  await tx.analysisNote.create({ data: { initiativeId, runId: run.id, point: b.point, title: tituloDe(b.point, item), text: b.text, authorId: actor.id, authorName: actor.name } });
  return null;
});

/** O contexto que a pessoa ainda pode mudar: dela, do parecer atual e sem reanálise em andamento nem resposta. */
async function editavel(tx: Tx, run: Parecer, initiativeId: string, noteId: string, userId: string, verbo: 'edita' | 'apaga'): Promise<Recusa | null> {
  const n = await tx.analysisNote.findFirst({ where: { id: noteId, initiativeId } });
  if (!n) return recusa(404, 'Contexto não encontrado. Ele pode ter sido apagado.');
  if (n.authorId !== userId) return recusa(403, `Só quem escreveu ${verbo} o contexto.`);
  if (n.runId !== run.id) return ANTIGO();
  return ['SALVO', 'FALHOU'].includes(estadoDe(n)) ? null : recusa(409, 'A reanálise deste contexto já começou. Atualize a página para ver.', 'ALREADY_SENT');
}
/** Editar uma reanálise não concluída volta o contexto para salvo. */
export const editarContexto = (userId: string, initiativeId: string, noteId: string, text: string) => comParecer(initiativeId, async (tx, run) => {
  const nao = await editavel(tx, run, initiativeId, noteId, userId, 'edita');
  if (!nao) await tx.analysisNote.update({ where: { id: noteId }, data: { text, status: 'SALVO', startedAt: null, requestedById: null } });
  return nao;
});
export const apagarContexto = (userId: string, initiativeId: string, noteId: string) => comParecer(initiativeId, async (tx, run) => {
  const nao = await editavel(tx, run, initiativeId, noteId, userId, 'apaga');
  if (!nao) await tx.analysisNote.delete({ where: { id: noteId } });
  return nao;
});
