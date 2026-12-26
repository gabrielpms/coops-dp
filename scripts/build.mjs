// Build de produção: gera o Prisma Client, sincroniza as tabelas (só no deploy de produção da Vercel; as prévias não alteram o banco) e compila o Next.
import { spawnSync } from 'node:child_process';

const run = (cmd, args, env = {}) => spawnSync(cmd, args, { stdio: 'inherit', env: { ...process.env, ...env }, shell: process.platform === 'win32' });

if (run('npx', ['prisma', 'generate']).status !== 0) process.exit(1);

if (process.env.VERCEL_ENV === 'production') {
  // DDL precisa de conexão direta (sem pooler). Sem --accept-data-loss: se algo for destrutivo, o push recusa.
  const direct = process.env.POSTGRES_URL_NON_POOLING ?? process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!direct) {
    console.error('[build] Nenhuma URL de banco encontrada: esta versão não foi publicada.');
    process.exit(1);
  } else {
    const r = run('npx', ['prisma', 'db', 'push', '--skip-generate'], { DATABASE_URL: direct });
    // Sem as tabelas desta versão o login para de funcionar: melhor manter no ar a versão anterior.
    if (r.status !== 0) { console.error('[build] prisma db push falhou: esta versão não foi publicada. Confira o banco e publique de novo.'); process.exit(1); }
    if (run('node', ['scripts/senhas-provisorias.mjs'], { DATABASE_URL: direct }).status !== 0) { console.error('[build] Não deu para atualizar as senhas guardadas: esta versão não foi publicada.'); process.exit(1); }
  }
} else if (process.env.VERCEL) {
  console.log('[build] Build fora de produção na Vercel: o banco não foi alterado.');
}

process.exit(run('npx', ['next', 'build']).status ?? 1);
