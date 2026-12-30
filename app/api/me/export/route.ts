import { fail, isResponse, requireUser } from '@/lib/api/http';
import { loadMyData } from '@/lib/privacy/export';
import { toHtml } from '@/lib/privacy/exportHtml';

// Baixar meus dados: sempre os da própria sessão. Não há como pedir os de outra pessoa.
export async function GET(req: Request) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const format = new URL(req.url).searchParams.get('formato') ?? 'html';
  if (format !== 'html' && format !== 'json') return fail(400, 'Escolha o arquivo para ler ou o JSON.');
  const data = await loadMyData(u.id);
  return new Response(format === 'json' ? JSON.stringify(data, null, 2) : toHtml(data), {
    headers: {
      'Content-Type': `${format === 'json' ? 'application/json' : 'text/html'}; charset=utf-8`,
      'Content-Disposition': `attachment; filename="coops-meus-dados-${data.geradoEm.toISOString().slice(0, 10)}.${format}"`,
      'Cache-Control': 'no-store',
    },
  });
}
