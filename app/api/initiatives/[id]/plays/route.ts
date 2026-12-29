import { db } from '@/lib/db';
import { fail, isResponse, json } from '@/lib/api/http';
import { closedFail, initiativeAccess, isClosed } from '@/lib/initiatives';
import { responseFor, toolById } from '@/lib/tools';

type Ctx = { params: Promise<{ id: string }> };

/** "Jogar uma carta": cria o deck de resposta (uma vez só por ferramenta; jogar de novo reabre o mesmo, com as decisões). */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await initiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const toolId = ((await req.json().catch(() => null)) as { toolId?: unknown } | null)?.toolId;
  const tool = typeof toolId === 'string' ? toolById(toolId) : undefined;
  if (!tool) return fail(400, 'Ferramenta desconhecida.');
  const find = () => db.toolPlay.findUnique({ where: { initiativeId_toolId: { initiativeId: id, toolId: tool.id } } });
  const existing = await find();
  if (existing) return json({ play: { id: existing.id } });
  if (isClosed(ctx.initiative)) return closedFail(); // o deck já jogado continua abrindo para leitura
  try {
    const play = await db.toolPlay.create({ data: { initiativeId: id, toolId: tool.id, cards: { create: responseFor(tool, ctx.initiative.product).map((c, position) => ({ ...c, position })) } } });
    return json({ play: { id: play.id } }, 201);
  } catch (e) {
    // P2002: outra pessoa jogou a mesma ferramenta neste instante; vale o deck dela
    const theirs = (e as { code?: string } | null)?.code === 'P2002' ? await find() : null;
    if (!theirs) throw e;
    return json({ play: { id: theirs.id } });
  }
}
