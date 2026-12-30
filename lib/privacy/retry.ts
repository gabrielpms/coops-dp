const DEADLOCK = '40P01';
/** O banco desfez a transação inteira porque duas esperavam uma pela outra (P2034 no Prisma, 40P01 no PostgreSQL). */
export const isDeadlock = (e: unknown) => {
  const x = e as { code?: string; meta?: { code?: string }; message?: string } | null;
  return x?.code === 'P2034' || (x?.code === 'P2010' && x.meta?.code === DEADLOCK) || !!x?.message?.includes(DEADLOCK) || !!x?.message?.includes('deadlock detected');
};

/** Repete uma transação que o banco desfez por impasse. Só serve para o que não tem efeito fora do banco. */
export async function again<T>(run: () => Promise<T>, tries = 4): Promise<T> {
  for (let k = 1; ; k++) {
    try { return await run(); } catch (e) {
      if (k >= tries || !isDeadlock(e)) throw e;
      await new Promise((r) => setTimeout(r, 40 * k + Math.random() * 60));
    }
  }
}
