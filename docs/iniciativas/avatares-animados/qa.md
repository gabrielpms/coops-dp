# QA: Avatares animados na plataforma

## Rodada 1 · 01/01/2027 · APROVADO

Base: typecheck, testes (918), build e `e2e/avatares-reagem.mjs` já tinham passado neste código, segundo o PM. O QA não repetiu os três primeiros. Testado no build de produção, porta 3202, com banco descartável e Chromium.

Além do roteiro, o QA rodou um roteiro avulso com mais cenários, citado abaixo como "avulso". Ele não ficou no repositório.

### Critérios da construção (opção 2)

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou, com o detalhe 1 | Roteiro. Avulso: apontar o próprio rosto, pessoa sem avatar escolhido, rolagem com o mouse parado |
| 2 | Passou | Avulso: seis rostos extremos (óculos escuros com chapéu e barba cheia, gorro com olhos sonolentos, piscada com cabelo repartido, entre outros) voltam ao mesmo desenho, letra por letra. Nas imagens, nada sai do rosto |
| 3 | Passou | Roteiro. Avulso: mesa de 9 pessoas com um sorriso só; banner do perfil e cabeçalho também como IC |
| 4 | Passou | Roteiro: listas de escolha, Administração, saúde, histórico de ciclos, convite pendente no perfil, nos decks e na mesa. Avulso: mesa grande do squad, barra fixa do perfil, editor de avatar, mesa só com convite pendente. Cadastro e celebração: só pelo código, que não liga o gesto neles |
| 5 | Passou | Roteiro. Avulso: clicar no ícone abre a dica sem navegar, com o rosto em repouso, no mouse e no toque |
| 6 | Passou | Roteiro. Avulso: tocar no rosto no meio do gesto abre a carta, com e sem sinal, em cerca de 50 ms |
| 7 | Passou | Roteiro. Avulso: preferência ligada desde o início, em Time, perfil e cabeçalho; o clique continua abrindo |
| 8 | Passou | Roteiro e diff: saiu só o `h06Wave` |
| 9 | Passou | Avulso: editar o avatar pela tela e salvar mostra o novo no cabeçalho sem recarregar, e ele continua depois. Trocar o filtro 12 vezes, ir e voltar 6 vezes, abrir e fechar folhas: ninguém fica preso |
| 10 | Passou, com o detalhe 1 | Contagem de quadros pedidos: zero em repouso, com o mouse parado em cima, com o menu da conta aberto e com a aba oculta. Uma escuta só, mesmo depois de ir e voltar |
| 11 | Passou | O diff não toca na landing. Ela não liga a escuta nova, e `landing-flow`, `landing-filtro` e `landing-tema` passaram |

Também conferido:

- **Clique no meio do gesto:** abre a carta com 30, 150 e 700 ms de gesto, com e sem sinal, na pessoa da mesa, com Ctrl e com Enter.
- **Menu da conta:** abre, fecha com Esc, com clique fora e com clique duplo.
- **Leitor de tela:** a árvore de acessibilidade da carta é a mesma parada e no gesto. Não foi usado um leitor de verdade.
- **E-mail do convite pendente:** não aparece no HTML nem nos dados do perfil e dos decks, nem no HTML de Time e da página do squad, para manager e IC.
- **Acesso:** sem sessão, o perfil leva ao cadastro e não entrega o nome. IC que tenta abrir o perfil de um colega volta ao hub.
- **Console:** sem erros nem avisos.
- **Diff:** dentro do escopo, sem API nova nem mudança em `prisma/schema.prisma`.

Regressão: rodada completa de `e2e/` no build de produção, 43 de 43 passaram, sem reexecução.

### Problemas

1. **Detalhe (`dev-frontend`): na borda de baixo da carta, o rosto fica a meio gesto.**
   - Passo a passo: em Time, no computador, parar o mouse nos últimos pixels de baixo de uma carta sem sinal. Ocorre a 2, 4 e 8 px da borda; a 9 px ou mais, não.
   - Esperado: o rosto sorri e para.
   - Obtido: a carta sobe 8 px, sai de baixo do mouse, desce e volta a subir (cerca de 25 trocas por segundo). O rosto fica no meio do caminho, e o laço roda enquanto o mouse estiver ali.
   - Origem: o salto da carta (`.coops-m:hover` em `styles/motion.css`) não mudou nesta entrega. O que é novo é o rosto acompanhar. Não foi comparado rodando a `main`.

### Não testado

- Firefox e Safari: não há nenhum instalado aqui.
- Celular de verdade: o toque foi simulado no Chromium, em 390 px.
- Leitor de tela de verdade, caneta e lentidão em aparelho simples.

## Depois da rodada 1 · conferido pelo PM

A revisão do designer achou um defeito que esta rodada não viu: no banner dos decks, as sobrancelhas saíam do rosto durante o gesto, porque o banner muda o ponto de referência de todo SVG dentro dele. Corrigido em `styles/motion.css`. O roteiro ganhou uma conferência da posição das sobrancelhas na tela, que falha sem a correção e passa com ela. Depois disso e de trazer a main, passaram typecheck, testes, build e `avatares-reagem`. A rodada completa de `e2e/` fica com o GitHub, no pull request.
