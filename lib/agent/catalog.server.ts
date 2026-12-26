import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { ENGINE_SKILLS, type SkillStatus, type StoredSkills } from './catalog';
import type { SkillReference } from './references';

/** Os `.md` de `references/`, em ordem alfabética. A pasta é opcional. */
async function readReferences(dir: string): Promise<SkillReference[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch((e: NodeJS.ErrnoException) => { if (e.code === 'ENOENT') return []; throw e; });
  const names = entries.filter((e) => e.isFile() && e.name.endsWith('.md')).map((e) => e.name).sort();
  return Promise.all(names.map(async (name) => ({ name, content: await readFile(path.join(dir, name), 'utf8') })));
}

/** SKILL.md e referências versionados no repositório, com o hash do conjunto (para saber se a skill enviada ficou desatualizada). */
export async function readSkill(dir: string): Promise<{ content: string; references: SkillReference[]; hash: string }> {
  const root = path.join(process.cwd(), 'skills', dir);
  const [content, references] = await Promise.all([readFile(path.join(root, 'SKILL.md'), 'utf8'), readReferences(path.join(root, 'references'))]);
  // sem referências, o hash é só o do SKILL.md, como antes: quem já enviou a skill não precisa reenviar
  const signed = references.length ? JSON.stringify([content, ...references.map((r) => [r.name, r.content])]) : content;
  return { content, references, hash: createHash('sha256').update(signed).digest('hex').slice(0, 16) };
}

export async function skillStatuses(stored: StoredSkills | null | undefined, off: readonly string[] = []) {
  return Promise.all(ENGINE_SKILLS.map(async (s) => {
    const cur = await readSkill(s.dir).catch(() => null);
    const st = stored?.[s.key];
    const status: SkillStatus = !st ? 'PENDENTE' : cur && cur.hash !== st.hash ? 'DESATUALIZADA' : 'ENVIADA';
    return { key: s.key, title: s.title, sub: s.sub, status, uploadedAt: st?.uploadedAt ?? null, enabled: !off.includes(s.key) };
  }));
}
