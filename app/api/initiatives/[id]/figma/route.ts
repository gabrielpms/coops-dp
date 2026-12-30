import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { closedFail, NAO_ENCONTRADA, openInitiativeAccess } from '@/lib/initiatives';
import { figmaImportSchema } from '@/lib/validation';
import { CLAUDE_MAX_FILES } from '@/lib/material';
import { MAX_FRAMES, listFrames, parseFigmaUrl, renderFrames } from '@/lib/figma';
import { objectKey, putObject, removeObject, safeName, storageConfigured } from '@/lib/storage';
import { openSecret } from '@/lib/secret';
import { throttled } from '@/lib/throttle';

export const maxDuration = 120;
type Ctx = { params: Promise<{ id: string }> };

/** Importa as telas de um link do Figma como anexos da carta (PNG, ou JPG quando o PNG passa de 3 MB): daí em diante seguem o mesmo caminho dos arquivos enviados à mão. */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  if (!storageConfigured()) return fail(503, 'O envio de arquivos ainda não está configurado neste ambiente.');
  if (!ctx.initiative.tableOpenedAt) return fail(409, 'Abra a mesa antes de anexar arquivos.');
  const body = await parse(req, figmaImportSchema);
  if (isResponse(body)) return body;
  const link = parseFigmaUrl(body.url);
  if (!link) return fail(400, 'Esse não parece um link do Figma (figma.com/design/…).');
  const project = await db.project.findUnique({ where: { id: ctx.initiative.projectId }, select: { owner: { select: { figmaToken: true } } } });
  const token = openSecret(project?.owner.figmaToken);
  if (!token) return fail(409, 'O Figma ainda não está conectado. Quem é dono do projeto cadastra o token em Administração › Integrações.');

  const existing = await db.attachment.findMany({ where: { initiativeId: id, uploaded: true }, select: { kind: true, name: true } });
  const room = CLAUDE_MAX_FILES - existing.length;
  if (room <= 0) return fail(400, `A mesa já tem ${CLAUDE_MAX_FILES} arquivos, que é o máximo que o agente lê. Remova algum para importar.`);

  const wait = await throttled([['figma', ctx.initiative.projectId]]);
  if (wait) return wait;
  const frames = await listFrames(token, link);
  if (!frames.ok) return fail(frames.status === 403 || frames.status === 404 ? 422 : 502, frames.message);
  if (!frames.data.length) return fail(422, 'Não encontrei telas nesse link. Cole o link de um arquivo, página ou frame que tenha frames.');
  const names = new Set(existing.filter((a) => a.kind === body.kind).map((a) => a.name));
  const fileName = (n: string, ext: 'png' | 'jpg') => `${safeName(n).replace(/\.+$/, '') || 'tela'}.${ext}`;
  const fresh = frames.data.filter((f) => !names.has(fileName(f.name, 'png')) && !names.has(fileName(f.name, 'jpg')));
  if (!fresh.length) return json({ imported: 0, skipped: frames.data.length, total: frames.data.length, truncated: false, tall: [] });
  const take = fresh.slice(0, Math.min(MAX_FRAMES, room));

  const imgs = await renderFrames(token, link.fileKey, take);
  if (!imgs.ok) return fail(imgs.status === 403 || imgs.status === 404 ? 422 : 502, imgs.message);
  if (!imgs.data.length) return fail(502, 'O Figma não conseguiu gerar as imagens dessas telas. Tente de novo.');

  const tall: string[] = []; // compridas que entraram menores: a tela orienta a exportar e anexar pela mesa, que divide
  const saved: { initiativeId: string; kind: string; name: string; mime: string; size: number; key: string; uploaded: true; uploadedById: string }[] = [];
  for (const img of imgs.data) {
    const name = fileName(img.name, img.mime === 'image/jpeg' ? 'jpg' : 'png');
    const key = objectKey(id, name);
    try {
      await putObject(key, img.mime, img.bytes);
      saved.push({ initiativeId: id, kind: body.kind, name, mime: img.mime, size: img.bytes.byteLength, key, uploaded: true, uploadedById: ctx.user.id });
      if (img.tall) tall.push(img.name);
    } catch { await removeObject(key).catch(() => {}); }
  }
  if (!saved.length) return fail(502, 'Não deu para guardar as telas. Tente de novo.');
  // A importação leva tempo, e alguém pode finalizar no meio. A gravação condicional segura a iniciativa até as telas entrarem: ou entram todas antes de finalizar, ou nenhuma.
  const discard = () => Promise.all(saved.map((a) => removeObject(a.key).catch(() => {})));
  let open: boolean;
  try {
    open = await db.$transaction(async (tx) => {
      const held = await tx.initiative.updateMany({ where: { id, status: 'ABERTA' }, data: { updatedAt: new Date() } });
      if (held.count) await tx.attachment.createMany({ data: saved });
      return held.count > 0;
    });
  } catch (e) {
    console.error('[figma] telas não gravadas', e);
    await discard();
    return fail(502, 'Não deu para guardar as telas. Tente de novo.');
  }
  if (!open) { // finalizada ou excluída no meio
    await discard();
    return (await db.initiative.findUnique({ where: { id }, select: { id: true } })) ? closedFail() : fail(404, NAO_ENCONTRADA);
  }
  return json({ imported: saved.length, skipped: frames.data.length - fresh.length, total: frames.data.length, truncated: fresh.length > take.length, tall }, 201);
}
