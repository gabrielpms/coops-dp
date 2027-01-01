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
