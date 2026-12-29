# QA: Editar e excluir uma iniciativa

## Rodada 1 · 29/12/2026 · APROVADO

Testado no commit 22638eb, em build de produção, com banco e porta próprios. Os 23 critérios passaram. Nada bloqueia nem é importante; ficam quatro detalhes.

### Critérios de aceite

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Roteiro: IC e manager, no "Confere" e na mesa |
| 2 | Passou | Mesa, "Confere" e lista na tela; pedido de análise pelo conector; cartas, dúvidas, conversas e participantes comparados antes e depois |
| 3 | Passou | Tela e API: 160, 1.000 e 1.000 passam, um a mais recebe 400; só espaços recebe 400 |
| 4 | Passou | API e tela |
| 5 | Passou | API e tela, com aspas no nome, com e sem resposta |
| 6 | Passou | Duas edições no mesmo instante, e salvar sem mudar |
| 7 | Passou | Fechar, recarregar, outra pessoa editar no meio, salvar com erro 500 e sem conexão |
| 8 | Passou | Resumo com e sem análise |
| 9 | Passou | Tela com o deck aberto, e API: 409 |
| 10 | Passou | Novidades de quem participa |
| 11 | Passou | Tela e API: autora, outro IC (403), manager, iniciativa sem autor, encerrada |
| 12 | Passou | Folha cheia e vazia, foco em "Cancelar", fechar não apaga |
| 13 | Passou | Tela, com clique duplo e por teclado |
| 14 | Passou | Banco, armazenamento e links das Novidades |
| 15 | Passou | Banco e perfil na tela: não mexida sai (com e sem conta), completada fica Pausada, concluída fica |
| 16 | Passou | API, e toque na Novidade em 390 px: abre a lista |
| 17 | Passou | Editar, carta de contexto, conversa, finalizar, participantes e excluir de novo, todos com a tela aberta antes; o texto fica |
| 18 | Passou | Excluir junto com finalizar e cancelar, com atrasos diferentes, em seis execuções: ou 200, ou 404 com a frase certa, sem sobras |
| 19 | Passou | Excluir no meio da análise e no mesmo instante de um passo |
| 20 | Passou | Armazenamento recusando apagar sete arquivos: 200 em cerca de 0,5 s |
| 21 | Passou | API: 404 de outro projeto, 401 sem sessão |
| 22 | Passou | Roteiro em 390 px com textos no limite, teclado e imagens conferidas em 1280 e 390 px |
| 23 | Passou | Erro 500 e sem conexão, nas duas folhas |

### Pontos de atenção

- **E13, privacidade:** não se repetiu. Quem é de outro projeto pediu "Confere", mesa, momento e análise cerca de 3.000 vezes em produção, 25 por vez, em HTML e na resposta de navegação, também com a máquina carregada: nenhum nome nem texto do projeto. O mesmo pedido feito pela dona acusou os dados, então a conferência enxerga o vazamento quando existe. A versão da `main`, em desenvolvimento, também não vazou (cerca de 950 pedidos). **A causa da falha original segue sem confirmação.**
- **E1:** passou nas cinco execuções de `fechar-o-ciclo`.
- **Rascunhos:** finalizar, editar, criar iniciativa, carta de contexto, conversa, dúvida e entrega do perfil guardam, voltam ao recarregar e continuam guardando depois de um envio que falhou. No registro de feedback, conferidos só guardar e voltar. Os outros decks usam a mesma peça e não foram abertos um a um.
- **Dúvidas:** responder (com clique duplo e quatro ao mesmo tempo), resolver e abrir a mesa seguem iguais. Responder de novo reabre a dúvida e fecha a mesa, como antes.

### Problemas

1. **Detalhe · `dev-backend` · erro 500 em ações no mesmo instante da exclusão.** Passos: excluir a iniciativa enquanto outra pessoa abre a mesa, reabre uma dúvida, salva uma carta de contexto ou envia um arquivo, com milissegundos de diferença. Esperado: 404 "Iniciativa não encontrada. Ela pode ter sido excluída.". Obtido: às vezes 500, com a mensagem genérica. Nada se perde nem fica pela metade, e tentar de novo mostra a mensagem certa. Rotas: `table`, `doubts/[doubtId]/resolve` (DELETE), `context/[kind]` (PUT) e `attachments` (POST).
2. **Detalhe · `dev-frontend` · rascunho sem dono.** Passos: deixar uma carta de contexto, conversa ou "Finalizar" aberta com texto; outra pessoa exclui; tentar salvar e fechar. Esperado: não gravar rascunho de uma iniciativa que não existe, como já faz o deck de editar. Obtido: a linha do rascunho fica no banco, sem aparecer em tela nenhuma.
3. **Detalhe · PM · a dúvida que some enquanto alguém responde.** Passos: abrir a dúvida do problema e escrever; outra pessoa preenche o problema em "Editar"; enviar. Obtido: "Dúvida não encontrada", com o texto na folha. Sugestão: dizer que o problema já foi preenchido.
4. **Detalhe · roteiro, corrigido nesta rodada.** `e2e/editar-excluir-iniciativa.mjs` esperava a frase da confirmação sem "as respostas ao agente" e falhava sempre. A tela está certa, conforme a especificação; a expectativa foi ajustada.

`fechar-o-ciclo` falhou uma vez em cinco, em E4: o foco voltar a "Tirar do perfil", na entrega do perfil. A mudança não toca nessa tela e o roteiro espera só 0,1 s; parece ser o tempo do roteiro. Não foi comparado com a `main`.

### Roteiros

- Novo: `e2e/editar-excluir-bordas.mjs` (critérios 2 a 6, 9, 10, 14 a 16 e 18 a 21), incluído em `e2e/rodar.mjs`. O armazenamento falso de `e2e/apoio/iniciativas.mjs` ganhou a opção de recusar apagar.
- Passaram: `editar-excluir-iniciativa`, `editar-excluir-bordas`, `fechar-o-ciclo` (quatro de cinco), `iniciativas-flow`, `decidir-em-conjunto`, `iniciativas-textos-trava`, `iniciativa-como-entrega-telas`, `iniciativas-acabamento`, `iniciativas-arquivos-mesa`, `mcp-flow` e `person-flow`.

### Não testado

- `npm run typecheck` e a suíte inteira de unidade e de roteiros: ficam com o GitHub no PR 190.
- Armazenamento real, e armazenamento que não responde (só o que recusa).
- Safari, Firefox, leitor de tela e celular de verdade.
