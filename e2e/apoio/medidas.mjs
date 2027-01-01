/**
 * O que está pequeno demais ou passa da borda na tela aberta: controle com menos de 44 px, texto com menos de 11 px, botão fora da tela e rolagem lateral.
 * Lê a caixa do elemento, não o desenho, e arredonda, porque a mesma medida pode dar 43,99 em outra máquina.
 * Ficam de fora o que não se vê, link no meio de uma frase, caixa de marcar dentro de um rótulo de 44 px e, nos textos, desenho decorativo (`aria-hidden`).
 * `estreitos` são os seletores aceitos com pelo menos 24 px, com o motivo na especificação de toque-no-celular.
 */
export const pequenos = (p, estreitos = '.bg-blk') => p.evaluate((aceitos) => {
  const visivel = (e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('[inert]') && e.getBoundingClientRect().width > 1;
  const nome = (e) => `${e.tagName.toLowerCase()} "${(e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 40)}"`, achados = new Set();
  for (const e of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=radio], [role=tab], [tabindex="0"]')) {
    if (!visivel(e) || e.matches('.coops-overlay')) continue;
    if (getComputedStyle(e).display === 'inline' && e.parentElement.textContent.trim().length > e.textContent.trim().length + 3) continue;
    const rotulo = e.matches('input') && e.closest('label'), caixa = rotulo || e, min = e.matches(aceitos) ? 24 : 44;
    const area = ['::before', '::after'].map((x) => getComputedStyle(e, x)).filter((c) => c.content !== 'none' && c.position === 'absolute' && c.pointerEvents !== 'none'); // área que um ::after estende
    const w = Math.round(Math.max(caixa.offsetWidth, ...area.map((c) => parseFloat(c.width) || 0))), h = Math.round(Math.max(caixa.offsetHeight, ...area.map((c) => parseFloat(c.height) || 0)));
    if (w < min || h < min) achados.add(`toque ${w}×${h}: ${nome(e)}`);
    const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1) achados.add(`passa da borda (${Math.round(r.left)} a ${Math.round(r.right)}): ${nome(e)}`);
  }
  const textos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = textos.nextNode(); n; n = textos.nextNode()) {
    const e = n.parentElement, fonte = parseFloat(getComputedStyle(e).fontSize);
    if (n.data.trim() && fonte < 11 && !e.closest('script, style, noscript, [aria-hidden=true]') && visivel(e)) achados.add(`texto ${fonte} px: ${nome(e)}`);
  }
  if (document.documentElement.scrollWidth > innerWidth) achados.add(`a tela rola para o lado: ${document.documentElement.scrollWidth} px`);
  return [...achados];
}, estreitos);
