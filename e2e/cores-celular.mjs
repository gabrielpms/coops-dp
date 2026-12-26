// Com o modo escuro automático do Android ligado, as cores da Coops não mudam.
// Cobre o Chrome (o mesmo motor). O Samsung Internet tem um filtro próprio: só dá para conferir em um aparelho.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE ?? 'http://localhost:3000';
const b = await chromium.launch();
const errors = [];
const foto = async (caminho, escuro) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: escuro ? 'dark' : 'light', reducedMotion: 'reduce' })).newPage();
  if (escuro) await (await p.context().newCDPSession(p)).send('Emulation.setAutoDarkModeOverride', { enabled: true });
  await p.goto(BASE + caminho); await p.waitForTimeout(800);
  if (!(await p.locator('meta[name=color-scheme][content="light dark"]').count())) errors.push(`${caminho}: falta o meta color-scheme`);
  const png = await p.screenshot(); await p.context().close();
  return png;
};
for (const caminho of ['/', '/entrar', '/cadastro']) {
  const [claro, escuro] = await Promise.all([foto(caminho, false), foto(caminho, true)]);
  const igual = claro.equals(escuro);
  console.log(igual ? 'ok   ' : 'FALHA', caminho);
  if (!igual) errors.push(`${caminho}: as cores mudam com o modo escuro automático`);
}
await b.close();
console.log('ERROS:', errors.join('\n') || 'nenhum');
process.exit(errors.length ? 1 : 0);
