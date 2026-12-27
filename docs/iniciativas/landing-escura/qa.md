# QA: versão escura da landing

## Rodada 1 · 27/12/2026 · APROVADO

Conferido na branch `claude/project-thread-q71ddr` (`eae9edd`), com banco descartável e Chromium pelo Playwright, ao lado de `origin/main` rodando em outra pasta. Falta o teste no aparelho do Gabriel, que não dá para fazer aqui.

### Base

- `npm run typecheck`, `npm test` (456 testes) e `npm run build`: passaram, já com a última mudança de estilos.
- `e2e/landing-tema.mjs` (15 conferências) e `e2e/landing-flow.mjs` (108): passaram no servidor de desenvolvimento e na versão de produção (`next start`), sem erro no console.

### Critérios de aceite

| # | Critério | Resultado | Como foi verificado |
|---|---|---|---|
| 1 | Clara igual à que está no ar | Passou | Página inteira, lista e estados em 320, 390, 768, 1280 e 1440 px contra a `main`, com a posição e os estilos calculados de cada elemento. Sem contar o botão, nenhum pixel mudou até 768 px. A partir de 1280 px, os links do topo andam 50 px para a esquerda, para dar lugar ao botão. Em 320 px, o botão da barra ficou 16 px mais estreito, pelo mesmo motivo. |
| 2 | Sete blocos mantidos e distinguíveis | Passou | Fluxo e2e e imagens em 390 e 1280 px, lado a lado com o protótipo. |
| 3 | Pele, cabelo e cor das pessoas | Passou | Em 320, 390 e 1280 px, medi o desenho da cabeça a cada quadro, com todas as pessoas reagindo. O cabelo nunca passou do círculo: no pior caso sobrou 3,4% do diâmetro. Todos os círculos têm largura igual à altura. |
| 4 | Significado das cores | Passou | Pessoa, item escolhido e pontos da linha do tempo, nas imagens. |
| 5 | Contraste | Passou | 202 medições de tela (cerca de 22 mil textos) nas duas versões e três larguras: repouso, escolhido, apagado, mouse em cima, menu, erros, envio e "Cadeira reservada". O menor foi 4,94:1. Campos e botões se distinguem do fundo nas imagens. |
| 6 | Nada de fundo claro grande | Passou | Imagens da página inteira. A carta aberta do Ecossistema acende na cor do deck, como no protótipo. |
| 7 | Três cartas do Davi agrupadas | Passou | 492 conferências, nenhuma falha: seis ordens, botão, uma carta e depois o botão, viradas rápidas, desvirar e revirar, desfazer e mudar a largura. Seis larguras (320 a 1440 px), dois temas, mouse e toque. O mesmo roteiro na `main` acusa o defeito. |
| 8 | 320 a 1440 px, mouse, toque, teclado e movimento reduzido | Passou | Sem rolagem horizontal. O contorno do teclado aparece em todas as paradas da escura, com pelo menos 4,5:1 contra o fundo. |

O toque emulado não deixa o "mouse em cima" preso, como o aparelho deixa. Por isso forcei esse estado em cada uma das três cartas, em 320 e 390 px, nos dois temas: o deck ficou certo em todas.

### Outros pontos

- **Tema:** segue o aparelho, troca por clique e teclado, fica salvo ao recarregar e funciona sem armazenamento. Clique duplo volta ao mesmo tema.
- **Primeira pintura:** filmada com rede e processador lentos. A página vai da tinta de fundo direto para a cor certa, sem passar pela outra versão.
- **Ida e volta com `/entrar`:** o login não recebe nada do tema, e a landing volta na versão escolhida, também com voltar e avançar do navegador.
- **Lista de espera:** e-mail inválido, falta de aceite, nome longo, sem conexão, clique duplo (um envio só), sucesso e recarregar (a resposta continua lá).
- **Escopo:** nada em `prisma/`, `lib/` ou `app/api/`. Permissões não se aplicam.

### Problemas

Nenhum bloqueia. Todos são detalhes.

1. **O caso novo do e2e não pega o defeito no celular** (`dev-frontend`). Rode `BASE=<main> node e2e/landing-flow.mjs`. Esperado: falha em 1280 e em 412 px. Obtido: falha só em 1280, porque em 412 o cursor não termina sobre a carta. A correção está certa; é o teste que protege menos do que parece.
2. **O círculo do Theo no bloco 5 é reto embaixo** (`designer`). Abra "O que falta saber antes de desenhar?" e veja o avatar da carta do pedido. O corte vem da clara e está no protótipo, mas no escuro ele para um pouco acima da divisória. Vale decidir, já que o Gabriel pediu círculos redondos.
3. **Contorno do teclado parcialmente coberto no deck do Davi** (`dev-frontend`, já existe na `main`). Vire as três cartas em 1280 px e chegue à segunda com Tab. Esperado: contorno inteiro. Obtido: a terceira carta cobre o lado direito.
4. **Erro da lista fora da tela no celular** (PM, já existe na `main`). Em 390 px, envie a lista sem e-mail. O foco sobe para o campo, mas a mensagem fica no fim do formulário, fora de vista.

### Não testado

- Filtro escuro do Samsung Internet e o aparelho do Gabriel: só ele pode confirmar se o navegador respeita a página escura.
- Safari e Firefox: os testes rodaram só no Chromium.
- Lista de opções aberta do campo "Tamanho do time": é desenhada pelo sistema. Conferi o campo fechado e o `color-scheme`.
- Leitor de tela real.

`public/teste-escuro.html` e `public/landing-escura.html` são temporárias e precisam sair antes do merge.

## Rodada 2 · 27/12/2026 · APROVADO após correção

**Parecer final, em `a489313`: APROVADO.** Os critérios 2 e 8, que tinham falhado, passaram no reteste.

- **Problema 1, resolvido.** Com o filtro e movimento normal, abri a lista pelos três botões (abertura, barra e convite) e fechei no X, em 390 x 844, 844 x 390 e 1280 x 900. Nas nove vezes ela abriu no pé da tela, com título e X à vista, e a página ficou na mesma altura. As capturas estão certas.
- **Problema 2, melhorou e não bloqueia.** Mesma medida ao tocar nas pessoas, com processador 4x mais lento e densidade 3: 28 quadros por segundo com o filtro (eram 17 a 23), contra 49 sem ele. Falta sentir no aparelho.
- O PM rodou de novo typecheck, vitest e os três e2e da landing. O de filtro agora cobre abrir e fechar a lista. Só refiz o que está acima.

Abaixo, o parecer inicial sobre `f6e865f`, que tinha sido REPROVADO.

### Parecer inicial

Reteste do modo que resiste ao filtro do Samsung Internet (`f6e865f`), no build de produção, com a detecção simulada como em `e2e/landing-filtro.mjs`. Um problema bloqueia: com o filtro ligado, a lista de espera abre fora do lugar. O resto da aparência está certo.

Typecheck, 456 testes, build e os três e2e da landing foram rodados pelo PM e não repetidos.

### Critérios de aceite

| # | Critério | Resultado | Como foi verificado |
|---|---|---|---|
| 1 | Clara igual à que está no ar | Passou | Contra `bd5553d` rodando em outra pasta: 27 estados em 390 (toque), 768 e 1024 px, pixel a pixel, com posição, estilos e árvore de acessibilidade, mais a lista inteira em 390 px. Nenhuma diferença causada pela mudança. A escura sem filtro também não mudou, em 320, 390 e 1280 px. |
| 2 | Blocos, textos e interações mantidos | **Falhou com o filtro** | Problema 1. O resto passou: pessoas, papéis, usos, Davi, ficha, os oito decks e papel do convite, com o filtro contra a escura normal, em 320, 360, 390, 768, 1024 e 1280 px. |
| 3 | Pele, cabelo e cor das pessoas | Passou | Mesmos estados, comparados e olhados. |
| 4 | Significado das cores | Passou | Mesmos estados. |
| 5 | Contraste | Passou, por comparação | Não repeti a medição da rodada 1. Com o filtro, as cores saem iguais às da escura já medida, inclusive com mouse em cima, foco, erro e envio. |
| 6 | Nada de fundo claro grande | Passou | Imagens. |
| 7 | Três cartas do Davi agrupadas | Passou | Botão, desfazer e refazer nas seis larguras, com o filtro. |
| 8 | 320 a 1440 px, mouse, toque, teclado e movimento reduzido | **Falhou com o filtro** | Problema 1, com toque, mouse e nos dois modos de movimento. Sem rolagem lateral. O foco percorre a mesma ordem e aparece igual: 26 paradas em 1280 px e 23 em 390 px. |

### Problemas

1. **Bloqueia: a lista abre fora do lugar e a página volta ao topo** (`dev-frontend`).
   - Passos: filtro ligado, 390 x 844, movimento normal. Role até o convite e toque em "Quero entrar na lista". Também acontece pelo botão da barra, em 360 px e em 1280 px (medido com movimento reduzido).
   - Esperado: a lista sobe do pé da tela e, ao fechar, a página está onde estava (5755 px, como sem o filtro).
   - Obtido: a página corre até quase o topo por cerca de 1,3 s, com a lista fora de vista. Ela para 136 px acima do lugar: título e botão de fechar ficam fora da tela, o texto passa por cima da página e sobra uma faixa vazia embaixo. Ao fechar, a pessoa está no topo (136 px). Com movimento reduzido, a lista fica no lugar, mas a página também vai ao topo.
   - Causa: em `styles/landing-filtro.css`, a regra `:where(...)` dá `position:relative` a `.lista`. Ela vence o `position:fixed` que o navegador dá ao `dialog`, e a lista vira `absolute`.
   - Forçar `position:fixed` só no navegador de teste resolveu a rolagem. Tirar `.lista` dessa regra deve bastar.
   - O e2e não pega porque captura só o `dialog` e não olha a rolagem. Falta conferir, depois de rolar até o convite, que abrir e fechar a lista mantém `scrollY` e que ela fica no pé da tela.
2. **Importante: as pessoas em canvas perdem fluidez em processador lento** (`dev-frontend`).
   - Passos: 390 px, densidade 3, processador 4x mais lento, tocar nas cinco pessoas.
   - Obtido: 17 a 23 quadros por segundo com o filtro, contra 47 a 52 sem ele. No convite, quadros de 50 ms contra 17. Com densidade 2, 32 contra 54. Arrastar o Davi, cerca de 40 contra 57. Rolagem, papéis e página parada ficam entre 56 e 59.
   - Sem lentidão forçada, os dois modos dão 60. O canvas pesa mais que os filtros: escondê-lo leva de 17 a 40.
   - O teste desenha sem placa de vídeo, então vale a comparação, não o número absoluto. Sugestão: limitar a densidade do canvas a 2.
3. **Detalhe: traço um pouco mais macio** (`dev-frontend`). Com o filtro, os rostos pequenos do bloco 3 e o texto da carta inclinada escolhida, em 1280 px, perdem um pouco de nitidez. Só se nota ampliando.
4. **Detalhe, já existia:** "Copiar convite" diz "Link copiado" mesmo quando o navegador nega a cópia, e deixa um erro no console (`dev-frontend`).

### O que mais passou com o filtro

- Lista em 360 x 500, 844 x 390 e 1280 x 600: oito alturas de rolagem, erros de e-mail, aceite e conexão, nome longo, foco, envio, "Cadeira reservada", editar e fechar com Esc. Clique duplo envia uma vez só. A folha e o conteúdo dela saem iguais à escura; o defeito é a posição na página.
- Arrastar o Davi com o dedo em 360 e 390 px: mesmos meses com e sem o filtro.
- Camadas: menu, barra, anéis, deck, cartas viradas, confete e topo fixo da lista.
- Capturas durante o movimento: escolha de pessoa e virada dos papéis sem falha de cor ou de camada.

### Não testado

- Aparelho real com Samsung Internet: cores, fluidez e detecção só se confirmam nele.
- Lista com o teclado virtual aberto, Safari, Firefox e leitor de tela.
- Ligar ou desligar o filtro com a lista aberta.
