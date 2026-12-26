import { db } from '@/lib/db';
import { openSecret } from '@/lib/secret';
import { FRONT_KEYS } from './catalog';

export type Readiness = {
  /** a análise pode rodar: ela usa o Claude de cada pessoa (MCP), então só depende de o dono ter ao menos uma frente ligada, não da chave da Anthropic */
  agent: { ok: boolean; reason: string | null };
  /** o Figma está conectado para importar telas por link */
  figma: { ok: boolean };
  /** quem está vendo é o dono do projeto (só ele mexe em Integrações) */
  isOwner: boolean;
  ownerName: string;
};

/** Estado das integrações do projeto, que são as do dono. Alimenta os avisos nas telas de iniciativas. */
export async function projectReadiness(projectId: string, userId: string): Promise<Readiness> {
  const p = await db.project.findUnique({ where: { id: projectId }, select: { ownerId: true, owner: { select: { name: true, anthropicSkillsOff: true, figmaToken: true } } } });
  const o = p?.owner;
  const reason = o && FRONT_KEYS.every((k) => o.anthropicSkillsOff.includes(k)) ? 'Todas as frentes de análise estão desligadas.' : null;
  return { agent: { ok: !reason, reason }, figma: { ok: !!openSecret(o?.figmaToken) }, isOwner: p?.ownerId === userId, ownerName: o?.name ?? 'o dono do projeto' };
}
