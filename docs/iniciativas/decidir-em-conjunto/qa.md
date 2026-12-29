# QA · Decidir em conjunto

## Rodada 1 · 29/12/2026 · REPROVADO

Dois critérios falham em casos alcançáveis pela tela: o 10, em 390 px, e o 19, quando a carta comentada saiu da mesa. O resto passa. Nenhuma perda de dado, falha de permissão ou regressão.

**Base:** tipos sem erro, 700 testes de unidade, `next build` e os 30 roteiros de `e2e/` passaram no build de produção (commit b70585a, banco descartável). O Figma simulado não estava ligado, então a parte dele foi pulada. Além de `e2e/decidir-em-conjunto.mjs`, o QA usou roteiros próprios de regras, acesso, rotas, texto, teclado e cortina. Eles não estão no repositório.

"Roteiro" abaixo é `e2e/decidir-em-conjunto.mjs`, dos devs, rodado e lido pelo QA. "QA" são os roteiros próprios.

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Roteiro. QA: quem cria sem ser pessoa do projeto não vem marcado; rascunho antigo abre na pergunta nova, com quem cria marcado |
| 2 | Passou | Roteiro. QA: manager marcado recebe só "chamou você"; sem marcar, só "abriu uma iniciativa" |
| 3 | Passou | Roteiro (Salvar, quem salva não recebe). QA: fechar sem salvar não muda nada. Que quem já estava não é avisado de novo foi visto só no código |
| 4 | Passou | Roteiro, pela tela. QA: três edições simultâneas se somam |
| 5 | Passou | Roteiro. QA: iniciativa antiga gravada no banco, sem autor nem participantes |
| 6 | Passou | Roteiro: contagem, autor, texto e ordem com 50 comentários |
| 7 | Passou | Roteiro: a conversa segue para a mesa. "Revisar de novo" não apaga: visto no código, que só zera a decisão. QA: descartado mantém a conversa |
| 8 | Passou | Roteiro. QA: também com o foco no botão "Comentar". Fora do campo, ver problema 3 |
| 9 | Passou | Roteiro. QA: quem abriu sem ser pessoa recebe; quem saiu do projeto e já tinha comentado não recebe; o texto não está em nenhuma Novidade gravada |
| 10 | **Falhou em 390 px** | QA: nove caminhos (geral, contexto, escolhido, descartado, pendente, encerradas, partindo do hub, da mesa e do deck) levam à conversa certa. No deck, em 390 px, ela fica fora da tela (problema 1) |
| 11 | Passou | Roteiro. QA: manager recebe 403 no comentário de outra pessoa; por outra iniciativa, 404 |
| 12 | Passou | Roteiro. QA: erro 500, fechar no meio do envio, ir da mesa ao deck e voltar, encerrar e reabrir. O texto continua e nada é gravado duas vezes |
| 13 | Passou | Roteiro. QA: decisões antigas não mostram nome |
| 14 | Passou | Roteiro e imagens. Ver problema 5 |
| 15 | Passou | Roteiro. QA: rascunho de encerramento no formato antigo mantém as escolhas |
| 16 | Passou | QA, API e banco: cria uma vez, não repete para quem tem a própria nem devolve a quem tirou |
| 17 | Passou | QA: cancelar tira as intocadas, mantém a que a pessoa editou e as linhas; ao finalizar de novo, voltam a receber |
| 18 | Passou | QA: intocada sai, editada e própria ficam, inclusive em iniciativa encerrada antes desta entrega |
| 19 | **Falhou em um caso** | Roteiro: faixa, leitura, aba antiga. QA: apagar por aba antiga avisa e não apaga. A conversa de carta tirada da mesa não tem por onde ser lida (problema 2) |
| 20 | Passou | QA, API: GET, POST, DELETE e PATCH dão 404 para outro projeto e 401 sem sessão; pessoa de fora, 400 sem gravar, ao criar e ao editar; carta de outra iniciativa e conversas malformadas, 400 |
| 21 | Passou | Roteiro: frase na folha e briefing do conector. No código, só as rotas da conversa e as Novidades leem a tabela |
| 22 | Passou | Roteiro: 30 pessoas, nomes longos, 50 comentários de 1.000 caracteres, foco e alvos. QA: lista, "Confere", mesa e deck também em 320 px |
| 23 | Passou | Roteiro |

**Fechar o ciclo:** `e2e/fechar-o-ciclo.mjs` passou. O QA repetiu o percurso com participantes desde o começo: finalizar, reabrir, cancelar, reabrir, tirar, devolver e finalizar, com entrega intocada, editada, tirada pela pessoa e própria. Quatro ações simultâneas (três encerramentos e uma edição de participantes) deixam um só encerramento e nenhuma entrega repetida. "Contar o resultado" chega só a quem deve.

**Quem saiu do projeto:** continua na faixa, pode ser tirado, não aparece em "Quem participou?", não impede finalizar, não recebe entrega e segue em PARTICIPARAM. Perde o acesso (404) e as Novidades do projeto somem da caixa dele. Hoje a tela só exclui do projeto quem ainda não tem conta; para quem tem, a saída foi gravada direto no banco.

**Banco:** dados criados pela `main` rodando (21 iniciativas, 66 participantes, 72 entregas). `prisma db push` sem `--accept-data-loss` passou, e todas as tabelas mantiveram as mesmas linhas e valores. Só acréscimos.

### Problemas

1. **Importante** · `dev-frontend` · **A Novidade de um caminho fora da mesa não mostra a conversa no celular.** Em 390 × 844, comente em um caminho pendente com uma conta e, com outra, toque na Novidade. Esperado: ver o comentário. Obtido: o deck abre no topo da carta, igual a uma abertura comum; as abas e o comentário (a 932 px do topo) estão abaixo da dobra, sem nenhum sinal. Em 1280 px o comentário aparece. Sugestão: rolar até a aba ao chegar com `aba=conversa`. Imagem: `/tmp/dec-qa/chegada-deck-390.png`.
2. **Importante** · PM decide, `dev-frontend` · **Tirar a carta da mesa esconde a conversa dela.** Comente em Métricas, depois "Editar" e "Tirar da mesa", sem aviso de que há comentários. O botão da conversa some. Finalize: não há como ler a conversa, a não ser por uma Novidade antiga ou reabrindo e recriando a carta. O critério 19 diz que as conversas com comentários se leem. O comentário continua no banco. O contrato prevê que a conversa volte com a carta, mas não diz o que acontece enquanto ela está fora. Sugestão: manter um botão "N comentários" para a conversa cuja carta saiu.
3. **Detalhe, em parte já existia** · `dev-frontend` · Com o foco na aba "Conversa" (e não no campo), ← ou → decide a carta. É a tecla que quem usa teclado aperta para trocar de aba. Também acontece depois de clicar fora da conversa com um texto não enviado. O texto não se perde. As abas antigas já faziam isso.
4. **Detalhe** · `dev-frontend` · Fechar a folha durante um envio lento (1,5 s): o comentário é gravado uma vez, mas o botão continua "Comentar" até a página atualizar.
5. **Detalhe** · `designer` · Na carta da lista, "Joana, Marina e mais 1" vem sem rótulo, logo acima de "Aberta por Marina Alves", com o mesmo peso. Com uma pessoa só, lê-se "Marina" e "Aberta por Marina Alves", o que parece repetição. Um "Na mesa:" resolveria. Só o primeiro nome aparece, então duas Anas viram "Ana e Ana".
6. **Detalhe** · `dev-frontend` · Na folha escura, o campo "Escreva um comentário" fica cinza e parece desativado, vazio ou preenchido. Ele usa o tom de carta clara; `TextArea` já tem `tone="desk"` para fundo escuro.
7. **Detalhe** · `dev-frontend` · Colar mais de 1.000 caracteres corta o fim sem avisar.
8. **Detalhe** · PM · Se só quem saiu do projeto está na mesa, "Quem participou?" vem sem ninguém marcado, em vez de sugerir quem abriu e quem finaliza.

### Já existia na `main`

- **Importante, fora desta entrega** · `dev-frontend` · **A tela fica escura por 12 s em dois caminhos.** (a) No hub, tocar no logo. (b) Como IC, em `/time`, tocar na própria carta: a página chega, mas a cortina só sai pela rede de segurança. Quatro vezes em quatro neste ramo e três em três na `main` (medido entre 11,9 e 12,1 s). A mudança em `useCoopsRouter.tsx` não causou nem corrigiu. Nos demais caminhos percorridos, 13 por perfil a partir do hub, e nas Novidades, a cortina sai.

### Não testado

- Leitor de tela real, Safari e Firefox: só Chromium.
- Importação do Figma: o simulado não estava ligado.
- Mais de 100 participantes.
- Quem tem conta saindo do projeto pela tela: a plataforma não oferece isso.

## Rodada 2 · 29/12/2026 · APROVADO

Os achados da rodada 1 foram corrigidos, menos o corte do texto colado, que fica por decisão do PM. Nenhum critério falha. Restam três detalhes.

**Base** (commit d38fb13, build de produção, banco descartável): tipos sem erro, 708 testes de unidade, build e os 30 roteiros de `e2e/`. O Figma simulado continuou desligado. Os roteiros próprios da rodada 1 foram repetidos, menos dois: o de teclado foi refeito nas três abas, e o da cortina, ampliado.

### Achados da rodada 1

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 · Chegada pela Novidade em 390 px | Corrigido | 30 chegadas: 1 comentário, 12 curtos e 30 longos, em 390 × 844, 390 × 600, 320 × 568, 1280 × 900 e 1280 × 620, partindo do hub e da própria tela. O comentário mais novo está à vista em todas |
| 2 · Carta tirada da mesa | Corrigido | Pela tela, na aberta e na encerrada: "FORA DA MESA", botão com a contagem e conversa legível; na encerrada, sem campo, "Apagar" nem "Adicionar". Comentar soma, a carta volta com a conversa, apagar o último comentário devolve a carta de adicionar. Não entra na contagem de contextos. Cabe em 390 px. A Novidade abre a conversa dela |
| 3 · Setas | Corrigido | Na aba "Conversa" não decidem, com o foco na aba ou fora dela, inclusive com texto não enviado. Em "Como seguir" e "Suas notas" seguem decidindo, conforme "Decisões" |
| 4 · Contagem ao fechar no meio do envio | Corrigido | Envio de 1,5 s: o botão passa a contar. Reabrir antes do fim mostra o comentário uma vez, e ele é gravado uma vez |
| 5 · Nomes na lista | Corrigido | "Na mesa: Ana R. e Ana S."; com a mesma inicial, nome inteiro; uma pessoa, três pessoas e ninguém |
| 6 · Campo escuro | Corrigido | Imagem |
| 7 · Texto colado | Fica como está | Decisão do PM |
| 8 · Só quem saiu na mesa | Corrigido | Vêm quem abriu e quem finaliza. Com alguém ativo junto, vem só quem está ativo |
| Cortina de 12 s | Corrigido | Logo no hub: 168 a 181 ms. Própria carta em `/time`: 261 ms (IC) e 427 ms (manager) |

### Navegação geral

120 caminhos, 60 como manager e 60 como IC: a cortina sai em até 363 ms. Com o servidor 2,5 s mais lento, ela fica até a página nova chegar. Toque duplo, dois destinos seguidos, voltar e avançar também passam. Sem rede, o navegador mostra a própria página de erro.

### O que estava visto só no código

- **Critério 7:** "Revisar de novo", pela tela, volta as três cartas a pendentes, apaga quem decidiu e mantém os três comentários, que se leem no deck.
- **Critério 3:** marcar de novo quem já está, pela API, e editar outra pessoa, pela tela, não criam nem mudam a Novidade de quem já participa.

### Detalhes que ficam

1. `designer` e `dev-frontend` · Na aba "Conversa", os botões "Descartar" e "Para a mesa" ainda mostram as teclas ← e →, que ali não funcionam. Depois de decidir pelo botão, a próxima carta abre na mesma aba, e as setas continuam paradas sem explicação.
2. `dev-frontend` · Se o envio falha com a folha já fechada, nada avisa. O texto continua no campo ao reabrir.
3. `designer` · Em 1280 px, "Adicionar" e "2 comentários" quebram em duas linhas na carta fora da mesa. Nada é cortado.

### Não testado

Leitor de tela real, Safari e Firefox; importação do Figma; mais de 100 participantes.
