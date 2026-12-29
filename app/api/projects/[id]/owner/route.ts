import { db } from '@/lib/db';
import { fail, isResponse, json, parse, requireUser } from '@/lib/api/http';
import { transferProject } from '@/lib/privacy/owner';
import { confirmPassword } from '@/lib/privacy/password';
import { accessibleWhere } from '@/lib/projects';
import { ownerSchema } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

// Passar o projeto adiante: só quem é dono, para outro manager ativo do projeto.
export async function POST(req: Request, { params }: Ctx) {
  const u = await requireUser();
  if (isResponse(u)) return u;
  const { id } = await params;
  const project = await db.project.findFirst({ where: { id, ...accessibleWhere(u.id) }, select: { ownerId: true } });
  if (!project) return fail(404, 'Projeto não encontrado');
  if (project.ownerId !== u.id) return fail(403, 'Só quem é dono do projeto passa ele adiante.');
  const b = await parse(req, ownerSchema);
  if (isResponse(b)) return b;
  const wrong = await confirmPassword(u, b.currentPassword, 'passar o projeto adiante');
  if (wrong) return wrong;
  const no = await transferProject(u, id, b.userId);
  return no ? fail(no.status, no.message) : json({ ok: true });
}
