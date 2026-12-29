import { z } from 'zod';
import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { openInitiativeAccess } from '@/lib/initiatives';
import { agentReply } from '@/lib/agentStub';

type Ctx = { params: Promise<{ id: string; doubtId: string }> };
const schema = z.object({ text: z.string('Escreva sua resposta.').trim().min(1, 'Escreva sua resposta.').max(2000, 'A resposta pode ter até 2.000 caracteres.') });

/** A pessoa explica; o agente responde na hora (resposta fixa) e a dúvida volta a ficar aberta até a confirmação. Valem todas as explicações, em ordem. */
export async function POST(req: Request, { params }: Ctx) {
  const { id, doubtId } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  const body = await parse(req, schema);
  if (isResponse(body)) return body;
  const doubt = await db.agentDoubt.findFirst({ where: { id: doubtId, initiativeId: id }, include: { messages: { where: { role: 'USER' }, orderBy: { createdAt: 'asc' } } } });
  if (!doubt) return fail(404, 'Dúvida não encontrada');
  const reply = agentReply([...doubt.messages.map((m) => m.text), body.text]);
  const at = Date.now(); // horários explícitos: a resposta do agente sempre vem depois da fala da pessoa
  await db.$transaction([
    db.agentMessage.create({ data: { doubtId, role: 'USER', text: body.text, createdAt: new Date(at) } }),
    db.agentMessage.create({ data: { doubtId, role: 'AGENT', text: reply, createdAt: new Date(at + 1) } }),
    db.agentDoubt.update({ where: { id: doubtId }, data: { resolved: false, summary: null } }),
    db.initiative.update({ where: { id }, data: { tableOpenedAt: null } }),
  ]);
  return json({ reply });
}
