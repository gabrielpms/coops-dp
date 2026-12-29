# Fechar o ciclo

Status: no ar
Pedido em: 28/12/2026 · Branch: claude/project-thread-knc771 · PR: https://github.com/gabrielpms/coops-dp/pull/183

## Pedido

O Gabriel aprovou começar por "fechar o ciclo": o novo check-in abre com os combinados do anterior; ao encerrar uma iniciativa, a pessoa marca quem participou, confirma a entrega no perfil e diz se o resultado veio.

São duas partes independentes, entregues juntas: **C, check-in** e **E, encerramento**.

## Problema e objetivo

Uma conversa não puxa a seguinte, e uma iniciativa terminada não deixa nada em quem a fez. O check-in abre em branco, e o que foi combinado fica numa carta que ninguém reabre na hora certa. O botão "Finalizar e registrar no perfil" não registra nada no perfil (`api/initiatives/[id]/close`), e a plataforma nunca pergunta se o resultado veio. Isso é fato, está no código. Que as pessoas percam combinados e entregas por causa disso é hipótese: não há dado de uso.

- **Necessidade:** quem lidera e quem faz precisam que o que já foi registrado reapareça onde vai ser usado, sem depender da memória nem de escrever de novo.
- **Objetivo:** cada check-in continua o anterior, e cada iniciativa encerrada chega à trajetória de quem participou.
- **Como saber que deu certo:** parte dos check-ins com itens a retomar em que ao menos um foi marcado; parte das iniciativas encerradas com alguém marcado; parte dos "Ainda é cedo" que depois recebe resposta. A plataforma não tem painel para isso, mas os dados gravados permitem uma consulta.
- **Estratégia:** aproveitar registros que já são feitos, com quase tudo preenchido, em vez de criar lista de tarefas ou formulário. Deixamos de lado prazos, responsáveis e lembretes.
- **Troca entre produtos:** a iniciativa alimenta a trajetória em Pessoas. No sentido contrário nada passa: notas, feedbacks e saúde não saem do perfil.

Base: *UX Estratégico*, cap. 4 (a experiência é contínua); *Estratégia Jungle*, cap. 8 (rituais sustentam a troca de informação).

## O que entra

### C · Check-in

1. Ao abrir um novo check-in, se o último deixou algo, a **primeira carta** mostra os pedidos e os combinados em aberto, com a data desde quando cada um está aberto.
2. O manager marca cada um: **Continua** (já vem escolhido), **Feito** ou **Não vale mais**. Pode passar direto: nada se perde.
3. A mesma carta lembra, só para leitura, o que ficou anotado "para o próximo encontro".
4. Nas cartas de pedidos e de combinados, o que continua aparece no topo, e o manager só acrescenta o que é novo.
5. Ao registrar, o que continua passa a fazer parte do novo check-in, e o próximo retoma dali.
6. Na carta do check-in, a pessoa e o manager veem o que foi retomado e o resultado de cada item.

### E · Encerramento da iniciativa

1. "Finalizar iniciativa" abre um deck curto, no padrão dos outros, com quatro cartas:
   1. **Como essa iniciativa terminou?** Entregue, Entregue em parte ou Cancelada, e o aprendizado (opcional), como hoje.
   2. **Quem participou?** As pessoas do projeto. Quem abriu a iniciativa e quem está finalizando já vêm marcados.
   3. **O resultado veio?** Veio, Veio em parte, Não veio ou Ainda é cedo, e "O que mudou?" (opcional).
   4. **O que vai para o perfil?** O nome da entrega, já preenchido com o da iniciativa, e quem vai recebê-la.
2. Ao finalizar, cada participante ganha a entrega no próprio perfil, ligada à iniciativa, com "O que mudou?" como impacto.
3. Cada participante, menos quem finalizou, recebe uma Novidade. A pessoa pode editar a entrega, completar o papel dela e **tirar do perfil**.
4. A mesa da iniciativa encerrada mostra quem participou e o resultado. Com "Ainda é cedo", a lista de encerradas mostra "RESULTADO A CONFIRMAR", e a mesa tem "Contar o resultado", que também leva o impacto às entregas.
5. Reabrir e finalizar de novo traz o deck preenchido e atualiza as entregas, sem duplicar nem passar por cima do que a pessoa escreveu.
6. Cancelada: o deck pula para a carta final. Nada vai ao perfil.

## O que fica de fora

- **A pessoa marcar o que fez entre um check-in e outro:** muda quem escreve no check-in, que hoje é só o manager. Ela pode comentar na carta, como hoje.
- **Prazo, responsável, lembrete:** é outra solução. Só depois de ver se esta é usada.
- **Itens no radar:** são sinais para observar, sem ação.
- **Alterar a carta do check-in anterior:** é o histórico daquela conversa.
- **Editar um check-in já registrado e ligar um combinado a uma iniciativa.**
- **Participantes desde o começo e comentários na iniciativa:** próxima etapa. A tabela de participantes já serve a ela.
- **Levar o aprendizado ao Ecossistema:** a iniciativa guarda o produto como texto livre, sem ligação com o produto do Ecossistema. É preciso criar essa ligação antes. O aprendizado continua guardado na iniciativa e deixa de se perder ao reabrir.
- **Papel de cada participante no encerramento:** a própria pessoa completa, se quiser. Pedir de todos aumentaria o registro de quem finaliza.
- **Iniciativas já encerradas:** ficam como estão. Quem quiser reabre e finaliza de novo.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| A retomada do check-in vira cobrança | Só combinados são marcados, e pedidos ao manager seguem abertos | Pedidos aparecem primeiro e nenhum estado diz "não feito" |
| Itens do check-in continuam sem fim | O mesmo item em três check-ins | A data "desde" expõe o item antigo. Depois, sugerir encerrar |
| Alguém recebe no perfil o que não fez | Entregas tiradas do perfil logo depois | A pessoa é avisada e tira sozinha. Se for comum, pedir a confirmação dela antes |
| "Ainda é cedo" vira resposta padrão e ninguém volta | Encerradas há mais de um ciclo sem resultado | Um aviso no prazo certo, depois de ver o uso |

## Critérios de aceite

### C · Check-in

- **C1.** Dado um último check-in com 1 pedido, 2 combinados e 1 item para o próximo encontro, quando o manager abre um novo check-in, então a primeira carta mostra a data daquele check-in, o pedido, os dois combinados (todos em "Continua") e, sem opções, o item do próximo encontro.
- **C2.** Dado que ele marca um combinado como "Feito", o outro como "Não vale mais" e deixa o pedido, quando registra, então o novo check-in lista o pedido em PEDIDOS, não lista os dois combinados em COMBINADOS e mostra os três itens retomados com o resultado de cada um.
- **C3.** Dado o check-in do critério C2, quando o manager abre o seguinte, então só o pedido volta, com a data do primeiro check-in em que apareceu.
- **C4.** Dado que ele não mexe na primeira carta, quando registra, então todos os itens abertos passam ao novo check-in, junto com os que ele acrescentou.
- **C5.** Dado um item que continua, quando ele chega às cartas de pedidos ou de combinados, então o item está no topo, sem botão de remover. Ao voltar à primeira carta e marcá-lo como "Feito", ele sai dali. O resumo conta os que continuam e os novos.
- **C6.** Dado que não há check-in anterior, ou que ele não deixou pedidos, combinados nem itens para o próximo encontro, quando o manager abre um novo, então a primeira carta é a do tema, como hoje. Se só há itens para o próximo encontro, a carta aparece só com eles.
- **C7.** Dado que o último check-in foi arquivado, quando se abre um novo, então vale o anterior não arquivado.
- **C8.** Dado um rascunho com marcações, quando o manager fecha e reabre, então elas continuam lá. Se saiu um check-in novo nesse meio-tempo, a primeira carta mostra os itens dele, em "Continua", e o resto do rascunho se mantém.
- **C9.** Dado que outro manager registrou um check-in enquanto este escrevia, quando ele tenta registrar, então nada é gravado, a tela diz "Saiu um check-in novo enquanto você escrevia. Confira o que ficou em aberto.", volta à primeira carta com os itens atuais e mantém o que ele escreveu.
- **C10.** Com erro ou sem conexão, a mensagem aparece e nem marcações nem textos se perdem.
- **C11.** Tentar avançar sem tema leva à carta do tema, com ou sem a carta de retomada.
- **C12.** A pessoa vê os itens retomados e os resultados na própria carta de check-in, mas não registra check-in (403). Outro IC recebe 403; quem é de outro projeto, 404.
- **C13.** Check-ins antigos abrem como hoje, sem bloco de retomada. Feedback, promoção, mérito e mudança de time não mudam.
- **C14.** Em 390 px, com 10 itens e textos de 300 caracteres, tudo se lê e se marca sem rolagem lateral, com alvos de 44 px. Por teclado, cada item é um grupo de opções com nome, e o foco é visível. O estado não depende só da cor.

### E · Encerramento

- **E1.** Dado uma iniciativa aberta por Ana, quando Bruno toca em "Finalizar iniciativa", então o deck abre em "Como essa iniciativa terminou?", e em "Quem participou?" Ana e Bruno já estão marcados e as outras pessoas do projeto aparecem desmarcadas.
- **E2.** Dado Entregue, Ana e Bruno marcados, "Veio" e "O que mudou?" preenchido, quando Bruno finaliza, então o deck de Entregas de cada um tem uma entrega Entregue, com a data de hoje, o nome confirmado, a iniciativa ligada e o impacto escrito.
- **E3.** Ana recebe a Novidade "Bruno colocou uma entrega no seu perfil", com o nome da entrega, que abre as Entregas dela. Bruno não recebe.
- **E4.** Ana edita a entrega como qualquer outra. Em "Tirar do perfil", com confirmação, a entrega some de Entregas e de Registros e a Novidade não lida sai da caixa. Manager e outros não podem tirar (403).
- **E5.** Dado "Cancelada", então as cartas de participantes e resultado não aparecem, a última carta diz que nada vai ao perfil, e nenhuma entrega é criada.
- **E6.** Sem ninguém marcado, dá para finalizar, e a última carta avisa que nada vai ao perfil. Sem escolher o resultado, não dá para avançar, e a carta diz por quê. Com alguém marcado e o nome da entrega vazio, também não.
- **E7.** A mesa encerrada mostra como terminou, quem participou, o resultado, o que mudou e o aprendizado. Iniciativas encerradas antes desta mudança abrem como hoje, sem linhas vazias.
- **E8.** Dado "Ainda é cedo", a carta em Encerradas mostra "RESULTADO A CONFIRMAR" e a mesa mostra "Contar o resultado". Ao responder, o resultado muda na mesa e o impacto chega às entregas criadas no encerramento que ainda não têm impacto próprio.
- **E9.** Dado que Ana escreveu o próprio impacto, título ou papel, quando a iniciativa é reaberta e finalizada de novo, ou o resultado é contado depois, então o que ela escreveu não muda.
- **E10.** Reabrir não altera nenhum perfil e não apaga o que foi escrito. Ao finalizar de novo, o deck vem preenchido, ninguém recebe entrega repetida, e quem foi acrescentado recebe a sua. Quem foi desmarcado, ou se virou Cancelada, perde a entrega só se não mexeu nela.
- **E11.** Quem já tinha registrado uma entrega ligada à iniciativa não recebe outra, e a dela não muda. Quem tirou a entrega do perfil não a recebe de novo.
- **E12.** Clique duplo, ou duas pessoas finalizando ao mesmo tempo: só um encerramento vale. A outra vê "Esta iniciativa foi encerrada. Reabra para fazer mudanças.", a mesa atrás se atualiza e não há entrega repetida.
- **E13.** IC e manager do projeto finalizam. Quem é de outro projeto recebe 404, sem sessão 401, e marcar alguém de outro projeto é recusado (400) sem gravar nada.
- **E14.** A tela e a resposta do encerramento não trazem nada do perfil dos participantes além do nome. A exceção é a lista de entregas ligadas da mesa, onde cada um vê só as que já podia abrir: o manager, todas; o IC, as próprias.
- **E15.** Fechar o deck no meio e reabrir mantém o que foi preenchido. Com erro ou sem conexão, a mensagem aparece e nada se perde.
- **E16.** Em 390 px, com 30 pessoas no projeto e nomes longos, tudo se lê e se marca sem rolagem lateral, com alvos de 44 px. Por teclado, cada pessoa é uma caixa de marcar com nome e foco visível.

## Design

Telas existentes, sem protótipo.

### C · Check-in

Em `EventDeck.tsx`, mais uma carta no deck de perguntas, com `QuestionDeck`, a linha do `ListEditor` e `FilterPill as="radio"` para os três estados, abaixo do texto.

- **Carta:** fundo `var(--deck-agente)`. Título "Como ficou o que vocês combinaram?". Apoio "Do check-in de 14 de dezembro. O que você não mudar continua em aberto." Grupos "PEDIDOS DE {NOME}", "COMBINADOS" e "PARA ESTE ENCONTRO". Em cada item, "desde 14 de dezembro".
- **Só com itens do próximo encontro:** título "O que ficou para este encontro?", apoio "Do check-in de 14 de dezembro."
- **Cartas de pedidos e combinados:** rótulo "CONTINUAM · N" acima das linhas de leitura.
- **Carta em foco** (`EventosClient.tsx`): bloco "RETOMADO DO ÚLTIMO CHECK-IN · N DE M FEITOS", antes de PEDIDOS, com o resultado escrito em cada item.
- As cartas do deck têm todas a altura da maior. Usar `size` nas cartas do check-in para uma lista longa não esticar as outras.

### E · Encerramento

- **Deck:** componente novo `components/initiative/CloseDeck.tsx`, que substitui a ficha de `MesaClient.tsx`, com `BottomSheet`, `QuestionDeck` e `useDeckDraft` (escopo `initiative-close`, entidade: id da iniciativa). Modelo: `DeliveryDeck.tsx`. Ao reabrir uma iniciativa, o deck parte dos valores do último encerramento. Tag "INICIATIVA · FINALIZAR".
- **Carta 1:** `var(--lilac-300)`. "Como essa iniciativa terminou?" e o campo "O que ficou de aprendizado? (opcional)".
- **Carta 2:** `var(--deck-agente)`. "Quem participou?" Apoio: "Cada pessoa marcada recebe esta entrega no próprio perfil. Ela pode ajustar ou tirar." Chips com `role="checkbox"` e `aria-checked`, marcados primeiro na abertura, sem mudar de lugar ao tocar. Com mais de 12 pessoas, um campo "Buscar pessoa".
- **Carta 3:** `var(--deck-skills)`. "O resultado veio?" Apoio: "Se ainda não dá para saber, você conta depois, na mesa." Opções em `FilterPill as="radio"` ou `chipStyle`, como nos decks vizinhos, sem nada marcado. Erro: "Escolha uma opção para seguir." Campo "O QUE MUDOU? · OPCIONAL", com "Um número ou um sinal concreto."
- **Carta 4 (resumo):** `var(--lilac-300)`. "O que vai para o perfil?" Campo "NOME DA ENTREGA" preenchido, e `SummaryRow` com quem recebe, como terminou e resultado. Sem participantes ou Cancelada: título "Confere o encerramento?" e a frase "Nada vai para o perfil de ninguém." Botão final "Finalizar e registrar no perfil", ou "Finalizar" quando nada vai ao perfil.
- **Mesa encerrada:** abaixo da linha "ENCERRADA · …", linhas com rótulo PARTICIPARAM, RESULTADO e APRENDIZADO. O botão "Contar o resultado" (ou "Mudar o resultado", quando já há um) abre um `BottomSheet` só com a carta 3.
- **Lista:** em `IniciativasClient.tsx`, `CardTag` "RESULTADO A CONFIRMAR" na carta encerrada.
- **Entregas:** na carta em foco da própria pessoa, "Tirar do perfil" ao lado de "Editar entrega", com confirmação na própria carta: "Tirar esta entrega do seu perfil?", "Tirar" e "Cancelar".

## Contrato

### C · Check-in

Sem mudança no banco: tudo cabe em `PersonEvent.data`, que é JSON.

`lib/checkin.ts`, puro e com testes, usado pela página e pela rota:

```ts
export type Lista = 'PEDIDO' | 'COMBINADO';
export type Estado = 'CONTINUA' | 'FEITO' | 'NAO_VALE';
export type ItemAberto = { lista: Lista; i: number; texto: string; desde: string }; // i: posição na lista do check-in; desde: AAAA-MM-DD
export type Retomado = { lista: Lista; texto: string; desde: string; estado: Estado };
export type Retomada = { eventId: string; date: string; itens: ItemAberto[]; proximo: string[] };
/** Último check-in não arquivado (maior `date`; no empate, maior `createdAt`). Nulo se não há ou se não deixou nada. */
export function retomadaDe(events: { id: string; type: string; date: Date; createdAt: Date; archivedAt: Date | null; data: unknown }[]): Retomada | null;
```

`desde` é a data do check-in, exceto nos itens que já vinham de antes. Como eles ocupam o começo de cada lista, na ordem de `retomados`, os primeiros usam o `desde` guardado ali.

**`POST /api/people/[personId]/events`**, só em `CHECKIN`, ganha um campo opcional:

```ts
retoma?: { eventId: string; itens: { lista: Lista; i: number; estado: Estado }[] } // até 200 itens
```

- O servidor lê o último check-in e monta os itens a partir dele; o texto nunca vem do navegador. Item sem estado conta como `CONTINUA`.
- Sem `retoma`, como numa aba antiga, tudo o que está aberto continua.
- Grava em `data`: `retomaDe` (id), `retomados: Retomado[]`, e `pedidos` e `combinados` com os que continuam primeiro e os novos depois. O limite de 20 vale só para os novos.
- Tudo numa transação que bloqueia a linha da pessoa (`SELECT … FOR UPDATE`), para dois registros ao mesmo tempo não retomarem o mesmo check-in.
- Resposta: 201 `{ event: { id } }`, como hoje.
- Erros novos: 409 com a mensagem do critério C9, se `retoma.eventId` não é o último; 400 "Dados inválidos", se um item não existe ou se repete. Os 401, 403 e 404 não mudam.

`eventos/page.tsx` calcula `retomada` e passa ao deck só para o manager. O rascunho guarda as marcações junto com o `eventId`; se for outro, elas são descartadas. As Novidades não mudam.

### E · Encerramento

**Banco**, só acréscimos, também em `prisma/schema.sql`:

```prisma
model Initiative {
  // …
  closeResult   String? // VEIO | PARTE | NAO | CEDO; nulo em Cancelada e nas encerradas antes disto
  closeImpact   String? // "O que mudou?"
  closeDelivery String? // nome da entrega confirmado no encerramento
  participants  InitiativeParticipant[]
}

model InitiativeParticipant {
  initiativeId String
  personId     String
  deliveryId   String?  // entrega criada pelo encerramento; nulo se a pessoa já tinha a sua. Sem relação
  createdAt    DateTime @default(now())
  @@id([initiativeId, personId]) // relações com Initiative e Person, onDelete: Cascade
  @@index([personId])
}
```

**`POST /api/initiatives/[id]/close`**

```ts
{ outcome: 'ENTREGUE' | 'PARCIAL' | 'CANCELADA'; note?: string /* 1000 */;
  participants: string[] /* ids de Person, até 100, sem repetir */; delivery: string /* 160 */;
  result: 'VEIO' | 'PARTE' | 'NAO' | 'CEDO' | null; impact?: string /* 1000 */ }
```

- Em `CANCELADA`, o servidor ignora `participants`, `delivery`, `result` e `impact`. Nos outros, `result` é obrigatório, e `delivery` também se houver participantes.
- 200 `{ ok: true }`. 400 com "Alguém da lista não está mais no projeto. Confira quem participou."; 409 da encerrada (`code: "CLOSED"`), como nas outras rotas; 401 e 404 como hoje.
- Numa transação que bloqueia a linha da iniciativa (`SELECT … FOR UPDATE`). As Novidades saem depois dela e nunca derrubam o encerramento.
- Regras em `lib/initiativeClose.ts`, com a decisão por pessoa em função pura e testada:
  - **Marcada, sem linha:** se já tem entrega ativa ligada à iniciativa, só cria a linha, com `deliveryId` nulo. Senão, cria a entrega (`ENTREGUE`, data de hoje, `impact`, `createdById` e `updatedById` de quem finalizou) e avisa.
  - **Marcada, com linha e `deliveryId`:** se a entrega foi tirada, não faz nada. Se está ativa, troca o título só se ainda é o `closeDelivery` anterior, e o impacto só se está vazio ou é o `closeImpact` anterior.
  - **Desmarcada:** apaga a linha. A entrega sai do perfil (`deletedAt`) só se está intocada: título, impacto e status iguais aos gravados pelo encerramento, sem descrição, papel nem links.
  - Linhas de quem saiu do projeto não mudam.
- Apaga o rascunho `initiative-close` de quem finalizou.

**`PATCH /api/initiatives/[id]/close`** `{ result, impact }`: muda o resultado de uma iniciativa encerrada e aplica a regra do impacto às entregas. 409 "Essa iniciativa está aberta. Finalize para contar o resultado." se aberta; 409 "Uma iniciativa cancelada não tem resultado." se cancelada.

**`DELETE /api/initiatives/[id]/close`**: muda só `status` e `closedAt`. O resto fica, para preencher o deck.

**`DELETE /api/people/[personId]/deliveries/[id]`**: só a própria pessoa (`ownerAccess`). Grava `deletedAt`. 200 `{ ok: true }`; 404 se não existe ou já saiu.

**Novidade:** tipo `ENTREGA` com `meta.kind: 'INICIATIVA'`, para a conta do participante. `present.ts`: título "{quem} colocou uma entrega no seu perfil", detalhe com o nome da entrega, link para as Entregas da pessoa.

**`mesa/page.tsx`** passa a `MesaClient`:

```ts
people: { id: string; name: string }[];  // pessoas ativas do projeto, por nome
suggested: string[];                      // quem abriu e quem está vendo, se forem pessoas do projeto
closing: { outcome: string | null; note: string; result: string | null; impact: string; delivery: string; participants: { id: string; name: string }[] };
```

## Decisões

- 28/12/2026 (PM): pedidos entram junto com combinados, embora a fila só cite combinados. O campo já promete acompanhamento, e retomar só um lado faria do check-in uma cobrança. Dá para retirar.
- 28/12/2026 (PM): "Continua" é o padrão, para que passar direto não apague um combinado em silêncio.
- 28/12/2026 (PM): o que continua é copiado para o novo check-in. Assim basta olhar o último, e arquivá-lo devolve a situação anterior.
- 28/12/2026 (PM): sem discovery e sem protótipo nas duas partes. A solução é conhecida e cabe em decks que já existem.
- 28/12/2026 (PM): é iniciativa, não aposta; não pede a análise estratégica completa.
- 28/12/2026 (PM): a entrega vai direto ao perfil de quem foi marcado, sem pedir a confirmação de cada um, para não criar uma pendência para o time todo. Em troca, a pessoa é avisada e pode tirar. É uma exceção à regra do PRD §7 de que só a própria pessoa registra entregas, e vale só no encerramento.
- 28/12/2026 (PM): "Entregue em parte" também vai ao perfil, como Entregue. O PRD não tem um estado para isso, e o que foi ao ar conta.
- 28/12/2026 (PM): "Ainda é cedo" existe porque o resultado quase nunca se sabe no dia do encerramento. Sem ela, a pergunta receberia respostas inventadas.
- 28/12/2026 (PM): nada vem marcado no resultado, para a resposta ser de fato uma escolha.
- 28/12/2026 (PM): a trava da iniciativa encerrada nas outras rotas é de outra entrega, em andamento. Aqui só mudam o encerramento e o resultado, que é a única coisa que se edita com a iniciativa encerrada.
- 29/12/2026 (PM): se o deck de check-in abriu sem nada a retomar e outro manager registra um check-in nesse meio-tempo, não há aviso (C9 cobre só quem tinha itens na tela). Nada se perde: o que ficou aberto continua no novo registro.
- 29/12/2026 (PM): quem tirou a entrega do perfil não a recebe de novo, nem se for desmarcado e marcado outra vez. Cancelar zera resultado, impacto e nome da entrega.
- 29/12/2026 (PM): um rascunho de encerramento começado antes do último encerramento é descartado, para não desmarcar alguém sem querer.
- 29/12/2026 (PM): na junção com o PR 182, finalizar uma iniciativa já encerrada passou a dar a mesma recusa das outras rotas, com a mesma mensagem.
