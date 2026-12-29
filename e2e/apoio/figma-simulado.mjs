/**
 * Troca o Figma por um servidor local, no processo da plataforma: a API do Figma tem endereço fixo e exige um token real.
 * Uso, ao subir o servidor de teste:  FIGMA_PORT=3298 NODE_OPTIONS="--import ./e2e/apoio/figma-simulado.mjs" npx next start -p 3000
 * O roteiro (iniciativas-arquivos-mesa) sobe o Figma falso nessa porta, com a mesma variável FIGMA_PORT.
 */
const original = globalThis.fetch;
if (process.env.FIGMA_PORT) globalThis.fetch = (url, opcoes) => {
  const alvo = String(url?.url ?? url);
  return alvo.startsWith('https://api.figma.com/') ? original(alvo.replace('https://api.figma.com', `http://127.0.0.1:${process.env.FIGMA_PORT}`), opcoes) : original(url, opcoes);
};
