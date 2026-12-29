# QA: Fechar o ciclo

## Rodada 1 · 29/12/2026 · **APROVADO**

Build de produção (`npx next build` e `next start`), PostgreSQL descartável, Playwright em 1280 px e 390 px. Todos os critérios passaram. Há detalhes, que não reprovam.

**Base:** `npm run typecheck` sem erros, `npm test` com 545 testes passando, `npx next build` completo.

**Roteiro novo:** `e2e/fechar-o-ciclo.mjs`, com 213 conferências pela tela, pela API e no banco. `e2e/rodar.mjs` o encontra; leva 107 s. Aceita só uma parte: `node e2e/fechar-o-ciclo.mjs C2 E10`.

### Critérios · Check-in

| | Resultado | Como foi verificado |
|---|---|---|
| C1 | Passou | Tela: data, pedido, dois combinados em "Continua" e o item do próximo encontro sem opções |
| C2 | Passou | Tela e banco: listas do novo check-in, três resultados, bloco antes de PEDIDOS. O check-in anterior não muda |
| C3 | Passou | Tela: o pedido volta com a data do primeiro check-in |
| C4 | Passou | Tela e banco: sem mexer na carta, tudo passa, antes do que é novo. Clique duplo registra um só |
| C5 | Passou | Tela: "CONTINUAM · 1", sem remover, some ao marcar "Feito", resumo "2 · 1 continua, 1 novo" |
| C6 | Passou | Tela: sem anterior, anterior sem nada a retomar, e só itens do próximo encontro |
| C7 | Passou | Tela, com check-in anterior: arquivar o último atualiza a retomada sem recarregar; registrar parte do anterior; com todos arquivados, abre no tema |
| C8 | Passou | Tela: fechar e reabrir, recarregar, e check-in novo de outra manager no meio |
| C9 | Passou | Tela: aviso, itens atuais, textos mantidos, nada gravado; depois registra. API: dois registros simultâneos dão 201 e 409; item inexistente ou repetido dá 400 |
| C10 | Passou | Erro 500 e rede desligada no navegador |
| C11 | Passou | Com a carta de retomada, pelos marcadores. Sem ela, `eventos-flow` e a checagem do título |
| C12 | Passou | Tela da própria pessoa; API: própria 403, outro IC 403, outro projeto 404, sem sessão 401 |
| C13 | Passou | Check-ins sem os campos novos, inclusive com `data` vazio. Os outros quatro tipos abrem e gravam como antes |
| C14 | Passou | 390 px, 10 itens de 300 caracteres: nenhuma carta corta, alvos de 44 px, setas e Tab, foco visível, ✓ na opção marcada |

### Critérios · Encerramento

| | Resultado | Como foi verificado |
|---|---|---|
| E1 | Passou | Tela: iniciativa de Ana, finalizada por Bruno |
| E2 | Passou | Tela e banco: uma entrega para cada, com nome, data, iniciativa e impacto |
| E3 | Passou | Caixa de Novidades: só Ana recebe, e o toque abre as Entregas dela |
| E4 | Passou | Tela: editar, confirmar, cancelar, erro, sem conexão e tirar. Some de Entregas (sem recarregar), Registros, perfil e caixa. API: manager e colega 403, outro projeto 404, sem sessão 401 |
| E5 | Passou | Tela, banco e API com participantes enviados à força |
| E6 | Passou | Tela, inclusive pelos marcadores, e API |
| E7 | Passou | Mesa nova; três encerradas gravadas no banco só com `closeOutcome` e `closeNote`: abrem como antes. Reabrir uma delas traz o aprendizado e registra no perfil |
| E8 | Passou | Lista, mesa e folha. O impacto não passa por cima do que Caio escreveu |
| E9 | Passou | Quatro pessoas: título, impacto e papel próprios, e uma que não mexeu. Finalizar de novo pela tela e contar o resultado depois |
| E10 | Passou | Reabrir não muda perfil; desmarcada sem edição perde, com edição mantém; acrescentada recebe; Cancelada; sem entrega nem Novidade repetida |
| E11 | Passou | Entrega própria intacta em todo o percurso; quem tirou não recebe de novo |
| E12 | Passou | Quatro encerramentos simultâneos: um 200 e três 409, duas entregas. Mensagem na tela |
| E13 | Passou | API: outro projeto 404 e sem sessão 401 em finalizar, contar e reabrir; pessoa de outro projeto e pessoa que saiu dão 400, sem gravar. Tela: a mesa não abre para quem é de fora; se alguém sai com o deck aberto, volta a "Quem participou?" sem perder o que foi escrito |
| E14 | Passou | Resposta é só `{ ok: true }`. No HTML da mesa, nada de cargo, skill, feedback, título, impacto, papel, e-mail ou conta; as pessoas vão com id e nome |
| E15 | Passou | Fechar, recarregar, erro 500 e rede desligada, no deck e na folha do resultado |
| E16 | Passou | 390 px, mais de 30 pessoas, nome de 54 letras sem espaço: deck, mesa, folha, lista e "Tirar do perfil" |

**Decisões do fim da especificação:** quem tirou a entrega não a recebe de novo, nem desmarcado e marcado outra vez, nem depois de cancelar; cancelar zera resultado, impacto e nome; o rascunho anterior ao último encerramento é descartado. O check-in enviado sem `retoma` grava sem aviso e mantém tudo em aberto (verificado pela API).

### Banco

Banco criado com o schema da `main` e com dados feitos pela `main` rodando, mais iniciativas encerradas e um rascunho de check-in no formato antigo. `prisma db push`, sem `--accept-data-loss`, passou. As 48 tabelas mantiveram as mesmas linhas e valores (soma de verificação antes e depois); entraram só a tabela e as três colunas novas. No build novo, o check-in, o rascunho e as iniciativas desse banco abrem e funcionam.

### Mudança do QuestionDeck até 520 px

- **Geometria:** barra de botões medida com 17 rótulos, de 2 a 9 cartas, em 7 larguras, com e sem a mudança. Não piora nenhum caso, corrige a maioria dos cortes e não muda nada acima de 520 px.
- **Telas reais:** check-in, encerramento, editar entrega, entrega nova, iniciativa, objetivo e novo membro. Os demais decks foram cobertos só pela medição.

### Regressão

Os 25 roteiros anteriores passaram, em três grupos com banco e porta próprios. `iniciativas-ic` falhou no grupo porque tinha a porta 3199 fixa no retorno do OAuth. O roteiro passou a usar `S3_PORT`, como o `mcp-flow` já fazia, e passou sozinho. Não era defeito do app.

### Problemas

Nenhum bloqueia nem é importante.

| Gravidade | Problema | Responsável |
|---|---|---|
| Detalhe | Na mesa, com um resultado já contado, "Mudar o resultado" abre uma folha com o título "Contar o resultado" | dev-frontend |
| Detalhe | Com mais de 30 participantes em 390 px, PARTICIPARAM ocupa várias telas antes do resultado | designer |
| Detalhe, já existia | Em 390 px, decks com 5 ou 6 cartas e botão curto ainda cortam o botão da direita (ex.: "Próxima" em Novo membro, que tem 6). A regra nova só vale com mais de 6 cartas ou rótulo com mais de 16 letras. Já está na fila, em "Toque e leitura no celular" | dev-frontend |
| Detalhe, já existia | Mais de 20 itens novos em uma lista do check-in: a API recusa com mensagem em inglês ("Too big…") | dev-backend |
| Detalhe, já existia | `prisma/schema.sql` está atrás do `schema.prisma` (falta `McpToken`, por exemplo). A parte desta entrega está certa | dev-backend |

### Não testado

- Leitor de tela real: foram conferidos papéis, nomes, estados e foco no código da página.
- Safari e Firefox: só Chromium.

## Junção com o PR 182 · 29/12/2026

Conferida pelo PM, sem nova rodada do QA. Com a trava da encerrada e as correções de Iniciativas na mesma base: tipos sem erro, 662 testes de unidade e os 29 roteiros de `e2e/` passaram no build de produção, com a importação do Figma simulada. Os roteiros do PR 182 passaram a informar o resultado ao finalizar e a usar o deck novo. O manager vê na mesa as entregas ligadas, que já podia abrir no perfil; o IC, só as próprias.
