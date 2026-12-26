# QA: refino visual da landing

## Rodada 1, 26/12/2026: APROVADO

Commit `59cb5c0`, build de produção local, banco descartável, Chromium. Typecheck, testes de unidade, build e `e2e/landing-flow.mjs` foram rodados pelo dev e não repetidos aqui (o build de produção foi refeito para o teste).

### Critérios da hero

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou, pelo protótipo | O texto é centralizado, como na seção Design aprovada depois; o critério ainda diz "à esquerda" |
| 2 | Passou | Registros trocam e dão a volta; nunca mais de uma pessoa escolhida em passagens rápidas; sair volta ao começo; sem piscar entre carta e rosto |
| 3 | Passou | Toque, setas, Enter e Esc; com movimento reduzido, só troca por ação |
| 4 | Passou | Imagens de repouso iguais às do protótipo |
| 5 | Passou | 390 px: cinco pessoas, sem rolagem horizontal, ação termina em 383 px |

### Critérios dos outros blocos

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Ordem igual; linha do tempo anda, recomeça depois de dezembro, para ao sair e é arrastada; 25 cliques seguidos nos decks, 9 no botão dos papéis, perguntas até o fim e refazer duas vezes |
| 2 | Passou | Posição, tamanho, texto, fonte e cor de cerca de 80 elementos idênticos ao protótipo em 390, 768, 1280 e 1440 px |
| 3 | Passou | Conferência visual, bloco a bloco |
| 4 | Passou, com ressalva | Ver problema 1 |
| 5 | Passou | Imagens em repouso e em uso, lado a lado com o protótipo |
| 6 | Passou | 320, 390, 768, 1000, 1181, 1366x640, 1440 e 1920 px, sem rolagem horizontal nem texto cortado; a barra não cobre título ao navegar pelos links |

As únicas diferenças de imagem para o protótipo são o ângulo das cabeças, que estão em movimento, e 1 px nos links do rodapé.

**Lista:** validações, papel vindo do convite, envio, clique duplo (um envio só), e-mail repetido, rede fora, erro 500, fechar e reabrir, editar, recarregar, Esc, foco preso e devolvido: passaram. Depois do envio, reabrir mostra a confirmação.

**Teclado e leitura:** todas as paradas do Tab com foco visível e dentro da tela em 1280, 390 e 1366x640. Um h1, títulos em ordem. Textos com contraste de 4,5 ou mais. O cálculo automático não vale para o papel de caderno, conferido só a olho.

**Avatares:** 15 expressões olhadas, nenhuma estranha; sem tremor. Uso de CPU: 2% parado, 18% com o mouse andando, nenhum quadro com a aba oculta (simulada).

**Regressão:** 200 mil avatares sorteados geram o mesmo desenho antes e depois. Cadastro, hub, Time e perfil idênticos à `main`, pixel a pixel, e login também. `marco1-flow` passou. `time-flow` (linha 27) e `person-flow` (linha 12) falham igual na `main`: estão desatualizados.

### Problemas

1. **Importante, não bloqueia (dev-frontend).** De 380 a 480 px, o botão da barra fixa se estica e encosta na marca. Passos: abrir em 390 px e rolar até o bloco 2. Esperado: respiro entre "coops." e o botão. Obtido: 0 px de vão, botão com 288 px. O protótipo aprovado tem o mesmo defeito. Causa: `.lp .btn{flex:1}` até 480 px também atinge `.barra .btn`.
2. **Detalhe (dev-frontend).** Nome com mais de 120 letras devolve "Too big: expected string to have <=120 characters", em inglês. O campo também não tinha limite antes.
3. **Detalhe (dev-frontend).** Erro de envio ("Sem conexão", "e-mail já está na lista") continua na tela ao corrigir o e-mail ou ao fechar e reabrir, até o próximo envio.
4. **Detalhe (designer).** Em 1366x640, os rostos aparecem só pela metade na primeira tela. Igual ao protótipo.

### Não testado

- Firefox e Safari: não há navegador instalado. O controle da linha do tempo tem regras próprias para cada um.
- Celular de verdade e leitor de tela de verdade: só emulação e leitura da árvore de acessibilidade.

## Depois do parecer

Corrigidos pelo PM: o botão da barra fixa no celular (vão de 105 px em 390 e de 35 px em 320), o limite do nome e do e-mail no próprio campo, o erro que continuava na lista ao corrigir o e-mail ou reabrir, e "wish list" na mensagem de e-mail repetido. Com a `main` incorporada: tipos, 446 testes, build e as 106 checagens de `e2e/landing-flow.mjs` passaram. Os rostos pela metade em 1366x640 ficam como no protótipo aprovado.
