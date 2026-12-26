# QA · Ecossistema

## Rodada 1 · 26/12/2026 · **APROVADO, com 1 correção importante recomendada antes da entrega**

Os 15 critérios passaram. Não houve regressão, falha de permissão nem perda de dado. A correção recomendada é a porcentagem da meta nos Indicadores (P1): o número aparece errado em casos comuns.

**Base:** `npm run typecheck` ok · `npm test` 199 de 199 · `npm run build` ok, com o servidor parado.

### Critérios de aceite

| # | Critério | Resultado | Como foi verificado |
|---|---|---|---|
| 1 | Aba ao lado de Iniciativas, ativa nas três telas, 390 px sem rolagem | Passou | Navegador, manager e IC; largura da página e do cabeçalho medida |
| 2 | Lista vazia para manager e IC | Passou | Navegador: manager vê o caminho para o primeiro produto; IC vê a explicação, sem botões |
| 3 | Criar produto; sem nome ou sem deck não avança | Passou | Navegador: vazio, só espaços e pulo pelos traços; API recusa os mesmos casos |
| 4 | Campos próprios nos 8 decks, com os textos do protótipo | Passou | Uma carta criada em cada deck; textos, opções e 22 ícones comparados por script com o protótipo: 0 diferenças |
| 5 | Recarregar mantém tudo | Passou | Navegador, 1280 e 390 px |
| 6 | Carta em foco | Passou, com P1 | 8 decks: rótulo, ficha, barra, hoje e alvo; Esc, clique fora, Fechar; botões e setas dentro do filtro |
| 7 | "Editar carta" troca o modal pela sheet preenchida | Passou | Um só diálogo na página, na pergunta 1 |
| 8 | Editar e remover, com confirmação | Passou | Carta e produto; desistir mantém a carta e o produto |
| 9 | Desligar e religar deck | Passou | 3 cartas saíram e voltaram; a API recusa carta em deck desligado (400) |
| 10 | Filtro e totais | Passou | Contagens e totais conferidos nas três telas; ordem do resumo da pilha correta na tela |
| 11 | Permissões | Passou | 6 rotas de escrita: IC 403, outro projeto 404 (manager e IC), sem sessão 401. IC a 1280 px nos 8 decks sem ações |
| 12 | Rascunho não se perde | Passou | Fechar por X, Esc e clique fora; recarregar; navegar e voltar; some depois de criar |
| 13 | Ciclo e semana do projeto | Passou | 3, 4 e 6 meses: Q4 (13 de 14), C3 (17 de 18), S2 (26 de 27). Ciclo não muda ao editar; carta de outro ano mostra "Q3 2025" |
| 14 | 390 px, teclado, movimento reduzido | Passou | Manager criou e editou nos 8 decks a 390 px; teclado abre, passa, edita e fecha; com movimento reduzido nada voa nem gira |
| 15 | Time, squads e iniciativas iguais | Passou | Telas comparadas com a `main` (ver Regressão) |

### Também conferido

- **Animações em movimento:** produto cai na lista; carta nova voa e pousa; a camada da pilha nasce; o banner volta para a pilha com "3 NOVAS"; anel some em 4 s. As 22 combinações de deck e tipo animam. Só "Insight · Experimento" repete um gesto, o do deck Experimentos, como no protótipo.
- **"N novas" com duas pessoas:** o IC viu "2 NOVAS" depois que o manager criou duas cartas; zerou ao abrir.
- **Clique duplo** cria um só item. Quatro envios simultâneos do mesmo nome criam um produto.
- **Erro da API e falta de conexão:** a mensagem aparece, a sheet fica aberta e tentar de novo salva.
- **Textos no limite** e HTML digitado: sem estouro nas cartas, nada executado.
- **Diff completo:** sem mudança fora do escopo. O banco só ganha tabelas, e `schema.sql` bate com `schema.prisma`.

### Regressão

- `e2e/`: `marco1` passa. `time`, `person`, `squad` e `iniciativas` falham no mesmo ponto e com a mesma mensagem na `main`; não são regressão.
- Cópias temporárias de `person` e `squad` com a senha obrigatória do cadastro: `squad` passa inteiro nas duas versões; `person` para no mesmo ponto nas duas.
- Hub, time, perfil, saúde, squad, alavancas, iniciativas e administração, manager e IC, a 390, 768 e 1280 px: sem rolagem horizontal. A diferença visível para a `main` a 1280 px é a aba nova. `FocusCard` do squad continua com 560 px.

### Problemas

**P1 · Importante · porcentagem da meta errada · `dev-frontend` (regra: PM)**
1. Em Indicadores, crie uma carta com valor `4.8` e meta `5`. Abra a carta.
2. Esperado: 96% da meta. Obtido: **"100% da meta do ciclo"**, com a barra cheia. O ponto é lido como milhar e 4.8 vira 48.
3. Com valor `8%` e meta `5%`, num indicador que deve cair, também aparece "100%", embora a meta não tenha sido atingida.

A conta (`goalProgress`, em `components/ecosystem/meta.ts`) é a mesma do protótipo. Ponto decimal é correção direta. Para indicador que desce, o PM decide: esconder a barra quando o valor passa da meta ou perguntar a direção, como no deck do squad.

**P2 · Detalhe · texto aparece fora do cabeçalho e do rodapé fixos da carta em foco · `dev-frontend`**
Carta com descrição longa, a 390 px, role o modal: linhas aparecem acima do ícone e abaixo de "Editar carta". Com título longo, sobram cerca de 110 px de leitura numa tela de 664 px de altura. O estilo já existia e é usado por outras telas. Nada fica inacessível.

**P3 · Detalhe · botão voltar cortado · `dev-frontend`**
Produto cujo nome é uma palavra só, muito longa, a 390 px: o botão "Voltar para…" sai da tela. Nomes de 80 letras com espaços quebram bem.

**P4 · Detalhe · mensagem errada ao falhar a remoção · `dev-frontend`**
Se a API falha ao remover uma carta, aparece "Não deu para salvar. Tente de novo." O texto deveria falar em remover.

**P5 · Detalhe · resumo da pilha sem plural · `designer`**
Com duas cartas do mesmo tipo, o rodapé mostra "2 problema" ou "2 visão". Vem do protótipo.

### Desvios declarados

- **Botão voltar acima do banner:** faz sentido, é o padrão das outras telas.
- **Selo "SALVA" ao editar:** faz sentido, confirma a ação sem outro aviso.
- **"Só o manager edita":** faz sentido, explica ao IC a falta de botões.
- **Estado vazio da lista:** faz sentido, e o protótipo não tinha um.

### Não testado

- Interações internas de time e iniciativas além de abrir as telas: os roteiros `e2e` delas já estão quebrados na `main`.
- Safari, Firefox, celular físico e leitor de tela: só Chromium neste ambiente.
- Envio das tabelas ao banco de produção, que acontece no build da Vercel.

### Teste novo

`e2e/ecossistema-flow.mjs`: passa, leva cerca de 2 min 40 s no servidor de desenvolvimento. `BASE=http://localhost:3000 node e2e/ecossistema-flow.mjs`

## Rodada 2 · 26/12/2026 · **APROVADO**

Reteste das correções P1, P3, P4 e P5 e do que elas alcançam. As quatro estão resolvidas e nada regrediu.

**Base:** `npm run build` ok, com o servidor parado. `e2e/ecossistema-flow.mjs`: tudo passou, sem erros no console. `npm run typecheck` e `npm test` (233) não foram repetidos nesta rodada: o PM informou que passaram neste mesmo código.

| Problema | Resultado | Como foi verificado |
|---|---|---|
| P1 · porcentagem da meta | Resolvido | 17 pares de valor e meta na carta em foco. `4.8` de `5` mostra 96%, `1.200` de `2.400` 50%, `5%` de `5%` 100%, `99,9%` de `100%` 99%. Acima da meta, unidades diferentes, texto não claro ou campo vazio: sem barra nem porcentagem |
| P2 · texto fora do cabeçalho e do rodapé fixos | Mantido | Decisão do PM; não retestado |
| P3 · botão voltar cortado | Resolvido | Palavra única de 80 letras quebra dentro do botão a 390 px, no produto e no squad |
| P4 · mensagem ao falhar a remoção | Resolvido | Carta e produto, com erro 500, sem conexão e erro com texto da API: mensagem certa e sheet aberta. Ao salvar, continua "Não deu para salvar". Remover de novo uma carta, depois da falha, funciona |
| P5 · plurais no resumo da pilha | Resolvido | 6 decks na tela: "2 visões · 2 propostas de valor", "2 problemas · 1 gap", "2 concluídos · 1 planejado", "3 pesquisas", "2 em uso", "2 validando" |

**Botão voltar nas outras telas (P3):** squad, deck do squad, perfil, time, iniciativas, mesa da iniciativa e as quatro telas de administração, a 390 e 1280 px. Com nomes comuns, posição e tamanho são idênticos aos do CSS anterior, comparado na mesma página. Só muda quando o nome passa de uma linha.

### Problemas

**P6 · Detalhe · já existia, fora desta mudança · Gestão de time rola na horizontal com nome de squad muito longo · `dev-frontend`**
1. Crie um squad cujo nome seja uma palavra só, de 80 letras. Abra Gestão de time a 390 px.
2. Esperado: sem rolagem horizontal. Obtido: a página fica 275 px mais larga que a tela. Com o CSS anterior do botão o resultado é o mesmo; com nome comum não há rolagem.

### Não testado

- Botão voltar nas telas de análise e de momento da iniciativa, que usam o mesmo componente.
- Os outros roteiros de `e2e/`, porque a única mudança que alcança outras telas é o CSS do botão.
- Safari, Firefox, celular físico e leitor de tela, como na rodada 1.

## Rodada 3 · 26/12/2026 · **APROVADO**

Conferência da junção com a `main`, que já tem Posições e níveis. As duas funcionalidades convivem e nada da `main` foi desfeito.

| O que | Resultado | Como foi verificado |
|---|---|---|
| Diff só com o Ecossistema | Passou | `git diff origin/main`: nenhum arquivo removido; Posições, `components/admin` e `scripts/` idênticos à `main`; em `lib/validation.ts` só há adições |
| Tabelas das duas em `schema.prisma` e `schema.sql` | Passou | `schema.sql` aplicado num banco vazio, sem erro; as tabelas `Eco*` e `Job*` ficam iguais às do `schema.prisma`. Da `main` para cá só se criam 3 tabelas, nada é apagado ou alterado |
| `e2e/ecossistema-flow.mjs` | Passou | Tudo passou, sem erros no console |
| `e2e/posicoes-flow.mjs` | Passou | Tudo certo, sem erros no console |
| `e2e/marco1-flow.mjs` | Passou sozinho | Falhou uma vez em paralelo com os outros dois e passou 3 de 3 sozinho (ver P7) |
| `npm run build` sem `VERCEL` | Passou | Dev parado; não rodou `prisma db push` |
| Visual a 1280 e 390 px | Passou | Cabeçalho com a aba Ecossistema (manager e IC) e aba Posições e níveis: sem rolagem horizontal, sem texto cortado, sem erros no console |

`npm run typecheck` e `npm test` (244) não foram repetidos: o PM informou que passaram neste mesmo código.

### Problemas

**P7 · Detalhe · já existia, só no teste · `marco1-flow.mjs` falha com o servidor de desenvolvimento frio e sob carga · `qa`**
1. Suba o dev do zero e rode os três roteiros ao mesmo tempo.
2. Esperado: o rascunho volta depois de recarregar. Obtido: campo vazio. O roteiro espera 0,9 s antes de recarregar, e a primeira compilação de `/api/drafts` levou 8 s. O código do rascunho não mudou nesta iniciativa.

**P8 · Detalhe · já existia, fora desta mudança · `schema.sql` está atrasado em relação ao `schema.prisma` · `dev-backend`**
Faltam nele tabelas e colunas antigas (perfil, squads, eventos, conta), também na `main`. As tabelas das duas iniciativas estão completas. O build não usa esse arquivo.

### Não testado

- Build com `VERCEL_ENV=production` e o envio das tabelas ao banco de produção.
- Os demais roteiros de `e2e/`, Safari, Firefox, celular físico e leitor de tela.

## Rodada 4 · 26/12/2026 · **APROVADO**

Conferência curta da junção com o PR 151, que refez o cabeçalho no celular e mudou a margem do `QuestionDeck`. As três abas convivem com o cabeçalho novo e nada quebrou. Restam dois detalhes.

| O que | Resultado | Como foi verificado |
|---|---|---|
| Cabeçalho, manager e IC | Passou | Time, perfil, iniciativas, ecossistema e deck do ecossistema em 320, 359, 360, 390, 480, 481, 640, 641, 768, 1024 e 1280 px, medidos no navegador: três abas inteiras, sem rolagem horizontal, sem texto das abas cortado, sem sobreposição, aba ativa certa. Imagens olhadas em 320, 390, 640, 768 e 1280 px |
| Toque de 44 px no celular | Passou | Todas as abas têm 44 px de altura até 640 px. Acima disso, 40 px, como na `main` |
| 320 px | Passou | Ecossistema vai para uma segunda linha dentro da barra, inteira. O mesmo vale para o manager até 359 px |
| Nome longo de projeto | Passou | Até 640 px termina em reticências, como o PR 151 definiu; em 1280 px aparece inteiro |
| Decks de criar produto e carta, 390 e 1280 px | Passou | Todos os passos até o resumo. As cartas de trás não encostam mais no título; sem rolagem horizontal |
| `e2e/ecossistema-flow.mjs` | Passou | Tudo passou, sem erros no console |
| `npm run build` sem `VERCEL` | Passou | Dev parado; não rodou `prisma db push` |

`npm run typecheck` e `npm test` não foram repetidos: rodam com o PM.

### Problemas

**P9 · Detalhe · desta iniciativa · A terceira aba acrescenta uma linha ao cabeçalho em tablet · `dev-frontend`**
1. Abra o Ecossistema a 768 px como manager.
2. Esperado: papel e avatar à direita, como em 1280 px. Obtido: caem sozinhos numa terceira linha, à esquerda, e o cabeçalho tem 175 px. Com duas abas seriam duas linhas e 110 px. No IC passa de uma para duas linhas. Nada fica cortado. Causa: a versão compacta do PR 151 só vale até 640 px.

**P10 · Detalhe · só no código · Duas regras para a mesma barra de abas · `dev-frontend`**
`.coops-nav` (`styles/base.css`) e `.coops-hd--proj .coops-hd-nav` (`styles/profile.css`) valem juntas no celular. A segunda é mais específica e vence, então `width`, `flex`, `text-align` e `padding` da primeira não têm efeito. Dela só contam a fonte de 13 px até 480 px e a quebra de linha até 359 px, que são necessárias. O resultado na tela está certo; juntar tudo em `profile.css` evita confusão.

### Não testado

- Os demais roteiros de `e2e/` e os outros decks que usam o `QuestionDeck`.
- Build com `VERCEL_ENV=production`, Safari, Firefox, celular físico e leitor de tela.
