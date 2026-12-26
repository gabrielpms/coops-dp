// Roda no build de produção, depois de `prisma db push`. Apaga as senhas que ficavam guardadas para consulta (User.accessPassword).
// Quem ainda usa a senha recebida cria a sua no próximo acesso; quem já trocou segue com a dela. Rodar de novo não muda nada.
import { createDecipheriv, createHash, scryptSync, timingSafeEqual } from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();
const key = createHash('sha256').update(`coops-access-password:${process.env.SESSION_SECRET ?? ''}`).digest();
const open = (sealed) => {
  try {
    const [iv, tag, enc] = sealed.split('.').map((s) => Buffer.from(s, 'base64'));
    const d = createDecipheriv('aes-256-gcm', key, iv); d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
  } catch { return null; }
};
const matches = (password, stored) => {
  const [alg, salt, hash] = (stored ?? '').split('$');
  if (alg !== 'scrypt' || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  return expected.length === 64 && timingSafeEqual(scryptSync(password, Buffer.from(salt, 'base64'), 64), expected);
};

const users = await db.user.findMany({ where: { accessPassword: { not: null } }, select: { id: true, accessPassword: true, passwordHash: true } });
let provisional = 0;
for (const u of users) {
  const plain = open(u.accessPassword);
  const still = plain === null || matches(plain, u.passwordHash); // sem conseguir ler, trata como provisória
  // só grava se a senha não mudou neste meio-tempo; se mudou, o próximo build resolve
  const r = await db.user.updateMany({ where: { id: u.id, accessPassword: u.accessPassword, passwordHash: u.passwordHash }, data: { managedLogin: true, passwordProvisional: still, accessPassword: null } });
  if (r.count && still) provisional++;
}
console.log(`[senhas] ${users.length} senhas guardadas apagadas; ${provisional} contas criam a própria senha no próximo acesso.`);
await db.$disconnect();
