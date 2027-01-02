/** Primeira entrada de quem foi cadastrado pela liderança: entra com a senha provisória, cria a própria e chega ao hub. */
export async function primeiraEntrada(p, base, email, provisoria, nova = 'so-da-pessoa-123') {
  await p.goto(base + '/entrar'); await p.waitForLoadState('networkidle');
  await p.fill('#ent-email', email); await p.fill('#ent-senha', provisoria); await p.click('button[type=submit]'); await p.waitForURL('**/nova-senha*');
  await p.waitForLoadState('networkidle'); await p.fill('#ns-senha', nova); await p.click('button[type=submit]'); await p.waitForURL('**/hub');
}

const semRede = new WeakSet(); // navegadores com a rede cortada pelo roteiro
/** O Next adianta a página de um link quando ele entra na tela. Com a rede cortada pelo roteiro não consegue, e registra isso no console: é esperado. Com rede, continua sendo erro. */
export const buscaSemRede = (p, m) => semRede.has(p.context()) && m.text().startsWith('Failed to fetch RSC payload');
function acompanhaRede(ctx) {
  if (ctx.acompanhada) return; ctx.acompanhada = true;
  const original = ctx.setOffline.bind(ctx);
  ctx.setOffline = async (cortada) => {
    if (cortada) semRede.add(ctx);
    await original(cortada);
    if (!cortada) { await Promise.all(ctx.pages().map((p) => p.evaluate(() => 0).catch(() => {}))); semRede.delete(ctx); } // a ida e volta garante que os avisos de antes já chegaram
  };
}

/**
 * Depois de abrir ou recarregar uma página, espera ela responder a cliques. Sem isso, com a máquina ocupada, o primeiro clique se perde.
 * Também acompanha quando o roteiro corta a rede, para `buscaSemRede`.
 */
export function esperaPronta(p) {
  acompanhaRede(p.context());
  for (const m of ['goto', 'reload']) { const original = p[m].bind(p); p[m] = async (...a) => { const r = await original(...a); await p.waitForLoadState('networkidle'); return r; }; }
  return p;
}

/** `true` quando o elemento aparece na tela, `false` se não aparecer no prazo. Para o que depende de uma gravação ou de a tela se atualizar. */
export const aparece = (p, seletor, timeout = 15000) => p.locator(seletor).first().waitFor({ timeout }).then(() => true, () => false);
/** Faz a ação, espera a gravação responder e para o roteiro se ela não tiver o resultado esperado ('ok' ou 'recusa'). */
export async function gravando(p, trecho, acao, esperado = 'ok') {
  const resposta = p.waitForResponse((x) => x.url().includes(trecho) && x.request().method() !== 'GET'); await acao(); const r = await resposta;
  if (r.ok() !== (esperado === 'ok')) throw new Error(`Gravação em ${trecho}: esperava ${esperado}, veio ${r.status()}`);
}
