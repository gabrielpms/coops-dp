# QA · Iniciativas 100% operacional

## Entrega A · Rodada 1 · 29/12/2026 · REPROVADO

Um critério falha (3, no painel de análise). O resto passa.

Base: `npm run typecheck`, `npm test` (589 testes) e `npm run build` passam. Testado no commit f2a5d65, com build de produção, banco descartável, armazenamento falso e Figma simulado.
Teste novo: `e2e/iniciativas-arquivos-mesa.mjs` (cerca de 45 s). Só a checagem do critério 3 falha; nenhum erro no console.

| # | Critério | Resultado | Como foi verificado |
|---|---|---|---|
| 1 | TXT, CSV e MD no conector | Passou | Do navegador ao `obter_anexo`, com CSV do Excel em Windows-1252 e MD sem tipo. 105 mil caracteres: cortado em 100 mil, avisado no começo e no fim. Texto com ordens dentro vem em bloco separado, avisado como dado |
| 2 | Imagem de 8 MB | Passou | PNG de mais de 8 MB chega em JPG de até 3 MB, 2.880 × 1.800. Imagem recebida aberta: texto de 16 px legível |
| 3 | Marcas e contagem no painel | **Falhou** | Os seis arquivos não lidos aparecem marcados, com motivo e saída, e o painel diz "6 de 7". Com 22 telas, o conector deixa 2 de fora e o painel não diz nada (problema 1) |
| 4 | Só PPTX ou só PDF de 5 MB | Passou | Passos: rotear, estratégia e consolidar. O parecer explica nas suposições. Análises abertas antes da mudança chegam ao parecer, com ou sem heurística feita |
| 5 | Tela do Figma acima de 3 MB | Passou | Simulado: a pesada vira JPG e abre; a de 9.950 px é pedida em escala 0,8; importar de novo não repete |
| 6 | Caminhos na mesa | Passou | Aparecem depois de "Ver na mesa", mesmo com a gravação lenta. Somem ao mudar a decisão. Tocar abre o deck na carta. Não vão ao Claude |
| 7 | Entregas ligadas | Passou | A resposta da página não traz papel, impacto, descrição nem link. Apagada e de outro projeto não aparecem |
| 8 | Integrações | Passou | Sem chave, sem carta. Com chave antiga, dá para remover, com aviso se faltar conexão. Desligar e religar a heurística vale no conector. IC recebe 403 |
| 9 | Nenhum texto manda cadastrar a chave | Passou | Administração, Integrações, avisos de manager e IC, resposta da rota do motor e busca no código |
| 10 | 390 px e alvos de 44 px | Passou | Mesa, folha de arquivos, painel, Integrações e folha de remover a chave, com nome de arquivo de 120 letras |
| 11 | Captura de 1.440 × 12.000 | Passou | 5 partes em ordem, em tamanho real, com 120 px repetidos (imagens abertas). Falha na terceira parte: avisa e completa sem repetir. 8.000 × 6.000 e 5.120 × 2.880 só diminuem |
| 12 | Quem abre a entrega | Passou | IC: só a própria é link. Manager: as duas. Os links abrem as Entregas certas |

Diff: dentro do escopo, sem mudança em `prisma/schema.prisma`.

### Problemas

1. **Bloqueia** · `dev-frontend` · Ponha 22 telas de até 3 MB na mesa e clique em "Analisar com o meu Claude". Esperado: "2 de 22 arquivos ficam de fora". Obtido: nenhum aviso, embora o briefing diga ao Claude que 2 passam do limite de 20. `unreadBy` só olha tipo e tamanho; a regra dos 20 está em `readable`, em `lib/agent/context.ts`, e precisa ir para um módulo que a tela possa importar (`dev-backend`). A divisão em até 8 partes faz três capturas passarem do limite, e a última parte some sem ninguém saber.
2. **Importante, risco a confirmar com um Claude real** · PM · Foto e tela 5K saem com até 5.000 px de lado. A [documentação](https://platform.claude.com/docs/en/build-with-claude/vision) diz que um pedido com mais de 20 imagens não aceita lado acima de 3.000 px, e que os modelos reduzem tudo a no máximo 2.576 px. Oito telas vistas em três passos já somam 24. Limitar a 2.500 px não perderia nada do que o Claude enxerga.
3. **Importante, limite da especificação** · PM · Captura entre 2.500 e 5.000 px de altura não é dividida, e tela alta do Figma também não. Simulando a redução do Claude, o texto de 16 px de um frame de 1.000 × 9.950 fica com cerca de 4 px, ilegível; numa captura de 1.440 × 4.900, cerca de 8 px.
4. Detalhe · `dev-frontend` · Em 1280 × 844, role até o botão de subir e envie uma captura longa: as partes empurram a folha, e "foi dividida em 5 partes" fica abaixo da área visível.
5. Detalhe · `dev-frontend` · Só com um PPTX, a carta tracejada do parecer diz "não havia telas anexadas", enquanto a suposição diz que o arquivo não foi lido. É do item B4.

### Regressão

`iniciativas-textos-trava`, `iniciativas-flow`, `iniciativas-ic`, `mcp-flow`, `admin-flow`, `ecossistema-flow` e `novidades` passam na primeira execução.

### Não testado

- Claude real pelo conector: se ele resiste às ordens dentro do texto, e o que faz com muitas imagens.
- Figma e armazenamento reais.
- Safari e iPhone: o ajuste da imagem só rodou no Chromium.
- PDF real de várias páginas: só o transporte.
