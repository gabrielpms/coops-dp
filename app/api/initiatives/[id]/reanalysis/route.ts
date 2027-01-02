import { fail, isResponse, json, parse } from '@/lib/api/http';
import { initiativeAccess, isClosed, openInitiativeAccess } from '@/lib/initiatives';
import { parecerAtual, reanaliseDe, resultadosDe, salvarContexto, SEM_PARECER } from '@/lib/reanalysisData';
import { analysisNoteSchema } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

/** O parecer atual e o que o time disse sobre os pontos dele. Vale também na encerrada. */
export async function GET(_: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await initiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  for (let run = await parecerAtual(id); run;) {
    const review = await reanaliseDe(run, ctx.user.id, isClosed(ctx.initiative)), agora = await parecerAtual(id);
    // a resposta do Claude entrou entre as duas leituras: lê de novo, para a tela não parar de consultar com o resultado antigo
    if (agora?.id === run.id && agora.updatedAt.getTime() === run.updatedAt.getTime()) return json({ review, results: resultadosDe(run) });
    run = agora;
  }
  return fail(404, SEM_PARECER);
}

/** Dá contexto a um ponto. Um por vez: o próximo entra depois da resposta. */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, analysisNoteSchema);
  if (isResponse(body)) return body;
  const r = await salvarContexto(ctx.user, id, body);
  return r.ok ? json({ review: await reanaliseDe(r.run, ctx.user.id, false) }, 201) : fail(r.status, r.error, { code: r.code });
}
