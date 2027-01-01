# QA: Acertos em perfil e registros

## Rodada 1 · 01/01/2027 · APROVADO

Base: `npx next build` sem erros. `npm run typecheck` e `npm test` (853 testes) não foram repetidos pelo QA: o PM informou que passaram minutos antes, e o código do app não mudou desde então. Conferido no servidor de produção (`next start`) com o banco descartável.

O roteiro novo, `e2e/acertos-perfil.mjs`, terminou com 165 conferências certas e sem erros no console. Rodado contra a `main`, ele falha nos três problemas da especificação, como esperado.

### Critérios de aceite

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Manager no perfil de outra pessoa, em 1280 e 390 px: texto novo, sem botão, link ou foco na carta, e o texto encosta na base. Curso criado como power up entra no Brain gym, como o texto diz |
| 2 | Passou | IC e manager no próprio perfil: "+ Primeiro estudo" abre o próprio Brain gym, e "+ Conteúdo" abre as opções. Gravar um conteúdo é conferido em `person-flow` |
| 3 | Passou | Botões e destinos de Registros, Skills e Jornada conferidos para os dois; no diff, os textos dessas cartas não mudam |
| 4 | Passou | Os seis tipos, mais um registro arquivado, abertos por manager e IC: sem "Quem pode editar". Nada entrou no lugar |
| 5 | Passou | Quem registrou aparece uma vez; no feedback da própria pessoa, só na linha do autor ("você" ou o nome). Três registros sem autor conhecido (check-in, feedback e mérito de conta excluída) não deixam linha nem bloco vazio. Comentar, arquivar e desarquivar pela tela continuam valendo depois de recarregar; comentário vazio não passa e clique duplo publica um só |
| 6 | Passou | "Decks de João" e nome de 48 letras inteiro; "Meus decks" no próprio perfil, para IC e manager |
| 7 | Passou | 1280 e 390 px, com o nome de 48 letras da especificação: sem rolagem lateral, título inteiro, registros sem corte (também com autor de 96 letras sem espaço) e tocáveis com 44 px. Acima disso, ver o problema 1 |

Permissões na API: arquivar registro do manager dá 403 para o IC; arquivar e comentar são recusados para outro IC, para gestor de outro projeto (404) e sem sessão (401). Manager não adiciona ao Brain gym de outra pessoa (403). Nada foi gravado.

Regressão: `person-flow`, `eventos-flow`, `jornada-vazia` e `fechar-o-ciclo` passaram.

Diff: dentro do escopo, sem mudança em API, permissão ou `prisma/schema.prisma`. A página do design system mostra as duas versões da carta.

### Problemas

Nenhum bloqueia. Os dois primeiros já existiam na `main`.

1. **Detalhe, anterior (`dev-frontend`):** no perfil de outra pessoa em 390 px, a linha "Só {nome} e você veem" da carta de Saúde não quebra um nome longo. Passo a passo: manager abre o perfil de alguém com primeiro nome de 48 letras. Esperado: o nome quebra dentro da carta. Obtido: passa da borda da carta; com 55 letras, a página ganha 6 px de rolagem lateral (na `main`, 229 px, por causa do título). Sem essa linha, a rolagem some.
2. **Detalhe, anterior (`designer`):** para o IC, o registro que ele não pode arquivar termina com uma faixa de sombra e um espaço vazio abaixo de Comentários, onde ficaria o botão. Aparece também em registro com autor.
3. **Detalhe (PM):** textos antigos na documentação. `docs/PRD-Coops.md` (linha 342) ainda diz "Decks da {nome}", e `docs/design-system.html`, gerado por script, ainda mostra "Sugerir conteúdo".

### Não testado

- Os demais roteiros de `e2e/`: o GitHub roda todos no pull request.
- Erro da API ao arquivar: a mudança não toca nessa ação.

## Depois da rodada 1 · 01/01/2027 · conferido pelo PM

No GitHub, `jornada-vazia` falhou: o botão alcançado pelo teclado em 390 px parava 0,4 px além da borda da tela. A rodada 1 não viu porque o Chromium desta máquina posiciona a página de outro jeito. Causa: o `lineHeight: 1.2` novo no título dos decks. Reproduzido com o navegador do GitHub, corrigido tirando essa propriedade, sem mexer no teste. Com a correção, no mesmo navegador, `jornada-vazia` e `acertos-perfil` (que confere o nome longo) passaram, assim como tipos, testes e build.
