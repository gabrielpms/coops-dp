# QA: Pessoa ligada a posição e nível

## Rodada 1 · 01/01/2027 · APROVADO

Os 14 critérios passaram. Nenhum problema bloqueia ou é importante; há quatro detalhes.

Base: `npm run typecheck` e `npm run build` sem erros; `npm test` com 910 testes passando. Testado no commit `de27527`, com a `origin/main` incluída, em `next build` + `next start` e banco descartável.

Roteiros: `e2e/pessoa-posicao.mjs` (do dev) e `e2e/pessoa-posicao-acesso.mjs` (novo, do QA), ambos sem falhas e sem erros no console.

### Critérios

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Tela: definir pelo deck, ver sem recarregar e depois de recarregar. Clique duplo em "Salvar" grava uma vez |
| 2 | Passou | Tela: nível atual e próximo; o texto da pessoa e o do manager são iguais, e a pessoa não tem ações |
| 3 | Passou | Tela: nível mais alto e posição de um nível só, sem próximo |
| 4 | Passou | Tela: "Sem descrição ainda." e um só caminho para a Administração, que só o manager vê |
| 5 | Passou | Tela: escolha atual marcada; trocar de posição, mesmo voltando à original, desmarca o nível; não segue sem nível; tirar posição |
| 6 | Passou | Tela: o manager vê "Criar posição", que abre a aba certa; o IC não vê a área |
| 7 | Passou | Tela e API: textos do IC; manager no próprio perfil sem posição não vê a área e, com posição ou sem nível, lê sem ações; 403 ao definir e ao tirar a própria |
| 8 | Passou | Tela e banco: remover o nível deixa a posição, remover a posição limpa os dois. As confirmações contam as pessoas, sem incluir quem saiu do projeto; cancelar não perde nada; sem ninguém ligado, o texto é o de antes |
| 9 | Passou | API, tela e banco: renomear, reordenar e descrever refletem, com o mesmo vínculo |
| 10 | Passou | Banco e tela: definir e mudar avisam; mesmo nível e tirar não avisam. Só a pessoa recebe, sem nome da posição nem do nível (nem na linha guardada), e a carta leva ao perfil |
| 11 | Passou | API: 401, 403, 404, 400 e 404 como no contrato, sem gravar. Vazamento: ver abaixo |
| 12 | Passou | Arquivos JSON e HTML baixados. Exclusão feita pela API, com aprovação e registros guardados, no banco de verdade: a carta fica com o nome, `positionId` e `levelId` vazios, e o registro continua |
| 13 | Passou | 1280 e 390 px no limite de texto, alvos e fontes medidos, imagens conferidas, fluxo de escolha só com teclado, foco visível, movimento reduzido. Exceção conhecida: detalhe 1 |
| 14 | Passou | Roteiros de regressão abaixo e leitura do diff |

### Pontos de atenção

- **Vazamento para outro IC:** com nomes e ids únicos, nada apareceu em 83 respostas lidas por outro IC: páginas em HTML e em RSC (time, squad, hub, administração e todos os decks do perfil dele, da pessoa e de um manager) e rotas de leitura da API. As 5 ferramentas do MCP, chamadas como IC e como manager, também não trazem nada.
- **Lista de posições no próprio perfil:** nem o HTML nem o RSC trazem as outras posições, os níveis que não são o atual ou o próximo, ou a contagem de pessoas. Vale para o IC e para o manager no próprio perfil.
- **Gravar e remover ao mesmo tempo:** 15 rodadas com dois managers gravando enquanto o nível ou a posição saía. Só 200 e 400, e a posição sempre bate com a do nível.
- **`prisma db push`:** sobre um banco com o schema da `main` e os dados dos roteiros (53 tabelas, 766 linhas, 105 pessoas), passou sem `--accept-data-loss`. O conteúdo de todas as tabelas ficou igual, e o schema final não tem diferença. Também passou em um banco da `main` vazio.
- **Regressão:** `posicoes-flow`, `admin-flow`, `person-flow`, `acertos-perfil`, `dados-da-pessoa`, `time-flow`, `sugerir-conteudo` e `novidades`, um por vez: todos passaram.

### Problemas (detalhes, não reprovam)

1. **Rótulo de 10 px no resumo do deck** (`SummaryRow`). Abrir "Mudar" e ir ao resumo: PESSOA, POSIÇÃO e NÍVEL estão em 10 px; o esperado é 11. Já conhecido, corrigido pela atividade "Toque e leitura no celular". Responsável: `dev-frontend`, naquela atividade.
2. **Área um pouco mais alta que o previsto no limite de texto:** 333 px em 1280 e 719 px em 390, contra 310 e 695 na especificação. Nada corta. O teste usou um nível de 40 letras W, que ocupa linhas a mais. Responsável: `designer`, só para ciência.
3. **A contagem de pessoas chega também ao perfil de outra pessoa**, nos dados que o manager recebe; o contrato diz "só na Administração". Não aparece na tela, e o manager já pode ver esse número. Visto no código (`loadPositions` no `page.tsx` do perfil). Responsável: `dev-backend`.
4. **`prisma/schema.sql` não recria o banco sozinho:** faltam tabelas antigas, como `Leadership` e `Delivery`. Já é assim na `main`; as linhas desta mudança estão certas, e o deploy usa `db push`. Responsável: PM, para decidir se o arquivo continua.

### O que não foi testado

- Leitor de tela de verdade: só nomes, papéis e o anúncio de "salvo" foram conferidos no código da página.
- Safari, Firefox e aparelho físico: só Chromium.
- O deploy na Vercel e o banco de produção.
- Os roteiros de `e2e/` fora da lista acima; o GitHub roda todos no pull request.

### Atritos de uso

- Depois de "Esse nível não existe mais", o manager precisa recarregar a página e refazer o deck.
- A confirmação da Administração usa a contagem de quando a página abriu: se outro manager definir alguém nesse meio tempo, o número sai desatualizado.
- Se o manager define o nível e logo tira a posição, a pessoa ainda recebe a novidade, abre o perfil e lê que nada foi definido.

### Depois da rodada 1

No GitHub, `pessoa-posicao-acesso` acusou um vazamento que não existe: o texto achado era o id aleatório que o Next põe em cada resposta RSC (`nanoid`, com "v" ou "m" no fim), que por acaso tinha "ZQ", o prefixo dos nomes de teste. A busca passou a usar os nomes de verdade e continua a reconhecer os 11. Rodado de novo com `next build` e `next start`: passou.

Depois, dois roteiros sem relação com posição e nível falharam no GitHub, e os dois mostravam defeitos que já estavam na `main`:

- **Progresso no Brain gym** (`sugerir-conteudo`): toques seguidos em + gravavam em paralelo. Fora de ordem, a tela mostrava 3 e o banco ficava com 2. Agora cada conteúdo grava um valor por vez, e o último toque vale. O roteiro ganhou cinco checagens com a gravação atrasada: quatro falham no código antigo, e as cinco passam no novo.
- **"Reabrir" na iniciativa encerrada sem mesa** (`iniciativas-textos-trava`): às vezes a pessoa ficava parada na mesa, porque o redirecionamento se perdia na atualização da página (1 vez em 200). Agora vai direto à conferência: 0 em 360.

Typecheck, 913 testes e os dois roteiros inteiros passaram. Falta a conferência do QA, na rodada 2.

## Rodada 2 · 01/01/2027 · APROVADO

Os 15 critérios passaram. Nada bloqueia; há um problema importante que já existe na `main` e quatro detalhes. Nenhum deles vem da tag ou da carta em foco.

Testado no commit `3a2d2c7`, com a `origin/main` incluída, em `next build` + `next start` e banco descartável.

### Execuções

| O quê | Resultado |
|---|---|
| `npm run typecheck` e `npx next build` | Sem erros |
| `npm test` | 950 testes, 62 arquivos, todos passaram |
| `node e2e/rodar.mjs`, completo | 43 de 44 passaram. `landing-tema` falhou com a máquina ocupada e passou nas 23 vezes seguintes (5 sozinho, 18 em grupos de 6): ver detalhe 4 |
| `pessoa-posicao` e `pessoa-posicao-acesso` | 144 e 74 conferências, sem falhas |
| `sugerir-conteudo` e `iniciativas-textos-trava` | 221 e 60 conferências, sem falhas |
| Casos próprios do QA | Perfil, Brain gym, mesa e comparação com a `main`, descritos abaixo |

### Critérios

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Roteiro e casos próprios: a tag muda sem recarregar e continua depois. Com a rede lenta, "Salvando…" aparece |
| 2 | Passou | A carta abre no `body`, por toque, Enter e Espaço, e o perfil atrás não sai do lugar. Pessoa e manager leem o mesmo; a pessoa não tem ações. Nada no banner abre para baixo |
| 3 | Passou | Nível mais alto e posição de um nível só, sem próximo |
| 4 | Passou | "Sem descrição ainda." e um só caminho para a Administração, que só o manager vê |
| 5 | Passou | Escolha atual marcada, trocar de posição desmarca o nível, não segue sem nível, tirar posição |
| 6 | Passou | "+ Criar a primeira posição" leva à aba certa; o IC vê só o cargo |
| 7 | Passou | Texto de espera do IC; manager no próprio perfil sem posição não vê nada e, com posição, lê sem ações; 403 na API ao definir e ao tirar a própria |
| 8 | Passou | "Falta o nível", para manager e pessoa; confirmações com a contagem; remover a posição limpa os dois |
| 9 | Passou | Renomear, reordenar e descrever refletem, com o mesmo vínculo |
| 10 | Passou | Avisa ao definir e mudar, não ao repetir ou tirar; sem nome da posição nem do nível; leva ao perfil |
| 11 | Passou | 401, 403, 404 e 400 como no contrato, e vazamento, abaixo |
| 12 | Passou | JSON e HTML baixados; exclusão com registros guardados limpa os dois no banco |
| 13 | Passou | 1280 e 390 px, e também 320, com 80, 40 e 2000 caracteres, inclusive sem nenhum espaço: nada corta nem rola para o lado. Alvos, fontes, teclado, foco visível e movimento reduzido |
| 14 | Passou | Roteiros de regressão e leitura do diff |
| 15 | Passou | Responsabilidades, "1 objetivo" e "2 objetivos", link para a Jornada, partes vazias sem rótulo solto. X, Esc e tocar fora devolvem o foco à tag |

### O que foi conferido além dos roteiros

- **Vazamento:** 324 respostas cruas, sem seguir redirecionamento (HTML, RSC e pré-carga do RSC, com cabeçalhos), lidas por outro IC, por um manager de fora e sem sessão. Nenhuma traz nome, texto ou id de posição ou nível. A mesma busca acha os nomes no perfil da própria pessoa, então ela funciona.
- **Própria pessoa:** recebe todos os níveis da sua posição, e nada das outras posições. Nenhum perfil recebe contagem de pessoas, nem o que o manager vê.
- **Gravar por outro caminho:** outros métodos na rota dão 405; `/api/me`, `/api/people` e `/members` não mudam o nível.
- **Duas abas:** mudar ou remover o nível com a carta aberta não quebra a carta. "Mudar" e salvar um nível que saiu mostra o texto do servidor, cancelar devolve o foco, e recarregar mostra "Falta o nível".
- **Rede lenta e falha:** sem conexão, erro 500, Esc durante a gravação e abrir a carta antes de a atualização chegar: a tela e o banco ficam iguais. Tentar de novo funciona.
- **Navegação:** sair pelo link da Jornada e voltar não deixa carta nem rolagem presas.
- **Texto com HTML** aparece como texto; as quebras de linha ficam.
- **Brain gym:** nota e progresso juntos, com um ou o outro lento, gravam os dois. Falhar o primeiro toque e passar o último, cair tudo, remover outro conteúdo no meio e sair por um link: sem perda. Recarregar com um toque ainda na vez, com um intermediário na frente do servidor: 36 de 36 gravaram o último toque; na `main`, parte se perdia.
- **"Reabrir" sem mesa:** 40 de 40 chegaram à conferência. Com mesa, continua na mesa. Falha avisa e não sai do lugar; clique duplo faz um pedido só; se outra aba já reabriu, também chega à conferência.

### Problemas

**Importante, já existe na `main`, não reprova**

1. **Nota do Brain gym se perde sem aviso quando a gravação falha.** Abrir um conteúdo, escrever em Notas e tocar em Salvar com o servidor respondendo 500. Esperado: a carta fica aberta, com o texto e um aviso. Obtido: a carta fecha, nada avisa e o banco continua com a nota antiga. `saveNotes`, em `BrainGymClient.tsx`, não olha a resposta. O texto só some ao recarregar. Responsável: `dev-frontend`.

**Detalhes**

2. **Recarregar o Brain gym com um toque ainda na vez pode mostrar o valor anterior.** Três toques em + e recarregar antes de a gravação terminar: o banco fica com 3 e a tela pode abrir com 1. Recarregar de novo corrige, mas tocar em + antes disso grava 2. Na `main` é pior, porque o próprio banco perde toques. Recarregando no mesmo instante do toque, direto no servidor e sem nenhuma pausa, o banco também ficou com o valor anterior em algumas vezes, nas duas versões. Responsável: `dev-frontend`.
3. **Aba antiga do manager volta o nível sem perceber.** Com o perfil aberto em duas abas, mudar o nível na primeira e, na segunda, ir em "Mudar" até o resumo sem trocar nada. O resumo diz "já está neste nível. Salvar não envia aviso.", mas salvar desfaz a mudança da outra aba e a pessoa é avisada. Responsável: PM, para decidir se vale tratar.
4. **Roteiro `landing-tema` instável.** Falhou uma vez em 24. O registro mostra a lista de espera aberta de novo depois do Esc. Causa provável, pela leitura do código e sem reproduzir: a lista devolve o foco ao botão que a abriu um instante depois de fechar, e o Enter do roteiro cai nele. A landing e o roteiro são iguais aos da `main`. Responsável: `dev-frontend`, no roteiro.
5. **"Ver tudo" no deck de mudar abre o texto para baixo.** Na carta do nível, um texto com mais de 4 linhas usa o `LongText`, comum na plataforma. A especificação deixa o deck sem mudança, mas vale conferir com a regra nova de nada abrir para baixo. Responsável: PM e `designer`.

### O que não foi testado

- Leitor de tela de verdade, Safari, Firefox e aparelho físico: só Chromium, com nomes e papéis conferidos no código da página.
- O deploy na Vercel e o banco de produção. O `prisma db push` sobre dados da `main` foi conferido na rodada 1, e o schema não mudou desde então.
- A regra no design system, que é de outra iniciativa.

### Atritos de uso

- Quem está com o perfil aberto só vê a mudança de nível ao recarregar.
- "Esse nível não existe mais" obriga a recarregar e refazer o deck.

### Depois da rodada 2: junto com "O ano da pessoa"

Conferência do PM com a `main` que já traz os PRs 203, 205 e 208. A tag de nível e a etiqueta da conversa aparecem juntas no banner em 1280 e 390 px, sem se encostar nem rolar para o lado. O roteiro `toque-no-celular` passou a medir o deck de nível, o banner com as duas etiquetas e a carta do nível: 158 checagens, todas certas. Os rótulos de 10 px do resumo do deck agora têm 11. Typecheck e 974 testes passaram. Os roteiros restantes rodam no GitHub.

### Depois da rodada 2: desenho da tag e endereço do deck

- A tag do nível ganhou o desenho da etiqueta da conversa e a seta de ampliar (`DetailMark`), decisão do design system: 34 px à vista e 44 px ou mais de toque. `pessoa-posicao`, `pessoa-posicao-acesso` e `toque-no-celular` passaram com ela.
- No GitHub, `iniciativas-arquivos-mesa` falhou uma vez: depois de fechar o deck do momento, o endereço continuou com `?deck=`, e recarregar reabriu o deck. O código já era assim na `main`. A falha não se repetiu sozinha em mais de 1.200 fechamentos aqui; com a resposta do servidor atrasada em 6 s, o mesmo sintoma apareceu em 2 de 2. O endereço esperava o servidor; agora muda na hora. Depois: 240 fechamentos certos, e 3 de 3 com o atraso. O que atrasou no GitHub não foi descoberto.
