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
