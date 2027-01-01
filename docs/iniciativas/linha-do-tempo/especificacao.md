# O ano da pessoa em uma linha do tempo

Status: pronto para merge
Pedido em: 01/01/2027 · Branch: claude/project-thread-ojl5yx · PR: https://github.com/gabrielpms/coops-dp/pull/208

## Pedido

Da fila do PM, antecipada pelo Gabriel em 01/01/2027: saúde, power ups, estudos e promoções da pessoa em uma linha só, como a landing já mostra. Hoje é preciso abrir um deck por vez. A saúde só aparece para quem pode vê-la.

No mesmo dia, entre três soluções, o Gabriel escolheu a **etiqueta da conversa no hero** ([opcoes.md](opcoes.md)).

## Problema e objetivo

Antes de uma conversa, o manager quer lembrar o que mudou com a pessoa. A história existe, mas está repartida em quatro decks, cada um com a sua ordem. Quem não tem tempo de abrir todos conversa sobre a última semana. A pessoa tem o mesmo problema ao contar o próprio ano.

- **Necessidade:** enxergar o caminho da pessoa, e não só o momento dela.
- **Objetivo:** abrir o perfil e dizer, em segundos, o que mudou desde a última conversa.
- **Como saber que deu certo:** mais check-ins que citam power ups ou estudos. A plataforma não mede isso; no beta, o sinal mais simples é perguntar a dois ou três managers se abriram o perfil antes da conversa e o que usaram.
- **Estratégia:** juntar o que já é registrado, sem pedir registro novo a ninguém. Deixamos de fora comparar pessoas e tirar conclusões ("melhorou por causa do curso"): a lista mostra os fatos em ordem.

## O que entra

1. **Uma etiqueta no hero do perfil**, na linha das que já existem.
   - Manager: "Conversa há 56 dias", com um ícone para cada tipo de coisa que mudou desde então (promoção, power up, estudo). Sem nada novo, só os dias. Sem nenhum check-in, "Nenhuma conversa ainda".
   - A própria pessoa: "Meu ano".
2. **Ao tocar, abre uma carta em foco** com uma lista em pé dos últimos 12 meses, do mais novo ao mais antigo. A última conversa aparece no ponto em que aconteceu: acima dela, o que mudou; abaixo, o resto do ano.
3. **O que conta como fato:**
   - Power ups e Brain gym: quando entrou e quando foi concluído. O curso que está nos dois aparece uma vez só, em Power ups.
   - Promoções: o registro, com o "de" e o "para".
   - Saúde: que houve um check-in, com a data. A nota e a observação ficam no deck. Com mais de um no mês, vale o último.
4. **O que ficou em aberto** na última conversa: quantos combinados e pedidos.
5. Cada linha leva ao deck de onde veio. O manager também pode abrir um novo registro dali.
6. **Data de conclusão** de power ups e estudos passa a ser guardada. Hoje só existe a data de entrada.

## O que fica de fora

- Entregas, feedbacks, méritos e mudanças de time: já têm a sua ordem em Registros.
- Anos anteriores: os decks e o histórico de ciclos continuam mostrando.
- O avanço mês a mês de um estudo: a plataforma só guarda o progresso de hoje.
- A lista na abertura do check-in: é o próximo passo natural, depois de ver se a etiqueta é usada.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| As conversas acontecem fora da Coops, e "há 200 dias" vira cobrança errada | Muita gente com a contagem alta em Sinais de uso | Mostrar só o que mudou, sem contar os dias |
| O manager se prepara em Time e não abre o perfil | Pouco acesso ao perfil antes de check-ins | Levar o resumo ao hint da carta em Time |
| O hero fica pesado com mais uma etiqueta | Reclamação, sobretudo no celular | Passar a função para a etiqueta de tempo de casa |

## Critérios de aceite

1. Dado um check-in não arquivado, o manager vê "Conversa há N dias", contando dias do calendário de Brasília. No dia: "Conversa hoje"; no seguinte, "Conversa ontem"; com mais de 365 dias, "Conversa há mais de um ano". Check-in com data futura não conta.
2. Sem check-in, o manager vê "Nenhuma conversa ainda". A etiqueta aparece mesmo sem fatos, e a carta leva ao primeiro registro.
3. A própria pessoa vê "Meu ano", sem contagem nem ícones. Sem nenhum fato e sem conversa, não vê a etiqueta.
4. Um ícone por tipo com fato posterior ao dia da última conversa, na ordem promoção, power up, estudo. Dois fatos do mesmo tipo são um ícone só. O nome lido pelo leitor de tela diz o que os ícones mostram.
5. A lista traz todos os fatos dos 12 meses, do mais novo ao mais antigo, com a última conversa no lugar certo. Se a conversa tem mais de 12 meses, ela fecha a lista. O que é do mesmo dia da conversa fica abaixo dela e não conta como novo.
6. A linha da conversa diz quantos combinados e pedidos seguem em aberto, com singular e plural certos. Sem nenhum, não diz nada.
7. Nada novo desde a conversa: a lista diz isso em uma frase, que não fala de saúde.
8. **Sigilo:** para quem não é a pessoa nem a liderança direta, nada da saúde aparece na etiqueta, na lista, nas frases, nos nomes lidos pelo leitor de tela nem nos dados enviados à página. Segue `lib/healthAccess.ts`, e trocar a liderança muda quem vê na hora. Sem o acordo, a liderança também não vê.
9. A saúde nunca muda a etiqueta, nem para quem pode vê-la. Na lista, tem cadeado e diz quem vê, sem nota nem observação. Elas também não vão nos dados desta lista.
10. Concluir um estudo ou power up cria o fato no dia. Voltar o progresso tira o fato, e concluir de novo usa a data nova. Editar a anotação não muda a data. O que já estava concluído antes desta entrega aparece só na entrada.
11. Um curso cadastrado como power up aparece uma vez. O que foi removido ou arquivado, e a promoção com data futura, não aparecem.
12. IC vê só a própria lista e continua sem abrir o perfil de outra pessoa.
13. Nada abre como dropdown: a etiqueta não tem seta para baixo, e dentro da carta nada se expande. A carta abre e fecha por toque, mouse e teclado (Esc inclusive), e o foco volta à etiqueta. Com muitos fatos, a lista rola dentro da carta, com o título e o botão sempre à vista. Textos longos quebram, sem cortar nem vazar.
14. Em 1280 e 390 px, com leitor de tela e movimento reduzido. Alvos de 44 px e textos com 11 px ou mais. As outras etiquetas do hero não mudam de lugar entre si.
15. A data de conclusão entra nos dados que a pessoa baixa.

## Design

[prototipo.html](prototipo.html): o seletor do topo troca o estado e a largura. O bloco "NOVO" do CSS pode ir para `styles/year-tag.css` como está; só usa tokens que já existem.

**Componentes:** `FocusCard` e `FocusClose` (`components/ds/FocusCard.tsx`), sem exceção: 560 px, `bg="var(--paper)"`, `origin` com a posição da etiqueta. Conteúdo em `.coops-fx-body`; o primeiro filho é o topo fixo e o pé usa `.coops-fx-foot`. `ButtonLink` `dark` `md` no pé, `CoopsLink` nas linhas, `SIGNAL_ICONS` para saúde e conversa (entram ali `POWERUP`, `ESTUDO` e `PROMOCAO`, com os traços do protótipo). Novo: só `YearTag`.

**Etiqueta**

- Ordem: skill principal, tempo de casa, **conversa**, "Mudar de squad". Primeiro o que informa, depois o que abre.
- 34 px à vista, como as vizinhas, e 44 px de toque, fundo `--paper`, borda 1,5 px, texto 14/600, ícones de 16 px sem cor. **Sem seta**: nada na plataforma abre como dropdown (Gabriel), e a seta para baixo prometia isso. Quem mostra que dá para tocar é a sombra sólida embaixo (3 px em `--ink-900`, 5 no hover, nenhuma ao apertar), sem ocupar largura. Se o texto não couber, quebra em duas linhas; os ícones não quebram. Não gira com o hover do hero, porque é clicável.
- Até 620 px, a linha das etiquetas ganha `margin-inline: -20px`. Com isso, "Meu ano" fica ao lado do tempo de casa, sem linha nova. Para o manager, a etiqueta soma uma linha de 44 px.
- Promoção é uma escada: as duas setas para cima da exploração pareciam um controle.
- Nome para o leitor de tela: "Conversa há 56 dias. Desde então: promoção, power up e estudo". `aria-haspopup="dialog"`, sem `aria-expanded`.

**Lista** (um só `<ol>`, com a conversa como item)

| | Data | Ícone | Texto | Linha |
|---|---|---|---|---|
| Com destaque | 13 px | 32 px, na cor do deck, com borda | 16/700 e detalhe 13, embaixo | respiro de 10 px |
| Antes da conversa | 13 px | 16 px, sem cor nem caixa | 14/600 e detalhe 13, ao lado se couber | respiro de 6 px, mínimo 44 px, tudo em 66% de `--ink-900` |
| Última conversa | 13 px | 18 px, `--lilac-300` | 15/700 e detalhe 13 `--lilac-200` | barra `--ink-900`, mínimo 56 px, avança 12 px de cada lado |

- Colunas: data 52 px, ícone 32, texto livre, seta 16, vãos de 12. Até 620 px: data 44 e vãos de 8.
- Com destaque: `isNew`, e **todas** as linhas quando não há conversa ou quando é a própria pessoa. Para ela, a conversa só marca o ponto.
- Data "24 nov". Na conversa com mais de 330 dias, o ano vai embaixo ("6 nov" e "2025"), para não confundir com o mesmo mês deste ano.
- Detalhe: "Entrou · " ou "Concluiu · " antes do `detail`. Espaço fixo em "20% hoje". Promoção: só o `detail`; sem ele, sem segunda linha.
- Saúde: cadeado e a mesma frase do deck de Saúde no perfil ("Só Davi e você veem"; "Só você e Helena Prado veem"; "Só você vê", sem liderança).
- Nome lido: "24 de novembro: Guilda de acessibilidade. Entrou · Projeto paralelo · 20% hoje. Ir para Power ups". Nos outros: "Abrir Brain gym", "Abrir Registros", "Abrir Saúde". Conversa: "6 de novembro: última conversa. 2 combinados em aberto. Abrir Registros".

**Textos da carta**

| Quem e quando | Título | Frase acima da lista | Botão do pé |
|---|---|---|---|
| Manager, com novidades | O que mudou desde a conversa | nenhuma | + Novo registro |
| Manager, sem novidades | O ano de Davi | Nada novo em power ups, estudos e promoções desde a conversa. | + Novo registro |
| Manager, sem conversa | O ano de Davi | Depois do primeiro check-in, o que mudar fica no topo. | Fazer o primeiro check-in |
| Manager, sem conversa e sem fatos | O ano de Davi | Power ups, estudos e promoções de Davi aparecem aqui. Depois do primeiro check-in, o que mudar fica no topo. | Fazer o primeiro check-in |
| A própria pessoa | Meu ano | nenhuma | sem pé |
| A própria pessoa, só com a conversa | Meu ano | Seus power ups, estudos, promoções e check-ins de saúde aparecem aqui, do mais novo ao mais antigo. | sem pé |

- Título e frase seguem `news`, nunca a saúde. Se só ela mudou, vale "sem novidades", e a linha da saúde aparece com destaque para quem pode ver.
- Acima do título, 11 px mono: "DAVI ROCHA · ÚLTIMOS 12 MESES"; para a pessoa, "ÚLTIMOS 12 MESES". Título 28/800; até 620 px, 22.

**Comportamento**

- Fechar pelo X passa pelo overlay, como em `EcoFocus`, para a carta voltar à etiqueta com a animação. Esc, clique fora e volta do foco já vêm do `FocusCard`.
- **Power ups não tem deck:** a linha fecha a carta e, depois de o foco voltar, rola até a seção do perfil e a foca. Por isso o `id="power-ups"` e o `tabIndex={-1}` ficam. Saúde, Brain gym e Registros abrem o deck.
- O botão do pé leva a Registros com o deck aberto: `eventos?novo=1` abre a escolha do tipo e `eventos?novo=checkin`, as perguntas do check-in. Só para quem pode registrar. `EventosClient` ainda não lê esse parâmetro. Ele sai do endereço depois de lido, para não reabrir ao atualizar.
- Carregando e erro: não há estado próprio, porque os dados vêm com a página.
- Movimento: `coopsFocusIn` e `coopsFocusOut`, do `FocusCard`; no hover, a etiqueta sobe 2 px e a seta da linha anda 3 px. Com movimento reduzido, nada se move.

## Contrato

**Banco** (pronto): `StudyItem.completedAt` e `PowerUp.completedAt`, opcionais, com a regra em `lib/studyProgress.ts`.

**Funções puras, em `lib/yearLine.ts`** (mudam):

```ts
type YearKind = 'SAUDE' | 'POWERUP' | 'ESTUDO' | 'PROMOCAO';
type YearItem = {
  id: string; kind: YearKind;
  day: string;                            // AAAA-MM-DD, em Brasília
  step: 'ENTRADA' | 'CONCLUSAO' | null;   // só POWERUP e ESTUDO
  title: string;                          // saúde: "Check-in de saúde"; nos outros, o nome
  detail: string | null;                  // saúde: null; power up: "Mentoria · a cada 15 dias" ou "Projeto paralelo · 20% hoje"; estudo: "Livro · 60% hoje"; concluído: só o tipo; promoção: "De … para …"
  isNew: boolean;                         // day posterior ao da última conversa; false se não há conversa
};
type YearLine = {
  items: YearItem[];       // dos últimos 12 meses, do mais novo ao mais antigo
  talk: { day: string; days: number; combinados: number; pedidos: number } | null;  // última conversa, de qualquer época; combinados e pedidos em aberto
  news: Exclude<YearKind, 'SAUDE'>[];     // tipos com fato novo, na ordem PROMOCAO, POWERUP, ESTUDO
};
```

`months` e `kinds` saem dos dados enviados. Entrada e conclusão no mesmo mês: fica só a conclusão. Em aberto: o mesmo cálculo de `retomadaDe` (`lib/checkin.ts`), sobre os check-ins que não têm data futura.

**Servidor:** `personYear(personId, { isOwn, canSeeHealth })`, em `lib/yearLineData.ts`. Não busca notas nem observação da saúde, só data e id.

**Tela:** `components/person/YearLine.tsx` e `styles/year-line.css` (a seção) dão lugar a `components/person/YearTag.tsx`, com a etiqueta e a carta, e o CSS dela. No `ProfileClient`, entra só na linha das etiquetas do hero; fica o `id="power-ups"`, para onde a linha de power up leva. `EventosClient` passa a ler `?novo=1` e `?novo=checkin`. A tag de nível do PR 200 fica fora dessa linha, ao lado do cargo.

## Decisões

- 26/12/2026: só a pessoa e a liderança direta veem a saúde (Gabriel).
- 01/01/2027: últimos 12 meses no lugar do ano do calendário (PM).
- 01/01/2027: seção no perfil, e não mais um deck, porque o problema é ter de abrir decks (PM).
- 01/01/2027: marcar a última conversa. Não estava no pedido; é pequeno, fácil de tirar e responde à pergunta da landing (PM).
- 01/01/2027: sem o acordo, a liderança não vê saúde na linha, como nos sinais de Time (PM).
- 01/01/2027: guardar a data de conclusão, porque sem ela a linha só mostraria começos (PM).
- 01/01/2027: "Entrou em" no lugar de "Começou em", porque a data guardada é a de cadastro (PM).
- 01/01/2027: o Gabriel pediu para explorar mais soluções antes de receber propostas de interface, e recusou uma seção nova no perfil para posição e nível. A seção construída aqui fica suspensa; as opções e a recomendada (etiqueta da conversa no hero) estão em [opcoes.md](opcoes.md). Falta a escolha dele, e depois esta especificação muda.
- 01/01/2027: a etiqueta da conversa no hero, com a lista ao tocar (Gabriel, entre três opções).
- 01/01/2027: a saúde aparece na lista sem nota nem observação, para a carta poder ser aberta em uma conversa com a tela compartilhada (PM).
- 01/01/2027: combinados e pedidos em aberto entram agora. Era a informação a mais mostrada na proposta (PM).
- 01/01/2027: a tela não espera o PR 200, porque as duas etiquetas ficam em lugares diferentes do hero (PM).
- 01/01/2027: informação adicional ou detalhada abre como as demais da plataforma, nunca em dropdown (Gabriel). A carta em foco já seguia; saiu a seta da etiqueta.
- 01/01/2027: o botão do pé abre direto a escolha do registro, para não pedir um segundo toque em Registros (PM).
