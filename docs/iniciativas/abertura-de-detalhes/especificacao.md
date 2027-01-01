# Abertura de detalhes

Status: pronto para merge
Pedido em: 01/01/2027 · Branch: claude/project-thread-hnbmc3 · PR: https://github.com/gabrielpms/coops-dp/pull/214

## Pedido

> Nada deve abrir em drop down informações adicionais ou detalhadas devem abrir como demais informaçoes na plataforma. Esse comportamento deve estar no design system tb

O Gabriel respondia à proposta da tag de posição no hero, em que uma carta abria dentro do hero e empurrava o perfil para baixo.

## Problema e objetivo

A plataforma abre o detalhe de quase tudo na carta em foco (`FocusCard`), mas a regra não está escrita. Sem ela, quatro pontos publicados abrem no lugar e empurram a tela, e propostas novas repetem isso.

- **Necessidade:** saber o que acontece ao tocar, em qualquer tela.
- **Objetivo:** um só jeito de abrir detalhe, escrito no design system e protegido por teste.
- **Como saber que deu certo:** nenhum ponto da plataforma expande informação no lugar. O teste falha se um voltar.

## A regra

| O que abre | Onde |
|---|---|
| Detalhe ou informação a mais de algo que está na tela | Carta em foco (`FocusCard`), a partir do elemento tocado |
| Formulário, escolha ou conversa | Painel que sobe da base (`BottomSheet`) |
| Explicação de um ícone ou título, em uma frase | Balão (`InfoTip`). Nunca leva dado que só existe ali |
| Área com conteúdo próprio | Outra tela |

Nada abre no lugar, empurra o que está embaixo ou promete um menu com seta para baixo. Dentro da carta em foco tudo está à vista: se for longo, ela rola. Responder ao que já está aberto, como comentar em um registro, fica na própria carta.

Não são detalhe, e continuam como estão: o menu da conta e o da landing (ações e navegação), os seletores de mês, ano e tamanho do time (escolha de valor em formulário) e a transcrição do vídeo (alternativa acessível). `InfoTip`, `NewsButton` e `AlertCenter` usam `aria-expanded` para abrir o balão e os painéis previstos na regra, e também continuam.

## O que entra

1. **Parecer da iniciativa:** "Suposições do agente" deixa de ser `<details>` e abre na carta em foco.
2. **Texto longo (`LongText`):** "Ver tudo" abre o texto inteiro na carta em foco, com a pergunta como título. Vale na mesa e em "Confere se entendi?".
3. **Participantes da iniciativa:** "e mais N" abre a carta em foco com todas as pessoas.
4. **Registro aberto:** o "Comentar" com seta some; o campo de comentário fica à vista na carta.
5. **Design system:** seção "Como os detalhes abrem" em `/ds`, com a regra e exemplos reais. O menu lateral da própria página deixa de abrir e fechar.
6. **PRD e instruções:** a regra entra na seção 4 do PRD e no `CLAUDE.md`, para o time de agentes segui-la.
7. **Teste** que barra `<details>` e `aria-expanded` fora das exceções acima.

## O que fica de fora

- Tag de posição (PR 200), ano da pessoa e carta do Ecossistema (PR 203): cada conversa já aplica a mesma regra.

## Critérios de aceite

1. Nos pontos 1 a 3, tocar abre a carta em foco; nada na página muda de lugar; Esc, Fechar e clique fora fecham, e o foco volta ao elemento tocado.
2. O texto inteiro, todas as suposições e todos os participantes aparecem na carta, sem outro botão para expandir. Conteúdo longo rola dentro dela.
3. Um texto que cabe não mostra "Ver tudo"; até 6 participantes, não há "e mais".
4. No registro aberto, o campo de comentário aparece direto; publicar vazio não grava; publicar funciona e o comentário aparece.
5. Manager e IC veem o mesmo comportamento. Iniciativa encerrada também abre os detalhes.
6. Em 390 px nada vaza nem corta, e os botões novos têm 44 px de toque.
7. `/ds` mostra a regra com exemplos que funcionam.
8. O teste falha se alguém acrescentar um `<details>` ou um `aria-expanded` fora das exceções.

## Design

Opções comparadas, a recomendada de cada ponto funcionando e a seção do `/ds` desenhada: [opcoes.html](opcoes.html), em 1280 e 390 px.

### O sinal

**Seta de ampliar**, de duas pontas na diagonal, depois do texto. Desenha o que acontece: a peça cresce e vem para a frente. Venceu o `+` (na Coops cria), os três pontos (menu), `↗` (outra aba), os dois cantos (não se entendem em 16 px), as cartas sobrepostas (parecem "copiar") e só o sublinhado (some na tag). Carta que abre inteira não leva o sinal, nem botão que faz uma ação ou sobe um painel.

Dois componentes novos, porque nenhuma peça atual serve à tag e ao texto:

- **`DetailMark`**, em `components/ds/icons/DetailMark.tsx`: 16 × 16 px, `viewBox="0 0 24 24"`, `stroke="currentColor"`, traço 2.4, pontas redondas, `aria-hidden`, classe `ds-mark`. Dois `path`: `M14 4h6v6M20 4l-6.5 6.5` e `M10 20H4v-6M4 20l6.5-6.5`.
- **`OpenDetail`**, em `components/ds/OpenDetail.tsx`, com o estilo em `styles/detail.css`: um `<button type="button" aria-haspopup="dialog">` com o texto e o `DetailMark`. Props: `look: 'tag' | 'text'`, `bg?: string` (só na tag) e as de botão, inclusive `ref`. Sem `aria-expanded`.

| | `tag` | `text` |
|---|---|---|
| Aparência | Pílula, altura mínima 34 px, `padding: 7px 14px`. Sem `bg`: texto `--paper`, borda 1.5 px `--ink-400`. Com `bg`: fundo cheio, texto `--ink-900` | Sublinhado de 1.5 px (`offset` 3 px), sem fundo, cor herdada |
| Texto | `--fs-14`, 600, `gap` de `--sp-6` até o sinal | igual |
| Toque | 44 px: `::after` com `inset: -6.5px 0` | `min-height: 44px` |
| Mouse | Borda `--lilac-300` na tag sem `bg` | só o sinal |

No mouse e no foco, as duas pontas se afastam 1,5 px na diagonal, em 350 ms `cubic-bezier(.34,1.56,.64,1)`, uma vez. Com `prefers-reduced-motion`, não se movem. Foco: contorno de 3 px, `--lilac-300` sobre a mesa e `--ink-900` sobre carta clara. A tag de posição do hero usa `<OpenDetail look="tag">`.

### A carta em foco

- **`FocusCard` passa a usar `createPortal(…, document.body)`**, como o `BottomSheet`. Hoje ela nasce onde é chamada; dentro de uma carta (`LongText`), o `transform` do hover prenderia a janela à carta.
- **Cor:** a da carta tocada. Com o gatilho direto na mesa, a do assunto, ou `--paper` se ele não tem cor.
- **Por dentro:** `coops-fx-body`; no topo, sobretítulo (`label(11, '0.08em')`) e `FocusClose`; depois `h2` (`--fs-28`, 800, `-0.02em`, 1.1); depois o conteúdo. Largura 560. O `ariaLabel` é o título.
- **Fechar:** Esc, Fechar e clique fora fazem a mesma animação de volta. Hoje o `FocusClose` das telas fecha sem ela. Para os usos novos, `children` da `FocusCard` aceita também `(close) => ReactNode`, e o `FocusClose` recebe esse `close`. Não é preciso mexer nas outras telas.
- **Foco:** vai para a carta ao abrir e volta ao gatilho com `focus({ preventScroll: true })`. Chame o `focus` no `onClose`, porque o Safari não foca botão clicado. Se o gatilho saiu da tela, o foco vai para a faixa ou a seção dele.
- **390 px:** margem de 16 px, altura até `100vh - 32px`, rolagem dentro da carta, topo preso.

### 1. Suposições do agente (`AnaliseClient`)

Última tag da linha de notas: `<OpenDetail look="tag">Suposições do agente · {n}</OpenDetail>`. Sai o `<details>`. Sem suposições, não há tag; sem notas, ela fica sozinha na linha.

Fica onde nasce a pergunta "posso confiar neste parecer?" e não ocupa linha nova em 1280. Perderam: a carta na grade (peso de resultado, "05" lido como nota, sozinha na segunda linha), o botão (disputa com "Ver ferramentas do momento") e a caixa com a primeira suposição (empurra as cartas).

Carta `--paper`, aberta a partir da tag:

- Sobretítulo: `ANÁLISE DO AGENTE › SUPOSIÇÕES`. Título: "Suposições do agente".
- Frase (`--fs-15`, 1.5): "Onde o contexto não dizia, o agente supôs. O parecer vale se as suposições valerem."
- `<ol>` com todas, na ordem do agente: número em mono (`--fs-13`, 700), texto `--fs-15` 1.5, 12 px em cima e embaixo, fio de 1.5 px em `--ink-900` a 20%. Mantém `PROSE`.
- No fim, `CoopsLink` "Ver o contexto na mesa →" para a mesa, `--ink-900`, 600, 44 px.

Junta-se a `body` como a chave `suposicoes`.

### 2. Texto longo (`LongText`)

O trecho continua cortado com reticências. Embaixo, `<OpenDetail look="text" aria-label={`Ver tudo: ${about}`}>Ver tudo</OpenDetail>`. O `::after` do botão cobre o `.ds-long` inteiro (`.ds-long` com `position: relative`, botão com `position: static`): tocar no texto ou na reticência abre a mesma carta, e para o teclado e o leitor de tela há um botão só. Só quando o texto não cabe, como hoje. Não há "Ver menos".

Props: `children`, `lines = 6`, `about: string` (vira obrigatória: é o título) e `kicker: string`. Sai a regra de `card.css` que para a inclinação com `aria-expanded`.

| Tela | `lines` | `kicker` |
|---|---|---|
| `ConfereClient` | 6 | `CONFERE SE ENTENDI? › RESOLVIDO COM O AGENTE` |
| `MesaClient` | 6 | `MESA › RESOLVIDO COM O AGENTE` |

Carta: origem é o `closest('.ds-card')`, ou o botão se não houver; cor é o `--card` dessa carta, lido com `getComputedStyle` ao abrir, ou `--paper`. Título: `about`. Texto inteiro em `--fs-16`, 1.6, com `pre-line` e `overflow-wrap: anywhere`. "Reabrir dúvida" e "Editar" continuam na carta de origem.

### 3. Participantes (`InitiativeTeam`)

No fim da lista, no mesmo lugar: `<OpenDetail look="text" aria-label={`e mais ${rest}: ver todos os participantes`}>e mais {rest}</OpenDetail>`. Saem o estado `all`, o "Ver menos" e `.co-team-more`.

Carta `--deck-agente`, a cor de "Quem participa?":

- Sobretítulo: `INICIATIVA › PARTICIPANTES`. Título: "{n} pessoas na mesa"; encerrada, "{n} pessoas participaram".
- `<ul>` com todos, na ordem da faixa, inclusive os seis já visíveis. Avatar de 44 px com borda `--ink-900`, nome `--fs-15` 600, sem cortar. Colunas `repeat(auto-fill, minmax(200px, 1fr))`: duas em 560 px, uma em 390.
- Sem "Editar" dentro: o botão já está na faixa.

Se a lista mudar com a carta aberta, ela mostra a lista nova e continua aberta, mesmo com 6 ou menos.

### 4. Comentários no registro (`EventosClient`)

Saem o botão `ev-com-tg`, a seta e o estado `comOpen`. Ordem, depois do fio:

1. Ícone de balão e `COMENTÁRIOS · {n}`, só leitura.
2. Os comentários, do mais antigo ao mais novo.
3. `TextArea compact`, `aria-label` e `placeholder` "Adicionar comentário", mínimo de 70 px. Sem foco automático, para o teclado do celular não subir ao abrir.
4. O erro, com `role="alert"`, ligado ao campo por `aria-describedby` e `aria-invalid`.
5. **Publicar** (`dark`, `compact`), logo abaixo do campo e fora do `coops-fx-foot`. Vazio: "Escreva o comentário para publicar." e o foco volta ao campo.

"Arquivar" ou "Desarquivar" fica sozinho no `coops-fx-foot`; sem permissão, o rodapé não aparece. O balão mantém a animação com o foco no campo (`.ev-com:focus-within .ev-com-ic`). `evComIn` sai. Registro de Entrega continua sem comentários.

### 5. Página `/ds`

Seção **"Como os detalhes abrem"** em Componentes, antes de "Mais informação", com a descrição "Informação a mais abre na carta em foco, por cima da tela. Nada abre no lugar nem empurra o que está embaixo." Entra em `GROUPS`; o conteúdo é `DetailDemo`, em `DsPieces.tsx` (cliente). Textos e desenho em `opcoes.html`, parte 6:

1. **O que cada sinal promete:** ampliar, carta, "i", botão sem sinal, seta para a direita.
2. **Exemplos que abrem**, com os componentes reais: `OpenDetail` nos dois jeitos, `LongText` e `Card`.
3. **Faça e não faça**, quatro pares: ampliar × seta para baixo; carta por cima × abrir no lugar; "Ver tudo" × "Ver mais +"; tudo à vista × sanfona dentro da carta. Os "não faça" são desenhos parados, sem `<details>` nem `aria-expanded`.
4. **A carta em foco por dentro:** cor, sobretítulo, título, conteúdo, caminho.

Menu lateral: cada `<details>` vira `<div className="ds-nav-g">` com o nome do grupo em um `<p>`, sempre aberto. Em `DS_JS`, a busca passa a procurar `.ds-nav-g` e saem as linhas que mexem em `open`. O texto de exemplo do `LongText` em `PileDemo` ("o texto inteiro está sempre na página") precisa mudar.

### Testes que mudam

- `e2e/iniciativas-acabamento.mjs`, B14: confere a carta que para de inclinar com "Ver tudo" aberto, o que deixa de existir.
- `e2e/iniciativas-textos-trava.mjs`: lê o texto inteiro no lugar; passa a ler na carta em foco.
- `e2e/eventos-flow.mjs`, `acertos-perfil.mjs` e `novidades.mjs`: tocam em `.ev-com-tg` ou "Comentar" antes de escrever.
- O teste novo precisa aceitar `aria-expanded` também em `InfoTip`, `NewsButton` e `AlertCenter`, além do menu da conta, do da landing e da transcrição.

## Decisões

- 01/01/2027: o padrão é a `FocusCard`, porque Skills, Entregas, Jornada, Brain gym, Registros, decks de squad e Ecossistema já abrem assim (PM).
- 01/01/2027: o balão `InfoTip` continua. O próprio Gabriel pediu a explicação ao passar o mouse nos sinais do Time (PM).
- 01/01/2027: o texto longo na mesa continua cortado em 6 linhas. O designer propôs 3, mas o pedido é sobre como abre, não sobre quanto aparece (PM).
- 01/01/2027: o sinal de "há mais para ver" é a seta de ampliar, igual em tags e textos; a seta para a direita continua a significar outra tela (designer e PM).
- 01/01/2027: a etiqueta da conversa no hero do perfil, que entrou na `main` durante este trabalho (PR 208), já abre a carta em foco e ganhou o sinal. A tag do nível recebe o mesmo sinal no PR 200 (PM).
- 01/01/2027: a carta aberta dos decks de squad ganha Fechar e topo preso, como as outras, porque contrariava a regra agora escrita (achado do QA, PM).
- 01/01/2027: "Inserir impacto" nas Entregas continua como está. É um formulário curto com botão de ação, não uma informação escondida (PM).
