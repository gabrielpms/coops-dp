// Reanálise de pontos do parecer pela rota e pelo conector, sem tela: contexto → pedido → resposta → leitura, com recusas, permissões, prazo e gente ao mesmo tempo.
//   source scripts/ambiente-teste.sh && npx next dev -p 3000      e, em outro terminal com o mesmo ambiente:      node e2e/reanalise-mcp.mjs
import { analisa, comMesa, conector, confere, db, dona, joana, mcp, pessoa, em, poe, R, roda, teo } from './apoio/iniciativas.mjs';

const P = { ...R,
  rotear: { ...R.rotear, suposicoes: [] },
  heuristica: { ...R.heuristica, achados: [{ tela: 'Tela 1', titulo: 'Campos demais', severidade: 'CRITICO', descricao: 'Doze campos.', recomendacao: 'Tirar campos.' }, { tela: 'Tela 1', titulo: 'Erro genérico', severidade: 'MEDIO', descricao: 'Não diz o que fazer.' }] },
  consolidar: { ...R.consolidar, scoreUsabilidade: 58, prioridades: [{ item: 'Decidir os campos', tipo: 'DECISAO', frentes: ['heuristica'], impacto: 'ALTO', esforco: 'MEDIO', tela: 'Tela 1' }] },
};
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const parecer = async (nome) => { const x = await comMesa(nome); await poe(x, 'cadastro.png', 'image/png', PNG); await analisa(x.id, { resultados: P }); return { ...x, r: `${x.i}/reanalysis`, run: (await joana.api('GET', `${x.i}/reanalysis`)).d.review.runId }; };
const da = (quem, x, point, text = 'Os campos são exigência legal.') => quem.api('POST', x.r, { runId: x.run, point, text });
const le = async (x, quem = joana) => (await quem.api('GET', x.r)).d;
const estado = async (x, ponto) => (await le(x)).review.pontos[ponto]?.rodadas.at(-1)?.estado;
const pega = (x, fala = mcp) => fala('obter_reanalise', { iniciativaId: x.id });
const envia = (x, pontos, mais = {}, fala = mcp) => fala('enviar_reanalise', { iniciativaId: x.id, resultado: { pontos, ...mais } });
const resp = (texto, ponto, decisao, mais = {}) => ({ ponto, rodada: texto.match(new RegExp(`"chave": "${ponto}",[\\s\\S]*?"rodada": "(\\w+)"`))?.[1], decisao, motivo: `Motivo de ${ponto}.`, ...mais });
const ajuste = (texto, mais) => resp(texto, 'h0', 'AJUSTADO', { novo: { severidade: 'ALTO', recomendacao: 'Explicar cada campo.' }, ...mais });
const passaram = (min) => db.analysisNote.updateMany({ where: { status: 'REAVALIANDO' }, data: { startedAt: new Date(Date.now() - min * 60_000) } });

await roda({
  ciclo: async () => {
    const x = await parecer('Reanálise: o ciclo');
    confere('parecer novo começa sem reanálise', JSON.stringify((await le(x)).review.pontos), '{}');
    confere('sem contexto, o conector diz que não há o que fazer', (await pega(x)).texto, /Não há ponto com contexto novo/);
    confere('IC dá contexto', (await da(joana, x, 'h0')).status, 201); confere('manager também', (await da(dona, x, 'h1', 'O texto já foi trocado.')).status, 201);
    const p = (await pega(x)).texto;
    confere('o pedido traz os 2 pontos, as regras, o arquivo e o contexto', /REANÁLISE DE 2 PONTOS/.test(p) && p.includes('não apaga um problema de uso') && /Tela 1 · id \S+/.test(p) && p.includes('exigência legal'));
    confere('a tela vê que começou', await estado(x, 'h0'), 'REAVALIANDO'); confere('pedir de novo devolve o mesmo', (await pega(x)).texto === p);
    const antes = JSON.stringify(await le(x));
    const ruim = await envia(x, [ajuste(p, { novo: { severidade: 'URGENTE' } })]);
    confere('resposta inválida é recusada com a lista', ruim.erro && /severidade/.test(ruim.texto) && /falta a resposta de: h1/.test(ruim.texto)); confere('e nada muda', JSON.stringify(await le(x)) === antes);
    const r = await envia(x, [ajuste(p), resp(p, 'h1', 'DESCARTADO')], { outros: [{ ponto: 'p0', de: 'h0', motivo: 'A lista está fechada.', novo: { tipo: 'CORRECAO' } }], scoreUsabilidade: 66, conclusoes: [{ categoria: 'usabilidade', de: 'h0', texto: 'Dá para usar, com esforço.' }] });
    confere('resposta aceita', r.texto, /1 ajustado, 1 descartado/);
    const { review, results } = await le(x), h0 = review.pontos.h0.rodadas[0];
    confere('ajustado, com o antes e o agora', h0.resposta.mudou.map((m) => [m.campo, m.antes, m.agora ?? '-'].join(':')).join(' | '), 'Gravidade:crítica:alta | Recomendação:Tirar campos.:-');
    confere('descartado continua no parecer', review.pontos.h1.rodadas[0].estado === 'DESCARTADO' && results.heuristica.achados.length === 2);
    confere('o efeito aparece na prioridade, com a origem', review.pontos.p0.origem.de === 'h0' && results.consolidar.prioridades[0].tipo === 'CORRECAO');
    confere('nota e conclusão de antes', [results.heuristica.score, review.notas.usabilidade, review.conclusoes.usabilidade.antes, review.conclusoes.usabilidade.de].join(' | '), '66 | 58 | Formulário longo. | h0');
    confere('discordar de novo abre outra rodada', (await da(joana, x, 'h0', 'Ainda acho grave.')).d.review.pontos.h0.rodadas.length, 2);
    confere('o pedido traz a rodada anterior', (await pega(x)).texto.includes('Motivo de h0.'));
    // analisar de novo
    await mcp('obter_briefing', { iniciativaId: x.id, recomecar: true });
    confere('enquanto a análise nova não termina, vale o parecer de antes', (await le(x)).review.runId, x.run);
    const b = (await mcp('obter_briefing', { iniciativaId: x.id })).texto; confere('a análise nova leva os contextos e as decisões', b.includes('PARECERES ANTERIORES') && b.includes('O texto já foi trocado.') && b.includes('o ponto foi descartado'));
    await analisa(x.id, { resultados: P }); const novo = await le(x);
    confere('o parecer novo começa sem reanálise', novo.review.runId !== x.run && !Object.keys(novo.review.pontos).length && novo.results.heuristica.score === 58);
    confere('contexto no parecer antigo é recusado', (await da(joana, x, 'h1')).d.code, 'OLD_RUN');
  },
  acesso: async () => {
    const x = await parecer('Reanálise: acesso'), fora = await pessoa('Rui Fora', em('rui')), falaFora = await conector(fora);
    const id = (await da(joana, x, 'h0')).d.review.pontos.h0.rodadas[0].id, nota = `${x.r}/${id}`;
    confere('quem está fora do projeto recebe 404 em tudo', (await Promise.all([fora.api('GET', x.r), da(fora, x, 'h1'), fora.api('PATCH', nota, { text: 'a' }), fora.api('DELETE', nota)])).map((r) => r.status).join(), '404,404,404,404');
    confere('e é recusado no conector', (await pega(x, falaFora)).erro && (await envia(x, [], {}, falaFora)).erro);
    confere('manager não edita nem apaga o de outra pessoa', [(await dona.api('PATCH', nota, { text: 'a' })).status, (await dona.api('DELETE', nota)).status].join(), '403,403');
    confere('texto vazio, longo e ponto inválido: 400', (await Promise.all([da(teo, x, 'h1', ' '), da(teo, x, 'h1', 'x'.repeat(1001)), da(teo, x, 'h9'), da(teo, x, 'z0')])).map((r) => r.status).join(), '400,400,400,400');
    await dona.api('POST', `${x.i}/close`, { outcome: 'ENTREGUE', note: '', participants: [], delivery: '', result: 'CEDO' });
    confere('encerrada: lê', (await le(x)).review.encerrada); confere('e não escreve', [(await da(teo, x, 'h1')).status, (await joana.api('PATCH', nota, { text: 'a' })).status, (await joana.api('DELETE', nota)).status].join(), '409,409,409');
    confere('nem pelo conector', (await pega(x)).erro && (await envia(x, [])).erro);
    const meus = await (await joana.ctx.request.get(new URL('/api/me/export', process.env.BASE ?? 'http://localhost:3000').href)).text();
    confere('o contexto vai na cópia dos dados de quem escreveu', meus.includes('Os campos são exigência legal.') && meus.includes('Contextos que deu para a reanálise'));
  },
  prazo: async () => {
    const x = await parecer('Reanálise: prazo'), nota = `${x.r}/${(await da(joana, x, 'h0')).d.review.pontos.h0.rodadas[0].id}`, antigo = (await pega(x)).texto;
    confere('em andamento não edita', (await joana.api('PATCH', nota, { text: 'a' })).d.code, 'ALREADY_SENT');
    await passaram(31); confere('passou do prazo: não concluída', await estado(x, 'h0'), 'FALHOU');
    confere('editar volta a salvo', (await joana.api('PATCH', nota, { text: 'Texto novo.' })).d.review.pontos.h0.rodadas[0].estado, 'SALVO');
    confere('a resposta do texto antigo não entra', (await envia(x, [ajuste(antigo)])).erro);
    const novo = (await pega(x)).texto; confere('nem depois de pedir de novo', (await envia(x, [ajuste(antigo)])).texto, /contexto de agora/);
    await passaram(45); confere('a resposta atrasada do texto de agora vale', (await envia(x, [ajuste(novo)])).erro, false); confere('e aparece', await estado(x, 'h0'), 'AJUSTADO');
  },
  juntos: async () => {
    const x = await parecer('Reanálise: ao mesmo tempo');
    confere('duas pessoas no mesmo ponto: uma entra', (await Promise.all([da(joana, x, 'h0'), da(teo, x, 'h0')])).map((r) => r.status).sort().join(), '201,409');
    const p = (await pega(x)).texto, falaTeo = await conector(teo);
    const [a, b, c] = await Promise.all([envia(x, [ajuste(p)]), envia(x, [resp(p, 'h0', 'DESCARTADO')], {}, falaTeo), da(teo, x, 'h1', 'Outro contexto.')]);
    confere('duas respostas ao mesmo tempo: uma entra', [a.erro, b.erro].filter(Boolean).length, 1); confere('e o contexto novo não se perde', c.status === 201 && (await estado(x, 'h1')) === 'SALVO');
    const { review, results } = await le(x); confere('o parecer é o da resposta que entrou', results.heuristica.achados[0].severidade, review.pontos.h0.rodadas[0].estado === 'AJUSTADO' ? 'ALTO' : 'CRITICO');
    await dona.api('DELETE', `/api/initiatives/${x.id}`); confere('excluir a iniciativa leva os contextos', await db.analysisNote.count({ where: { initiativeId: x.id } }), 0);
  },
});
