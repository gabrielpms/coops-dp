# Discovery: refino visual da landing

## Resposta curta

A página não tem conteúdo demais: tem **ênfase demais**. Quase tudo recebe cor, borda, giro e sombra ao mesmo tempo, então nada se destaca. Recomendo seis regras visuais para os sete blocos e a direção **C, "A mesa"**, para a hero. Confiança **alta** no diagnóstico, porque dá para contar, e **média** na escolha, que é de gosto e ninguém de fora viu.

Três direções navegáveis: [hero-opcoes.html](hero-opcoes.html) (`#a`, `#b`, `#c`).

## O que polui a hero

Contagem do que está visível em 1280 px, sem ícones, avatares nem texto só para leitor de tela.

| | Bordas | Cores de fundo | Tamanhos de texto | Giros | Sombras | Palavras |
|---|---|---|---|---|---|---|
| **Hoje** | 10 | 7 | 8 | 6 | 7 | 102 |
| **A** Depurada | 0 | 3 | 4 | 0 | 0 | 63 |
| **B** Baralho | 2 | 6 | 4 | 2 à vista | 0 (1 anel) | 60 |
| **C** A mesa | 0 | 2 | 4 | 0 | 0 | 57 |

1. **As pessoas não escolhidas também falam.** São sete cartas na tela, e só três são da Nina. As outras quatro disputam a leitura antes de alguém pedir.
2. **A mesma informação chega por três sinais.** Cor, ícone e rótulo em mono dizem "isto é um objetivo".
3. **A ligação é desenhada, não organizada.** Sete linhas tracejadas explicam o que a proximidade resolveria.
4. **O botão principal aparece duas vezes** na primeira tela, mais um com contorno.
5. **O crachá cobre a pessoa,** e o ícone da pista se mexe sem parar.

## O que polui os outros blocos, e o que muda com as regras

| Bloco | Evidência | Ganha | Perde |
|---|---|---|---|
| 2 Dor | Bloco com borda, mesa com borda e anel, papéis com sombra: três molduras | Os papéis viram a única coisa na mesa | A mesa roxa em relevo |
| 3 Pessoas | Palco com borda dentro de bloco com borda; três cartas de três cores cobrindo o avatar | A pessoa aparece inteira | Cor por tipo de carta |
| 4 Acompanhamento | Quatro selos com texto repetem as quatro cartas logo abaixo; quatro cores duas vezes | Os textos entram na carta ou no ponto da linha; a linha do tempo vira o centro | Os selos do alto |
| 5 Iniciativas | Três estilos de contorno (cheio, tracejado, menta) e duas notas no texto | Uma pergunta por vez | A nota do Claude sai do destaque |
| 6 Ecossistema | 32 bordas e oito decks coloridos ao mesmo tempo, cada um com pilha, em volta de uma carta também colorida | Cor só no deck aberto; as cartas seguem largas | O arco-íris de decks fechados |
| 7 Convite | O mais limpo; três fundos fortes disputam | Três portas iguais, cor ao passar o mouse | Cor fixa por papel |

As cartas, os avatares e o gesto de cada bloco ficam: sem eles, a página limpa viraria a de qualquer empresa.

## Seis regras para os sete blocos

1. **Cor: um fundo, tinta, papel e um destaque.** O destaque marca só o que está escolhido. Cor de deck aparece só quando identifica o deck, em um item aberto por vez (exceção: pontos da linha do tempo).
2. **Texto: três tamanhos por bloco.** Título, 18 e 15 px; a marca não conta. Um elemento pode subir para 28 px: o nome ou a frase do que foi escolhido. A fonte mono sai da landing.
3. **Uma moldura no máximo.** Nada de borda em carta: o contraste do fundo separa. Linha fina só entre linhas da mesma carta. Bloco escuro não tem mesa dentro.
4. **Tudo reto e sem sombra em repouso.** Giro é gesto: aparece ao mexer e assenta. Exceções: pilhas e os papéis soltos da Dor.
5. **Uma ideia por tela.** Título, até 20 palavras de apoio, uma ação e uma interação. O que não foi escolhido fica quieto. Espaço de 96 px entre blocos e 48 px dentro.
6. **Nada se mexe sozinho.** O movimento responde à pessoa, dura até 0,5 s e some com `prefers-reduced-motion`. A dica é texto comum e sai depois do primeiro uso.

As regras 1, 3 e 4 valem para a landing. Dentro da plataforma, as cartas seguem com cor e borda, como diz o PRD 4.1.

## Referências

**Vi as páginas de hoje,** em 1280 px (quatro telas) e a primeira tela em 390 px.

| Página | O que faz | Serve | Não serve |
|---|---|---|---|
| [Linear](https://linear.app) | Quase uma cor só; título médio; o produto é a única peça e some no fundo | Hierarquia por contraste de texto | Frio; tela densa que não se lê |
| [Notion](https://www.notion.com) | Título, uma linha, dois botões e uma peça grande; logo abaixo, três colunas só de texto | A ordem da hero e os textos sem caixa | Vídeo que roda sozinho |
| [Vercel](https://vercel.com/home) | Um símbolo, três blocos de texto, muito vazio | Coragem de deixar uma figura só | Abstrato: a Coops precisa mostrar pessoas |
| [Stripe](https://stripe.com) | Cor forte em uma forma só; o resto é branco | Concentrar a cor num lugar | Grade de cartões cheios, nosso problema atual |
| [Figma](https://www.figma.com) | Peças coloridas em grade reta, sem giro; pausa visível em tudo que anda | Muita cor funciona quando o alinhamento é rígido | Hero que troca sozinha |

Em comum: a primeira tela tem poucas peças, e uma manda.

**Boas práticas** (só li o texto):

- [NN/g, design minimalista](https://www.nngroup.com/articles/aesthetic-minimalist-design/): cada informação a mais compete com as que importam; enfeite conta como ruído.
- [NN/g, hierarquia visual](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/): até três tamanhos, até dois elementos grandes, poucas cores, e caixa só quando o espaço não basta.
- [Google, primeira impressão](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/): o julgamento estético sai em 17 a 50 ms, e página complexa parece menos bonita mesmo quando é familiar.
- [W3C, pausar e parar](https://www.w3.org/WAI/WCAG21/Understanding/pause-stop-hide.html): o que anda sozinho por mais de cinco segundos, ao lado de outro conteúdo, precisa de pausa. A pista de hoje repete sem fim.

## Caminhos para a hero

**A. Depurada.** A cena de hoje sem linhas, ícones, giros, bordas nem cartas das outras pessoas. Três cartas de papel seguem a pessoa escolhida, única em amarelo. É a mais barata. Risco: a melhora pode parecer pequena.

**B. Baralho.** Fundo papel, mensagem à esquerda e uma carta grande à direita: a pessoa em cima, o que a Coops guarda embaixo. Puxa-se a carta, clica-se nela ou se escolhe um rosto. É a que mais mostra "tudo é carta" e a que melhor explica o produto. Risco: perde a abertura lilás, mostra uma pessoa só em vez do time, e é a composição mais comum.

**C. A mesa (recomendada).** O fundo escuro da página vira a mesa do título, e o time está sentado nela. Quem é escolhido se levanta, e uma frase conta o que a Coops guarda. Sem cartas, sem caixas.
- Por que: o desenho **é** o título, depende dos avatares, que são só nossos, e já emenda no próximo bloco.
- Risco: a carta só aparece no bloco 2. É ali que a história a apresenta, mas, se fizer falta, a B é a alternativa.

Nas três, o topo perde o botão repetido. Proposta: ele volta ao topo quando o da hero sai da tela.

## O que ainda não sabemos

**Hipótese:** com a frase da C, quem não conhece a Coops entende que ela guarda registros das pessoas. Se estiver errada, a C precisa de um rótulo ou da carta da B. Teste barato, com três a cinco designers ou gestores que não conhecem o produto, cinco segundos em cada direção: "O que é isso?", "Para quem?", "O que você faria aqui?".

## Perguntas para o Gabriel

1. **Qual direção?** Recomendo a C. Dá para levar a carta da B para o bloco 3, Pessoas.
2. **"Estamos abrindo aos poucos" pode sair da hero?** Recomendo que sim: o botão fala em lista, e o convite no fim diz "avisamos quando abrir a sua vez".
3. **Decks fechados do Ecossistema podem ficar neutros, com cor só no aberto?** É a mudança mais visível das regras. Recomendo que sim, e mostro no protótipo do bloco antes de decidir.
