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

## Entrega A · Rodada 2 · 29/12/2026 · REPROVADO

Todos os critérios testados passam. Reprova por uma regressão de texto, de uma linha (problema 1).

Base, no commit 7f9f305: `npm run typecheck`, `npm test` (616 testes) e `npm run build` passam. Build de produção, banco descartável, armazenamento e Figma simulados.

| # | Critério | Resultado | Como foi verificado |
|---|---|---|---|
| 3 | Marcas e contagem no painel | Passou | Seis arquivos marcados com motivo e saída; "6 de 7" no painel |
| 5 | Tela do Figma acima de 3 MB | Passou | Vira JPG e abre. Acima de 2.500 px, é pedida menor (escalas 0,25 e 0,45). A comprida é avisada, e só ela |
| 11 | 1.440 × 12.000 em partes | Passou | 5 partes em ordem, com 120 px repetidos. Falha no meio avisa e completa sem repetir |
| 12 | Quem vê a entrega | Passou | IC: só a própria, também na resposta da página. Manager: uma carta com três nomes, cada um leva às Entregas certas |
| 13 | 22 telas | Passou | "2 de 22", com os mesmos nomes do briefing |
| 14 | 1.440 × 4.900 e 12.000 legíveis | Passou | Partes de 1.440 px de largura e até 2.500 de altura, que não encolhem em 2.576. Olhei a de 4.900: texto de 16 px legível, também reduzida a 1.568 |

Os critérios 1, 2, 4, 6 a 10 rodaram de novo no roteiro e seguem passando. Os achados 1 a 5 da rodada 1 estão resolvidos, menos a posição do aviso de envio (achado 4), que foi corrigida no código e não medi de novo.

### Problemas

1. **Bloqueia, regressão** · `dev-frontend` · Com 19 arquivos na mesa, importe do Figma um link com mais telas do que cabem. Esperado, como na `main`: "(o limite é de 20 arquivos por mesa; o resto ficou de fora)". Obtido: "(o limite é de ${CLAUDE_MAX_FILES} arquivos por mesa…". Em `MesaClient.tsx`, `importFigma`, o trecho está entre aspas simples dentro da crase. `iniciativas-arquivos-mesa` cobre e só falha nisto.

## Entrega B · Rodada 1 · 29/12/2026 · APROVADO

Teste novo: `e2e/iniciativas-acabamento.mjs` (68 s), com apoio em `e2e/apoio/iniciativas.mjs`.

| # | Resultado | Como foi verificado |
|---|---|---|
| B1 | Passou | Link de 200 letras e palavra de 150 em produto, problema, necessidade, dúvida, carta, link, nome de arquivo, parecer, nota e encerramento: 12 telas e folhas, 1.280 e 390 px, imagens olhadas |
| B2 | Passou | Só com Tab, Enter e Esc: abrir, decidir as três, sair. 25 Tab e 25 Shift+Tab sem sair do deck, do parecer, de Entregas e do Ecossistema. O foco volta |
| B3 | Passou | 34 entradas inválidas em 10 rotas: todas recusadas, em português. 11 links também pela tela |
| B4 | Passou | Desligada com tela anexada e sem tela: cada uma com seu motivo |
| B5 | Passou | IC e manager: bloqueada, o que fazer, sem o pedido |
| B6 | Passou | "os 3 arquivos dela"; cancelar não muda nada; confirmar apaga; sem arquivo, sai direto |
| B7 | Passou | Carta e dúvida: fechar, recarregar, recarregar no meio da digitação, erro. Salvar e enviar limpam. Segunda conta no mesmo navegador não vê nada |
| B8 | Passou | Parecer das 22h30 de Brasília, navegador em São Paulo e em Tóquio: dia certo, console limpo |
| B9 | Passou | 10 pedidos simultâneos de duas pessoas, 5 ferramentas, PostgreSQL real: mesmo deck, 3 cartas, nenhum 500 |
| B10 | Passou | Um concluído e um pendente: a lista conta 1 |
| B11 | Passou | Mesa e conversa sem a linha; deck de perguntas com ela. Três endereços inexistentes em português, com "Ir para o hub" |
| B12 | Passou | Parecer, Entregas e Ecossistema em 1.280 e 390 px, medido em quatro alturas; Eventos, olhado. Jornada, Skills e Brain Gym usam a mesma regra e não foram abertas com texto longo |
| B13 | Passou | Banner, filtros, "Aberta por" e contagem igual à da mesa (sem contar envio pendente) |
| B14 | Passou | Nota não salva some ao sair. Encerrada no meio da conversa mostra "Ir para a mesa", e lá reabre. Carta aberta não inclina. A inclinação só foi medida em 1.280 px |
| B15 | Passou | Finalizar no meio: 409 `CLOSED`, nada no banco nem no armazenamento. 40 corridas com atrasos variados: sempre todas as telas ou nenhuma |

### Problemas

1. **Importante, já existe na `main`** · `dev-frontend` · Passe o mouse sobre uma carta da lista de iniciativas, a carta da iniciativa no momento ou "Ver na mesa da iniciativa". O texto fica lilás claro sobre lilás ou branco (contraste perto de 1,4) e quase some. `a:hover` em `styles/base.css` vence a cor de `.ds-card` e do botão. Vale para carta ou botão que é link na plataforma toda.
2. **Importante, fora do texto de B7** · PM decidir, `dev-frontend` · Escreva o aprendizado em "Finalizar iniciativa", feche com Esc e abra de novo: o texto sumiu. Fazia parte do achado 14; a especificação cobriu carta e dúvida.
3. Detalhe, já existe na `main` · `dev-frontend` · Em 390 px, no fim do deck, a faixa de baixo cobre 12 px do botão "Fechar e continuar depois". Continua clicável.
4. Detalhe · `dev-backend` · As páginas de iniciativa e projeto inexistentes respondem 200, e não 404, embora a tela esteja certa.

### Ponta a ponta

Criar, conferir, montar a mesa, anexar, analisar, parecer, deck, finalizar e reabrir, só pela tela (o Claude foi simulado no conector): completo como IC e como manager, em 1.280 e 390 px, sem rolagem lateral nem erro no console.

### Os 18 achados do teste exploratório

| # | Situação |
|---|---|
| 1, 3, 7 | Resolvidos na entrega 1; `iniciativas-textos-trava` passa |
| 2, 4, 5 | Resolvidos na Entrega A |
| 6, 8, 10, 11, 12, 13, 15, 16, 17, 18 | Resolvidos na Entrega B |
| 14 | Resolvido em parte: falta o aprendizado do encerramento |
| 9 | Aberto, da iniciativa "Fechar o ciclo" |

### Regressão

Os 28 roteiros rodaram. Só `iniciativas-arquivos-mesa` falha, no problema 1 da Entrega A. `novidades` falhou porque esperava cartas de 260 px; B13 as leva a 340, no padrão, e atualizei o roteiro. Ajustei também `rodar.mjs`, para o novo roteiro não disputar a porta do armazenamento falso.

### Não testado

- Claude, Figma e armazenamento reais; Safari e celular físico; leitor de tela.
- PDF real de várias páginas: só o transporte.

## Correções depois da rodada final · 29/12/2026 (conferidas pelo PM)

- **Problema 1 (bloqueava):** a mensagem do Figma voltou a dizer "20 arquivos". `iniciativas-arquivos-mesa` passa inteiro, que era a condição para aprovar a Entrega A.
- **Problema 2:** carta e botão que são links mantêm a cor ao passar o mouse, medido na lista e em "Ver na mesa da iniciativa". A regra está em `styles/base.css` e vale para a plataforma toda.
- **Problema 3:** "Fechar e continuar depois" não fica mais sob a faixa do deck, medido em 390 px.
- **Problema 4:** resolvido em "Fechar o ciclo", cujo deck de finalizar guarda o rascunho.
- **Problema 5:** fica aberto. A tela está certa; só o código da resposta é 200.

Tipos, testes e build passam. Passaram também `iniciativas-acabamento`, `iniciativas-textos-trava`, `iniciativas-flow`, `iniciativas-ic`, `person-flow`, `ecossistema-flow` e `landing-flow`.
