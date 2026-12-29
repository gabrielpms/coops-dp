# QA: faixa do vídeo na landing

## Rodada 1, 27/12/2026, commit 46fef80: REPROVADO

Um defeito, de correção pequena. O resto passou.

Base: `typecheck`, 470 testes, `build`, `landing-flow`, `landing-tema` e `landing-filtro` passaram.

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1. Uma chamada, com assunto e duração | Passou | Tela e nome acessível: "gestão de pessoas em 1min18" |
| 2. Só baixa quando a pessoa pede | Passou | Topo: 287 kB, nada do vídeo. Página percorrida: 356 kB, só a capa. Mouse e foco não pedem o vídeo. Fechar para o download |
| 3. Toca na página, com controles | Passou | Pausa, avanço, som, tela cheia, três formas de fechar, 25 aberturas seguidas, foco de volta à chamada |
| 4. Fim oferece a lista e ver de novo | Passou | Também em tela cheia. Fechar a lista devolve o foco à chamada |
| 5. Celular, teclado, movimento reduzido, rede ruim, texto | **Falhou no texto** | Problema 1. O resto passou: rede travada, derrubada e a 15 kB/s, arquivo ausente, 8 tamanhos de tela nas duas versões |
| 6. Só depois da correção de sigilo | Passou | O PR 169 está na `main` e neste ramo |

### Problemas

1. **Importante, `dev-frontend`: a Nina cobre a descrição em texto.** Abra o vídeo, vá até o fim e clique em "Em texto". Esperado: só o texto. Obtido: o avatar maior do fim fica por cima das cenas, em todas as larguras e nas duas versões. No modo do Samsung não acontece. O protótipo tem o mesmo defeito. Causa: `.lp .turma .maior` tem `z-index:2` e `.final` não isola a camada. Com `isolation:isolate` em `.tocador .final`, injetado no teste, o texto ficou por cima. Falta esse caso no `landing-flow`.
2. **Detalhe, `dev-frontend`: duplo clique na chamada abre o vídeo pausado.** O segundo clique cai na imagem e pausa. Igual no protótipo.
3. **Detalhe, PM: a capa e o vídeo mostram "Só a pessoa e o manager veem" na carta de saúde.** Depois do PR 169, o app diz "Só Davi e você veem" nessa carta. O sentido é o mesmo.
4. **Detalhe, a observar: quadro da abertura com a barra em 0:15.** Apareceu em uma captura, ao abrir em `/ds`. Não se repetiu em 24 aberturas na landing, em `/ds` e no protótipo.

### Também conferido

Contraste mínimo de 7:1 nos textos medidos; foco visível e preso; troca de tema pelo botão, e pelo sistema com o tocador aberto; "Ver como funciona"; convite; página do design system. Os blocos antes da faixa são idênticos aos da `main`; nos três depois dela, só diferença de até 1 px na altura.

### Não testado

- iPhone, Android e Samsung reais: som, tela cheia, início em 15,9 s e efeito do filtro no vídeo.
- Safari e Firefox: só há Chromium aqui.
- Leitor de tela real.

## Depois do parecer

O PM corrigiu os dois defeitos: "Em texto" agora cobre a turma no fim do vídeo, e o clique duplo na chamada abre tocando. Os dois casos entraram em `e2e/landing-flow.mjs`. Tipos, 470 testes, build e os três e2e da landing passaram. A frase "Só a pessoa e o manager veem" na capa e no vídeo é a de antes do PR 169; o sentido continua certo com a regra nova, e a frase muda quando o vídeo for regravado.
