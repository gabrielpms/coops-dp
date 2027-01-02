import { db } from '@/lib/db';
import { fail, isResponse, json, parse } from '@/lib/api/http';
import { travar, TX } from '@/lib/initiativeClose';
import { closedFail, isClosed, NAO_ENCONTRADA, openInitiativeAccess } from '@/lib/initiatives';
import { mimeOf } from '@/lib/material';
import { ALLOWED_MIME, MAX_FILE_BYTES, objectKey, presignUpload, storageConfigured } from '@/lib/storage';
import { dropStaleUploads } from '@/lib/staleUploads';
import { throttled } from '@/lib/throttle';
import { attachmentRequestSchema } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

/** Passo 1: pede permissão de envio. Devolve a URL assinada; o navegador envia o arquivo direto ao bucket. */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const ctx = await openInitiativeAccess(id);
  if (isResponse(ctx)) return ctx;
  if (!storageConfigured()) return fail(503, 'O envio de arquivos ainda não está configurado neste ambiente.');
  if (!ctx.initiative.tableOpenedAt) return fail(409, 'Abra a mesa antes de anexar arquivos.');
  const body = await parse(req, attachmentRequestSchema);
  if (isResponse(body)) return body;
  const mime = mimeOf(body.name, body.mime);
  if (!ALLOWED_MIME.includes(mime)) return fail(400, 'Esse tipo de arquivo não é aceito. Use imagem, PDF, Office, texto ou vídeo.');
  if (body.size > MAX_FILE_BYTES) return fail(400, 'O arquivo passa de 25 MB.');
  const wait = await throttled([['upload', ctx.user.id]]);
  if (wait) return wait;
  await dropStaleUploads(ctx.initiative.projectId);
  const key = objectKey(id, body.name);
  const a = await db.$transaction(async (tx) => {
    const i = await travar(tx, id);
    if (!i) return fail(404, NAO_ENCONTRADA);
    if (isClosed(i)) return closedFail();
    return tx.attachment.create({ data: { initiativeId: id, kind: body.kind, name: body.name, mime, size: body.size, key, uploadedById: ctx.user.id } });
  }, TX);
  if (isResponse(a)) return a;
  return json({ attachment: { id: a.id }, uploadUrl: await presignUpload(key, mime) }, 201);
}
