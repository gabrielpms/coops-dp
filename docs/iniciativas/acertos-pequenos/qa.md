# QA: acertos pequenos

## Rodada 1 · 01/01/2027 · REPROVADO

Commit 541793c (PR 215), em servidor de produção local e banco descartável. Motivo: no item E, a caixa que explica o limite pode ficar fora da tela, e isso derruba o roteiro no GitHub. Os outros critérios passaram.

"Roteiro" é o `e2e/acertos-pequenos.mjs`; "à parte" são checagens próprias desta rodada, que não ficaram no repositório.

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1. Foco na lista de espera | Passou | Roteiro, nos três estados; à parte, 45 Tabs em 1280, 390 e 320 px, com e sem o filtro do Samsung |
| 2. Erro junto do campo | Passou | Roteiro, clara e escura, com erro de servidor e de conexão; à parte, mensagem a 8 px do campo, também com o filtro. Fechar e reabrir mantém o texto e limpa as mensagens; clique duplo envia uma vez |
| 3. Quem recebeu o aviso | Passou | Roteiro; à parte, a única notificação criada no banco é a da pessoa do nome mostrado, com outra liderança no projeto |
| 4. Nova liderança | Passou | Roteiro; à parte, a pessoa criada entra com o e-mail e a senha do resumo. Senha de 61 letras cabe em 390 px. IC recebe 403 |
| 5. Limite de 20 | **Falhou** | Ver o problema 1. O resto passou: aviso ao chegar a 20 nas quatro listas, API aceita 20 e recusa 21 com o nome da lista, duas listas acima do limite em sequência, clique duplo grava uma vez |
| 6. Teclas na "Conversa" | Passou | Roteiro e imagens |
| 7. Excluir no meio da ação | Passou | À parte, no banco real: exclusão segurando a linha depois da leitura da rota, em table, resolve (POST e DELETE), messages, context, attachments (POST), attachments/[id] (PATCH, PATCH de arquivo vazio e DELETE) e nos cinco rascunhos. Sempre 404 com a frase certa. Encerrada no meio: 409, e o arquivo fica. Mais 80 exclusões simultâneas pela API: nenhum 500, nenhum rascunho órfão. O navegador para de gravar depois do 404 |
| 8. Dúvida já respondida | Passou | Roteiro; à parte, texto de 1.679 letras, clique duplo, fechar por fora, pelo X e com Esc, e cópia sem permissão |
| 9. Registro aberto | Fora da entrega | Ver "Decisões" na especificação |
| 10. "1 skill" | Passou | Roteiro, com uma e duas, manager e própria pessoa |
| 11. "Estudando" | Passou | Roteiro; à parte, itens com 1 de 300, 299 de 300 e acima do total |
| 12. Larguras e toque | Passou | Roteiro e imagens em 1280 e 390 px |

**Permissões:** pessoa de outro projeto recebe 404 nos cinco rascunhos de iniciativa, nas rotas do item G e no aviso, e nada é gravado; não lê nem apaga rascunho alheio. Colega do projeto também não lê. Quem saiu do projeto recebe 404 (testado em `initiative:comments`). Sem sessão, 401.

**Filtro do Samsung:** `e2e/landing-filtro.mjs` passou inteiro. O filtro é simulado; não foi visto em aparelho.

**GitHub, no 541793c:** tipos, testes e build passaram; roteiros 3/3 passou; 1/3 e 2/3 falharam, um roteiro em cada:

- 1/3, `acertos-pequenos`: critério 5, 390 px, "Registrar" volta à lista acima do limite. Compatível com o problema 1: o registro do GitHub não mostra o valor obtido.
- 2/3, `jornada-vazia`: "o botão com foco fica à vista". Não parece vir desta mudança: a mesma checagem falhou em outra branch (claude/project-thread-qe16dk, três commits; e claude/project-thread-44kmvq). Aqui passou na única vez que rodou.

### Problemas

1. **Importante, reprova · `dev-frontend` · a caixa do limite fica fora da tela.**
   - Passos: abrir um check-in com rascunho de 22 itens em Radar, ir ao resumo e tocar em "Registrar", com a página travando por 200 ms ou mais logo depois do toque (aparelho ou máquina lenta).
   - Esperado: a caixa "Esta lista tem 22 itens…" à vista.
   - Obtido: o foco vai à caixa, mas ela fica abaixo da borda e não volta. Em 390 px, com a tela de 844 px, ela parou entre 914 e 1.878 px. Com trava de 200 a 600 ms, 24 de 24 vezes; sem trava, nenhuma.
   - Causa: `focaLimite`, em `components/person/EventDeck.tsx`, rola uma vez, 460 ms depois, e conta que a animação de altura do deck (420 ms) já acabou. Rolar quando a altura parar de mudar resolve. A mesma função serve ao 20º item; ali o efeito não foi medido.
   - Imagens: `/tmp/qa-acertos/E-defeito-caixa-fora-390.png` e `-1280.png`.
2. **Detalhe, já existe na `main` · `dev-backend` · remover o mesmo anexo duas vezes ao mesmo tempo dá 500.** Também ao confirmar o envio enquanto outra pessoa o remove. A iniciativa continua aberta, por isso não entra no critério 7. Em `attachments/[id]`, o registro já não existe na hora de gravar.
3. **Detalhe · `designer` · "Copiar texto" sem permissão do navegador não diz nada.** O texto continua à vista para copiar à mão.

### Aviso de hidratação

Não apareceu, então a origem **não foi determinada**. Em produção: o roteiro inteiro duas vezes e as partes dúvida, teclas e perfil mais três vezes cada. Em desenvolvimento: sete vezes o roteiro inteiro, três delas com compilação do zero, e 66 aberturas das páginas da IC; na `main`, outras 66. A mudança não acrescenta à renderização nada que dependa de hora, tamanho da tela ou navegador. Se voltar, guardar a mensagem inteira: o roteiro corta em 300 letras.

Numa das compilações do zero, o roteiro parou por "página fechada" na parte do perfil. Não se repetiu, e a causa não foi vista.

### Não testado

- Leitor de tela real: só foco, nomes e ligações expostos.
- Filtro do Samsung em aparelho.
- Os roteiros inteiros das outras áreas: lidos do GitHub.

Imagens em `/tmp/qa-acertos/`, com o dobro da resolução.

## Rodada 2 · 01/01/2027 · APROVADO

Commit 88850f6, em servidor de produção local e banco descartável. Só o que mudou desde a rodada 1; o resto vale de lá.

| Reteste | Resultado | Como foi verificado |
|---|---|---|
| Critério 5, caixa do limite (problema 1) | Passou | À parte: "Registrar" com 22 itens e o 20º item, em 1280 e 390 px, com a página travada de 0 a 1.500 ms, começando no toque ou no meio da animação. 36 de 36 com a caixa à vista e com o foco; na rodada 1, "Registrar" com trava falhou 24 de 24 |
| Critério 11, conteúdo do mesmo grupo do número | Passou | Roteiro; à parte, tudo na fila, fila com concluído mais recente, em andamento mais antigo que o resto e só concluídos. Imagens em 1280 e 390 px |
| "Copiar texto" com a cópia negada (problema 3) | Passou | À parte, com a permissão negada e com navegador sem essa função: o texto inteiro fica selecionado, e o botão não diz "Copiado" |

**Roteiros, em produção:** `acertos-pequenos`, `jornada-vazia` e `fechar-o-ciclo` passaram 3 de 3 vezes cada.

**"E14 · a página da mesa não traz nada do perfil":** passou nas três vezes. À parte, com a máquina sobrecarregada, 400 aberturas da mesa, 16 por vez, pela liderança e por outro IC: todas completas e nenhuma com dado do perfil. No código, a página manda só id e nome das pessoas. A falha que o dev viu não foi reproduzida, então a causa dela não está determinada. Se voltar, guardar o que a checagem imprime: ela diz qual dado apareceu.

**GitHub, no 88850f6:** tudo passou: tipos, testes e build, e as três partes dos roteiros.

**Em aberto, não reprova:** o problema 2 da rodada 1 (`dev-backend`, já existe na `main`): remover o mesmo anexo duas vezes ao mesmo tempo dá 500.

**Não testado:** o mesmo da rodada 1 (leitor de tela real e filtro do Samsung em aparelho). O aviso de hidratação não apareceu nos roteiros desta rodada, todos em produção.

Imagens novas: `/tmp/qa-acertos/K-r2-*.png`.
