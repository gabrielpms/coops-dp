# A novidade abre o registro certo

Status: pronto para merge
Pedido em: 01/01/2027 · Branch: claude/project-thread-44kmvq · PR: https://github.com/gabrielpms/coops-dp/pull/209

## Pedido

Sugestão 12 de `docs/SUGESTOES.md`, aceita pelo Gabriel em 01/01/2027: "A novidade abre o registro certo: hoje quem recebe um comentário cai na lista e precisa procurar."

## Problema e objetivo

Quem recebe "Ana comentou em um check-in" toca na carta e cai na lista de Registros. A novidade sabe qual é o registro (`targetId`), mas o endereço dela leva só ao deck. Três coisas pioram a busca: o filtro salvo no navegador pode esconder o registro; registros de promoção e mérito chegam sem tipo nem título, de propósito, e a pessoa não sabe o que procurar; e um registro arquivado nem aparece em "Todos".

- **Necessidade:** ler o que me disseram e responder, sem procurar.
- **Objetivo:** da novidade ao comentário em um toque.
- **Como saber que deu certo:** mais respostas a comentários depois de uma novidade lida. A plataforma não mede isso hoje.
- **Estratégia:** usar a carta em foco que já existe, aberta na chegada, em vez de uma tela nova para o registro.

## O que entra

- Tocar em uma novidade de comentário abre Registros com o registro comentado já em foco, no ponto do comentário novo.
- O mesmo para a novidade de um registro novo ("Ana registrou um check-in"): é o mesmo endereço e a mesma causa.
- O filtro salvo não esconde o registro. A escolha da pessoa continua guardada para a próxima visita.
- Fechar volta para a lista, e recarregar não abre de novo.

## O que fica de fora

- Novidades de Skills, Jornada, Entregas e Brain gym, que continuam abrindo o deck. São outras telas, e nenhuma traz uma conversa. Viram sugestão.
- O botão "Comentar" e o campo do comentário: mudam na iniciativa "Padronizar abertura de detalhes".
- Os textos das cartas de Novidades.

## Critérios de aceite

1. Dado um comentário novo, quando a pessoa toca na novidade, então Registros abre com aquele registro em foco e o comentário novo à vista, sem outro toque, em 1280 px e 390 px. Vale para o IC e para o manager.
2. Dada uma novidade que junta vários comentários, então todos os novos se distinguem dos que a pessoa já tinha lido.
3. Dada a novidade de um registro novo, então ele abre em foco, a partir do começo.
4. Dado um filtro salvo que esconde o registro, então ele abre mesmo assim; ao fechar, a carta dele está na lista; na próxima visita, o filtro salvo é o de antes.
5. Dado um registro arquivado, então ele abre, e ao fechar a pessoa o encontra na lista de arquivados.
6. Ao fechar (X, Esc ou toque fora), a lista aparece com a carta do registro à vista e com o foco do teclado. Recarregar não abre de novo. Tocar na mesma novidade outra vez abre de novo.
7. Se a pessoa já está em Registros e toca em outra novidade, o registro certo abre.
8. Promoção e mérito continuam sem tipo, título nem identificador do registro na resposta de `/api/notifications`, inclusive no endereço da carta.
9. Um endereço com a novidade de outra pessoa, de outro perfil, ou que não existe abre a lista normal, sem erro e sem revelar nada.
10. Abrir Registros pelo perfil segue como hoje.
11. Com leitor de tela e teclado: o foco entra na carta ao abrir, e "novo" não é dito só pela cor. Com movimento reduzido, nada desliza.

## Design

Opções e comparação: [opcoes.html](opcoes.html). Protótipo do trecho que muda: [prototipo.html](prototipo.html) (a barra amarela não faz parte da plataforma; o palco de celebração e os ícones estão simplificados).

**Escolhida: a carta em foco de sempre, já parada no primeiro comentário novo.** Nada recolhe nem abre em seta: o registro fica inteiro, logo acima da conversa.

### Ao chegar

Em `EventosClient`, quando chega um `arrival` que não é nulo, antes de a tela ser pintada e nesta ordem:

1. **Filtro.** Se o filtro salvo mostra o registro, fica como está. Senão, a tela passa a "Todos", ou a "Arquivados" se ele estiver arquivado, só com `setFilter`, sem gravar em `localStorage` (não usar `pick`). O filtro salvo é lido no mesmo efeito, para não desfazer a troca depois.
2. **Lista.** Rola, sem deslizar, até a carta do registro ficar no centro da janela, e a carta recebe o foco com `preventScroll`. Assim a `FocusCard` devolve o foco a ela ao fechar, e não ao botão de Novidades. `lastEl` aponta para ela.
3. **Carta em foco.** Abre com `origin` igual ao retângulo dessa carta: a animação é a de quando se toca nela, e fechar volta para ela.
4. **Endereço.** `?novidade` sai com `history.replaceState`, sem nova entrada no histórico. O efeito depende do objeto `arrival`, e não do `id`, para a mesma novidade abrir de novo em outro toque. `refresh()` não reabre.

Se outro registro estiver aberto, ele dá lugar ao novo, sem animar a saída, e o texto do comentário em andamento é limpo, como já acontece ao abrir pela lista.

### Onde a carta para

| Caso | O que se vê |
|---|---|
| Comentário novo, registro que cabe na tela | Começo do registro e comentário juntos, sem rolagem |
| Comentário novo, registro longo | Já rolada: o primeiro comentário novo fica a 120 px do topo da carta (`scroll-padding` que `.coops-focus` já tem), ou no fim da rolagem, se não houver mais conteúdo abaixo |
| Vários novos | Para no **primeiro** novo, e a pessoa lê na ordem. Cada um tem o seu selo. Sem divisor nem contagem à parte |
| Registro novo, ou `newComments` vazio | Do começo, sem selo |
| Promoção e mérito, comentário novo | A mesma regra. O palco fica no lugar e segue animado: em geral cabe junto do comentário; em mensagem longa, está acima, ao rolar |
| Promoção e mérito, registro novo | Do começo, com o palco à vista |
| Arquivado | Abre na carta cinza, com "· ARQUIVADO" no topo. Ao fechar, a lista está em "Arquivados" |

A rolagem é imediata (`scrollIntoView({ block: 'start' })`, sem `smooth`), antes da animação de abertura: a carta já aparece no ponto certo.

### Comentário novo

- Selo **NOVO** à direita do nome, com o desenho do "NOVA" da carta de Novidades (`.coops-nvc__new`): texto `--paper` sobre `--ink-900`, `--fs-11`, `--font-mono`, em pílula. É texto de verdade e vem antes do nome no HTML, para o leitor de tela dizer "novo" primeiro.
- Fundo `--paper` cheio; os lidos continuam a 60%.
- Não se mexe nem some sozinho. Some ao fechar: abrir o mesmo registro pela lista não mostra selos. Publicar uma resposta não tira os selos dos outros.

### Topo fixo da carta

Quando o `h2` sai da vista, o topo fixo troca, nos mesmos 44 px, "DECK DE REGISTROS › CHECK-IN · 28 DEZ" por duas linhas: "CHECK-IN · 28 DEZ" e o título em negrito (`--fs-15`), cada uma cortada com reticências. Ao voltar ao começo, destroca. Vale para todo registro aberto, também pela lista, para a carta ter um comportamento só. O X não sai do lugar.

- A troca é de opacidade, 160 ms; na chegada já nasce trocada. Com movimento reduzido, sem transição.
- As duas linhas têm `aria-hidden`: o título já é o nome do diálogo.
- "· ARQUIVADO" entra no fim das duas versões, como na carta da lista.

### Foco e teclado

- Com comentário novo, o foco entra no **primeiro novo** (`tabIndex={-1}`); o leitor diz o nome do diálogo e, em seguida, "novo", quem escreveu e o texto. Sem comentário novo, entra na carta, como hoje.
- Esc, X e toque fora fecham como hoje. O anel de foco na carta da lista segue a regra do navegador (`:focus-visible`).

### Peças

| Uso | Peça |
|---|---|
| Carta em foco | `components/ds/FocusCard.tsx`, com uma propriedade opcional nova, `startAt` (ref do elemento): a carta rola até ele e lhe dá o foco, no lugar de `ref.current?.focus()`. Sem ela, nada muda nas outras telas |
| Selo | O estilo de `.coops-nvc__new` (`styles/novidades.css`), tirado de lá para uma classe que sirva aos dois, em vez de copiado |
| Topo fixo | Só em `EventosClient`. O CSS está marcado "NOVO" em `prototipo.html` (`.ev-hd`, `.ev-mini`, `.ev-new`, `.co[data-new]`) |

Nenhum token novo.

### Encontro com "Padronizar abertura de detalhes"

Não mexemos no botão "Comentar" nem no campo: no protótipo ele aparece só como lugar reservado. O que a novidade exige dele: os comentários continuam à vista na carta do registro, sem recolher, e a chegada **não** abre o campo. Se a conversa passar a abrir em uma carta própria, a novidade deve abrir essa carta, e esta seção precisa de revisão.

Atenção a um defeito de hoje: para quem não pode arquivar, o pé fixo (`coops-fx-foot`) aparece vazio e cobre o fim da carta. Só desenhar o pé quando houver botão nele.

## Contrato

O endereço leva o identificador da **novidade**, e não o do registro, para o critério 8 valer.

- `present()` recebe também `id` (opcional) e devolve, em `EVENTO` e `COMENTARIO`, `/p/<projeto>/pessoas/<pessoa>/eventos?novidade=<id da novidade>`. Sem `id`, o endereço de hoje. Os outros tipos não mudam. A cópia dos dados da pessoa (`lib/privacy/export.ts`) não mostra o endereço.
- `lib/notifications/arrival.ts`: `arrivalOf(userId, personId, id)` devolve `{ id, eventId, newComments: string[] } | null`. `id` é o da novidade, para a tela perceber uma segunda chegada. Nulo quando a novidade não existe, não é de `userId`, não é de `personId`, não é `EVENTO` nem `COMENTARIO`, ou quando o registro não é dessa pessoa.
- `newComments`: em `COMENTARIO`, os últimos `count` comentários do registro até `lastAt`, de quem gera novidade para `userId`: se quem recebe é a própria pessoa do perfil, os de qualquer outra; se é um manager, só os da pessoa (os de outro manager não o avisam, ver `notifyComment`); em `EVENTO`, vazio. O comentário é gravado antes de a novidade atualizar `lastAt`, então um comentário dela nunca fica depois.
- A página de Registros lê `searchParams.novidade` (ignora o que não for um texto só) e passa `arrival` ao `EventosClient`.

## Decisões

- 01/01/2027: sem discovery, porque o problema e a causa são conhecidos (PM).
- 01/01/2027: a novidade de registro novo entra junto, porque tem a mesma causa e a mesma solução (PM).
- 01/01/2027: promoção e mérito também abrem em foco. A caixa continua sem dizer o que é; quem toca já ia ver o registro na lista (PM).
- 01/01/2027: o título no topo fixo vale para todo registro aberto, e não só na chegada, para a carta ter um comportamento só (designer, confirmado pelo PM).
- 01/01/2027: o pé vazio da carta, para quem não pode arquivar, sai aqui (sugestão 31), porque cobria o comentário novo (PM).
