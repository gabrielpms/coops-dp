# Sinais no Time

Status: pronto para merge
Pedido em: 30/12/2026 · Branch: claude/project-thread-k21i8o · PR: https://github.com/gabrielpms/coops-dp/pull/193

## Pedido

Da fila do PM: a carta de cada pessoa em Time mostra quem precisa de atenção e por quê, como saúde baixa ou muito tempo sem check-in. A saúde só aparece para quem pode vê-la.

Ajuste do Gabriel em 30/12/2026, depois de ver a primeira versão: "se a informação vir no card, essas coisas fossem ícones que, quando o usuário passa o mouse, aparece um hint [que] sobe. Os ícones poderiam vir abaixo da quantidade de anos da pessoa".

## Problema e objetivo

Hoje a carta em Time mostra cargo e skill. Para saber que alguém está mal ou ficou sem conversa, o manager precisa abrir perfil por perfil, e quem não reclama passa despercebido.

- **Necessidade:** perceber a tempo quem precisa de uma conversa.
- **Objetivo:** abrir Time e saber, em segundos, com quem falar primeiro e por quê.
- **Como saber que deu certo:** menos pessoas com 30 dias ou mais sem check-in. Os dados já existem, mas nada os conta: entra em "Contar os sinais de uso".
- **Estratégia:** usar só o que já é registrado, sem pedir mais nada a ninguém. Deixamos de fora nota ou ranking de pessoas.

## O que entra

1. **Sinal de check-in.** "Sem check-in há 42 dias", com 30 dias ou mais desde o último não arquivado. Quem nunca teve um, e está na Coops há 30 dias ou mais, mostra "Nenhum check-in ainda". Todo manager do projeto vê, como já vê os registros.
2. **Sinal de saúde.** O mesmo texto da carta Saúde do perfil ("Saúde em baixa", "Clareza de design em baixa"), com o ciclo da resposta e "Só você vê". Vale a última resposta, se for do ciclo atual ou do anterior e tiver alguma nota 1 ou 2; com várias, mostra a mais baixa. Só a liderança direta recebe.
3. **Filtro "Precisam de atenção · N"**, ao lado de "Todos". Dentro dele, primeiro quem tem sinal de saúde, depois quem está há mais tempo sem check-in. Sem sinal nenhum, o filtro não aparece.
4. **Ícones na carta.** Cada sinal é um ícone abaixo dos anos da pessoa, sem texto na carta. O texto completo aparece em um hint, que sobe a partir do ícone (desce se ele estiver no topo da tela), ao passar o mouse, tocar ou focar com o teclado.
5. **Explicação** em um "i" ao lado dos filtros: o que vira sinal e quem vê a saúde.
6. **Aviso à pessoa.** O acordo da saúde e, para quem já concordou, o topo do próprio check-in de saúde dizem que uma nota baixa aparece em Time só para a liderança direta.

## O que fica de fora

- Mudar a ordem em "Todos" e nos squads: cada pessoa continua onde o manager já a procura.
- Avisar por Novidade: primeiro ver se o sinal na tela basta.
- Escolher o prazo por projeto: começamos com 30 dias.
- Sinal de quem não respondeu à saúde: responder é escolha da pessoa, e cobrar isso contraria o acordo.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| O manager abre Time numa reunião e o ícone da saúde aparece para todos, ainda que sem o texto | Um manager relata, ou evita abrir a tela em reunião | Usar um ícone só, igual para os dois sinais |
| Quase todo mundo aparece no filtro, e ele perde sentido | N perto do total do time | Rever o prazo de 30 dias |
| A pessoa passa a responder só notas altas | Médias sobem sem outra mudança | Rever o texto e o sinal com o time |

Abre a linha do tempo da pessoa, que usa a mesma regra de quem vê a saúde.

## Critérios de aceite

1. Dado o último check-in há 30 dias ou mais, então a carta diz há quantos dias. Com 29, não há sinal. Um check-in novo tira o sinal; arquivar o último faz valer o anterior.
2. Dada uma pessoa sem nenhum check-in, então "Nenhum check-in ainda" só aparece com 30 dias ou mais de Coops.
3. Dada uma nota 1 ou 2 na última resposta do ciclo atual ou do anterior, então a liderança direta vê o sinal. Resposta mais antiga, ou sem nota baixa, não gera sinal, nem quando uma anterior era baixa.
4. **Sigilo:** para qualquer outro manager, inclusive quem criou o projeto quando há liderança, nada da saúde aparece no texto, na ordem, na contagem, no nome lido pelo leitor de tela nem nos dados que o servidor manda à página.
5. A liderança direta segue `lib/healthAccess.ts`. Trocar a liderança muda quem vê na hora.
6. Sem o acordo da saúde (`healthConsentAt` vazio), não há sinal, mesmo com respostas antigas. Retirar o acordo tira o sinal.
7. A própria carta ("VOCÊ") não mostra sinal nem entra na contagem.
8. O filtro mostra só quem tem sinal, com N certo, e volta para "Todos" se o último sinal some. Com ele ativo, "+ Membro" funciona como em "Todos".
9. Com e sem sinal, a carta continua abrindo o perfil. O nome acessível começa com "Abrir <nome>" e inclui os sinais.
10. IC continua indo de Time para o próprio perfil.
11. Cada sinal é um ícone abaixo dos anos, na mesma posição mesmo sem a data de entrada. O hint abre no mouse, no toque e no foco, sem abrir o perfil; fecha com Esc, ao sair e ao tocar fora; e aparece inteiro na tela, inclusive na primeira e na última coluna e em 390 px. O resto da carta abre o perfil; o alvo do primeiro ícone inclui os anos.
12. Funciona em 1280 px e 390 px, por teclado, com nome e cargo longos e os dois sinais juntos.

## Design

Protótipo: [prototipo.html](prototipo.html), com o estado anterior e três opções. Recomendada: **A · Traço em coluna**.

Sem área nova. Em `components/team/PersonCard.tsx`, à direita da faixa colorida, abaixo dos anos, um ícone por sinal, empilhados, saúde primeiro.

- **Ícone:** só o traço, sem disco, em `--ink-900`, a mesma tinta dos anos e do avatar (contraste de 8,3:1 no pior fundo, o coral). Continua com 16 px, de `SignalIcons.tsx`. O que distingue saúde de check-in é a forma, coração ou balão, não a cor.
- **Posição:** o fim do ícone coincide com o fim dos anos, e o primeiro começa 5 px abaixo deles. Entre os dois ícones, 8 px. Sem data de entrada, nada muda de lugar.
- **Toque:** dois alvos de 44 px encostados, sem sobreposição. O ícone fica fora do centro do alvo para o par ficar junto. O primeiro alvo cobre também os anos.
- **Hover, hint aberto e foco:** disco de 24 px em `--ink-900` a 14%. No foco, soma um anel de 2 px em `--ink-900`.
- **Hint:** visual do balão do `InfoTip`, com sombra menor. Nasce do grupo de ícones, para fora da carta, e não cobre os anos nem o outro ícone. Desce do grupo sem espaço acima. O da saúde tem o cadeado, o ciclo e "Só você vê".

O link da carta e os botões são irmãos, nunca um dentro do outro. Filtro com `FilterPill`; explicação com `InfoTip`, fora do `tablist`. Um exemplo com os dois sinais entra em `/ds`. Nenhum componente ou token novo.

## Contrato

- `lib/signals.ts`, puro e testado:
  - `type Signal = { kind: 'SAUDE'; text: string; cycle: string } | { kind: 'CHECKIN'; days: number | null }` (`null`: nunca teve)
  - `lowHealth(resposta): string | null`, usado também pelo perfil, no lugar de `DIM_LOW`
  - `checkinSignal`, `healthSignal` e a ordem do filtro
- `lib/teamSignals.ts`: `teamSignals(projectId, viewerId): Promise<Map<personId, Signal[]>>`. Decide quem pode ver com `healthViewers` e **só busca no banco a saúde das pessoas permitidas**. A saúde vem antes do check-in na lista.
- `TimePerson` ganha `signals: Signal[]`. Sem rota nova e sem mudança no banco.

## Decisões

- 26/12/2026: só a pessoa e a liderança direta veem a saúde (Gabriel).
- 30/12/2026: 30 dias sem check-in, porque a fila já trata o check-in como mensal (PM, a confirmar no PR).
- 30/12/2026: sem o acordo não há sinal, mesmo que a liderança ainda veja as respostas antigas no perfil. É um uso novo do dado (PM).
- 30/12/2026: quem já concordou não precisa concordar de novo, porque quem vê é a mesma pessoa. Lê o uso novo no topo do check-in de saúde (PM, depois do QA).
- 30/12/2026: ícones mais sutis e alinhados ao ano (Gabriel). Opção A do designer: só o traço, sem o disco escuro (PM).
- 30/12/2026: no hover, a carta com sinais sobe 2 px e não inclina. Com o movimento das outras cartas, os ícones fugiam do mouse (PM, depois do QA).
- 30/12/2026: ícones com hint abaixo dos anos, no lugar do texto (Gabriel). O hint também abre no toque e no teclado (PM).
- 30/12/2026: filtro em vez de reordenar as cartas (PM).
- 30/12/2026: sem discovery nem protótipo, porque a mudança cabe em componentes que já existem (PM).
