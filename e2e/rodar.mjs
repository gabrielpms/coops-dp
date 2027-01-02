// Roda os roteiros de e2e/ e resume o resultado. Para rodar todos, use o servidor de produção: o de desenvolvimento recompila as
// páginas a toda hora e reinicia por falta de memória no meio. Ele serve para um roteiro por vez.
//   source scripts/ambiente-teste.sh && npx next build && npm run start:teste
// O start:teste segura as conexões paradas por mais tempo que um roteiro inteiro. Com os 5 s de fábrica, o servidor às vezes fecha uma conexão
// no instante em que o roteiro a usa de novo, e ele cai com "ECONNRESET" ou "socket hang up" sem haver defeito.
// Em outro terminal, também depois de carregar scripts/ambiente-teste.sh:
//   node e2e/rodar.mjs                      todos
//   node e2e/rodar.mjs time-flow convites   só esses
// PARTE=2/3 roda só a segunda de três partes, para dividir entre máquinas (é o que o GitHub faz em cada pull request).
// JUNTOS=1 roda um por vez. A saída completa de cada um fica em /tmp/coops-e2e/<nome>.log.
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync, readdirSync, readFileSync } from 'node:fs';
const PASTA = new URL('.', import.meta.url).pathname, SAIDA = '/tmp/coops-e2e';
// Não podem rodar ao lado de outros: eles tiram uma tabela do banco por um instante.
const SOZINHOS = ['aviso-saude', 'novidades'];
// Usam a mesma porta de armazenamento falso: um depois do outro.
const ANEXOS = ['mcp-flow', 'reanalise-mcp', 'parecer-reanalise', 'iniciativas-ic', 'iniciativas-arquivos-mesa', 'iniciativas-acabamento', 'decidir-em-conjunto', 'iniciativa-como-entrega', 'iniciativa-como-entrega-telas', 'editar-excluir-iniciativa', 'editar-excluir-bordas', 'limites-e-acesso', 'conversa-na-lista', 'envio-sem-resposta-amostra', 'acertos-pequenos'];

const existem = readdirSync(PASTA).filter((f) => f.endsWith('.mjs') && f !== 'rodar.mjs').map((f) => f.slice(0, -4));
const pedidos = process.argv.slice(2), parte = /^([1-9]\d*)\/([1-9]\d*)$/.exec(process.env.PARTE ?? '1/1')?.slice(1).map(Number);
if (!parte || parte[0] > parte[1]) { console.error(`PARTE inválida: "${process.env.PARTE}". Use, por exemplo, PARTE=1/3`); process.exit(1); }
const nomes = (pedidos.length ? pedidos : existem).filter((_, i) => i % parte[1] === parte[0] - 1);
const estranhos = pedidos.filter((n) => !existem.includes(n));
if (estranhos.length) { console.error(`Não existe em e2e/: ${estranhos.join(', ')}`); process.exit(1); }
if (!nomes.length) { console.error('Nenhum roteiro para rodar nesta parte.'); process.exit(1); }
mkdirSync(SAIDA, { recursive: true });

const falhas = [];
const roda = (nome) => new Promise((fim) => {
  const inicio = Date.now(), log = createWriteStream(`${SAIDA}/${nome}.log`), filho = spawn(process.execPath, [`${PASTA}${nome}.mjs`], { timeout: 300_000 });
  filho.stdout.pipe(log, { end: false }); filho.stderr.pipe(log, { end: false });
  filho.on('close', (codigo) => {
    const s = Math.round((Date.now() - inicio) / 1000); if (codigo !== 0) falhas.push(nome);
    console.log(`${codigo === 0 ? 'ok   ' : 'FALHA'} ${nome} (${s} s${filho.killed ? ', cortado pelo limite de tempo' : ''})`);
    // No GitHub não dá para abrir o arquivo da saída: mostra o fim dela aqui mesmo.
    log.end(() => { if (codigo !== 0 && process.env.CI) console.log(readFileSync(`${SAIDA}/${nome}.log`, 'utf8').split('\n').slice(-40).join('\n')); fim(); });
  });
});
const fila = nomes.filter((n) => !SOZINHOS.includes(n) && !ANEXOS.includes(n));
const trilha = async () => { while (fila.length) await roda(fila.shift()); };
const anexos = async () => { for (const n of ANEXOS) if (nomes.includes(n)) await roda(n); };
const juntos = Math.max(1, Number(process.env.JUNTOS ?? 3));
if (juntos === 1) { await anexos(); await trilha(); } else await Promise.all([anexos().then(trilha), ...Array.from({ length: juntos - 1 }, trilha)]);
for (const n of SOZINHOS) if (nomes.includes(n)) await roda(n);
console.log(falhas.length ? `\n${falhas.length} de ${nomes.length} falharam: ${falhas.join(', ')}. Veja ${SAIDA}/<nome>.log` : `\nTODOS OS ${nomes.length} PASSARAM`);
process.exit(falhas.length ? 1 : 0);
