# Iniciativa como entrega desde a criação

Status: pronto para merge
Pedido em: 29/12/2026 · Branch: claude/project-thread-crx21b · PR: https://github.com/gabrielpms/coops-dp/pull/187

Depende de [Decidir em conjunto](../decidir-em-conjunto/especificacao.md), que marca os participantes desde o começo. Entra depois dela.

## Pedido

O Gabriel pediu: "faça com que uma iniciativa criada entre como entrega na parte de gestão de pessoas".

## Problema e objetivo

A iniciativa só chega ao perfil quando é finalizada (`lib/initiativeClose.ts`). Enquanto ela acontece, quem abre as Entregas de uma pessoa não vê no que ela está trabalhando, a não ser que a própria pessoa registre à mão. O perfil já tem o estado "Em andamento", mas nada na plataforma o preenche.

- **Necessidade:** quem lidera e quem faz precisam ver, no perfil, o trabalho que está acontecendo, e não só o que terminou.
- **Objetivo:** cada iniciativa aberta aparece como entrega em andamento para quem participa, e a mesma entrega se completa no encerramento.
- **Como saber que deu certo:** parte das iniciativas abertas com entrega em andamento, e quantas dessas entregas a pessoa tira do perfil. Não há painel, mas os dados permitem a consulta.
- **Estratégia:** uma entrega só, do começo ao fim, em vez de um registro ao abrir e outro ao fechar. Deixamos de lado percentual de avanço e prazo.
- **Troca entre produtos:** Iniciativas alimenta Pessoas durante o trabalho. Nada do perfil volta para a iniciativa.

Base: *UX Estratégico*, cap. 4 (a experiência é contínua); *Estratégia Jungle*, cap. 3.

## O que entra

1. **Ao criar** a iniciativa, cada participante ganha no perfil uma entrega "Em andamento", com o nome da iniciativa, a data de hoje e a ligação com ela.
2. **Quem entra depois** ganha a sua ao ser marcado. **Quem sai** perde a entrega só se não mexeu nela.
3. **Ao finalizar,** a mesma entrega passa a "Entregue", com a data do dia, o nome confirmado e o que mudou. Nenhuma outra é criada.
4. **O que a pessoa escreveu fica.** Título, papel, descrição, links, impacto, data ou estado alterados por ela não são trocados.
5. **Ao cancelar,** a entrega em que ninguém mexeu sai do perfil. A que a pessoa completou fica, como "Pausada".
6. **Ao reabrir uma cancelada,** a entrega volta "Em andamento". Reabrir uma finalizada não muda o perfil.
7. **Mudar o nome** da iniciativa muda o título da entrega, se ainda é o da iniciativa. **Excluir** segue a regra de cancelar, e o que já foi entregue fica no perfil.
8. **No perfil,** a carta Entregas conta as que estão em andamento.

## O que fica de fora

- **Percentual, prazo e etapa da iniciativa no perfil:** seriam cobrança, e a mesa está a um toque.
- **Iniciativas que já estão abertas:** não têm participantes. Ao marcar alguém, a entrega dela nasce ali. Marcar por conta própria poria no perfil algo que ninguém confirmou.
- **Uma segunda Novidade ao entrar:** quem é chamado já recebe "chamou você para uma iniciativa".
- **As telas de editar e excluir a iniciativa:** são de outra entrega. Aqui ficam só as regras do que acontece com o perfil.

- **Deck da entrega aberto durante o encerramento:** se a pessoa salvar depois, vale o estado que ela tinha na tela, "Em andamento". Ela corrige na própria entrega.

- **Finalizar, reabrir, cancelar, reabrir e finalizar com outro nome:** cancelar apaga o nome anterior, então quem completou a entrega fica com o primeiro nome. É raro, e a pessoa pode editar.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| O perfil enche de iniciativas paradas | Entregas em andamento há mais de um ciclo | Perguntar na virada do ciclo o que ainda está de pé |
| Alguém aparece em uma iniciativa que não toca | Entregas tiradas do perfil logo depois | A pessoa já pode tirar. Se for comum, pedir a confirmação dela |

Abre depois: "Sinais no Time" pode mostrar em que cada pessoa está trabalhando.

## Critérios de aceite

1. Dado que Ana cria uma iniciativa com Bruno marcado, então as Entregas de Ana e de Bruno mostram uma entrega "EM ANDAMENTO", com o nome da iniciativa, a data de hoje e "Abrir mesa da iniciativa". Quem não foi marcado não ganha nada.
2. Se quem cria não é uma pessoa do projeto e ninguém é marcado, a iniciativa é criada e nenhum perfil muda.
3. Dado que Caio é marcado depois em "Editar participantes", então ganha a entrega em andamento. Salvar de novo, clique duplo ou duas pessoas ao mesmo tempo não criam outra.
4. Quem já tem uma entrega ligada à iniciativa não ganha outra, e a dela não muda. Quem tirou a entrega do perfil não a recebe de novo: nem ao sair e entrar, nem ao finalizar, nem ao reabrir.
5. Tirar da mesa alguém que não mexeu na entrega tira a entrega do perfil. Se mexeu, ela fica como está.
6. Dado Entregue ou Entregue em parte, ao finalizar a mesma entrega (mesmo registro) passa a "ENTREGUE", com a data do dia, o nome confirmado e o impacto, e o perfil segue com uma só.
7. Dado que Ana mudou título, impacto ou data da entrega em andamento, ao finalizar só o que ela não mudou é preenchido, e o estado passa a "ENTREGUE". Se ela marcou "Pausada" ou "Entregue", o estado e a data dela ficam.
8. Dado Cancelada, a entrega intocada sai do perfil. A que a pessoa completou e estava em andamento fica "PAUSADA". A própria, registrada à mão, não muda.
9. Reabrir uma cancelada devolve a entrega em andamento aos participantes, sem repetir e sem devolver a quem tirou. A que ficou "Pausada" pelo cancelamento volta a "Em andamento"; a que a própria pessoa pausou, não. Vale também se ela editou a entrega enquanto a iniciativa estava cancelada, como ao registrar o impacto. Reabrir uma finalizada não muda nenhum perfil, e finalizar de novo não repete.
10. Ao finalizar, cada participante com a entrega concluída, menos quem finalizou, recebe "Bruno concluiu uma entrega do seu perfil", que abre as Entregas. Quem recebe uma entrega nova ali segue recebendo a Novidade de hoje. Ao criar ou ser marcado, há só a Novidade de participante.
11. A carta Entregas do perfil mostra "2 em andamento" junto do total e das pausadas. Sem nenhuma, não mostra.
12. A entrega em andamento não aparece em Registros. Na tela de ciclos, aparece no ciclo em que começou e, depois de concluída, no ciclo em que terminou.
13. Na mesa, "Entregas ligadas" mostra a entrega em andamento em uma carta só, com os nomes. O IC vê só a própria, como hoje.
14. A entrega em andamento, para a própria pessoa, não cobra impacto: o campo fica disponível, com o texto "Se já dá para ver algum sinal, registre aqui." O manager vê "Ainda em andamento".
15. Se a criação da entrega falha, a iniciativa também não é criada, e a mensagem de erro aparece com o deck preenchido.
16. Em 390 px, tudo se lê sem rolagem lateral, inclusive com nome de iniciativa no limite do campo.

## Design

Telas existentes, sem protótipo.

- `ProfileClient.tsx`, carta Entregas: rodapé "3 entregas · 2 em andamento · 1 pausada". Vem de `deliverySummary.ongoing`.
- `EntregasClient.tsx`: descrição do banner "O que você faz e entrega nas iniciativas do squad, com o impacto de cada entrega." (para outros, "O que {nome} faz e entrega…"). Bloco IMPACTO conforme o critério 14, sem o rótulo "PENDENTE".
- `ciclos/page.tsx`: na entrega em andamento, "Ainda em andamento" no lugar de "Impacto pendente".
- `InitiativeDeck.tsx`: quando o servidor falha sem mensagem, "Não deu para criar. Tente de novo."; "Sem conexão" fica só para a falta de conexão.
- `CloseDeck.tsx`, carta "Quem participou?": apoio "A entrega de cada pessoa marcada é concluída no perfil. Ela pode ajustar ou tirar." Cancelada, na carta final: "Nada vai para o perfil de ninguém. As entregas em andamento saem, e a que a pessoa já completou fica pausada."
- `InitiativeDeck.tsx`, "Quem participa?": apoio "Opcional. Quem você marcar é avisado, entra na conversa e ganha esta entrega em andamento no perfil."
- `MesaLigacoes.tsx`, "Entregas ligadas": apoio "O que esta iniciativa leva para o perfil de cada pessoa." Para o IC, "O que esta iniciativa leva para o seu perfil."
- Novidade nova em `lib/notifications/present.ts`.

## Contrato

Nenhuma rota nova, e nenhuma muda de entrada, saída ou erro. `PATCH /api/people/[personId]/deliveries/[id]` passa a conferir de novo, ao gravar, se a entrega ainda está no perfil (404), para um cancelamento no mesmo instante não engolir o texto da pessoa.

**Banco**, só acréscimo, também em `prisma/schema.sql`:

```prisma
model InitiativeParticipant {
  // …
  deliveryDate DateTime? // última data que a Coops gravou na entrega; nulo: a entrega nasceu já entregue, no encerramento
  deliveryPaused Boolean @default(false) // a Coops pausou a entrega ao cancelar; volta a andar ao reabrir
}
```

É o que permite saber se a pessoa mudou a data: ao finalizar, a data deixa de ser a de criação.

**`lib/initiativeDelivery.ts`**, com as decisões em funções puras e testadas. Todas recebem a transação de quem chama, que já travou a iniciativa:

```ts
/** Cria a entrega em andamento e a linha de quem ainda não tem. Serve ao POST, ao PATCH de participantes e ao reabrir. */
export function iniciarEntregas(tx, actorId: string, i: { id: string; product: string }, personIds: string[]): Promise<void>;
/** Título novo só onde ainda é o antigo, nas entregas em andamento criadas pela iniciativa. */
export function renomearEntregas(tx, id: string, de: string, para: string): Promise<void>;
/** Antes de excluir a iniciativa. Intocada em andamento sai; completada em andamento vira Pausada; concluída fica. Devolve os ids das que saíram do perfil, para apagar as Novidades delas. */
export function soltarEntregas(tx, id: string): Promise<string[]>;
```

- **O que a Coops escreveu por último** (`Gravado`): depende de como a entrega está. Em andamento desde a criação (`deliveryDate` igual a `createdAt`): título = `product`, sem impacto. Concluída no encerramento: título = `closeDelivery`, impacto = `closeImpact`, data = `deliveryDate`, ou `createdAt`. `intocada` compara com isso.
- **Título:** o nome da iniciativa, cortado em 160 caracteres.
- **`iniciarEntregas`** usa a mesma escolha do encerramento: própria ativa, só a linha; tirada pela pessoa (`updatedById` dela), a linha com o id tirado; senão, cria. Com linha e `deliveryId` nulo, segue a mesma escolha e atualiza a linha.
- **`decidir`, ao finalizar:** com entrega ativa em andamento, `ATUALIZAR` também com `status: 'ENTREGUE'` e, se a data não foi mudada, `date` de hoje, gravada em `deliveryDate`.
- **Cancelar:** as linhas ficam. Intocada: `deletedAt`, `updatedById` nulo e `deliveryId` nulo. Mexida e em andamento: `PAUSADA`, com `deliveryPaused` na linha, que fica.
- **Reabrir (`DELETE …/close`)** passa a ser transação com a trava. Só se o encerramento foi `CANCELADA`: `iniciarEntregas` para os participantes ativos, e as entregas `PAUSADA` das linhas com `deliveryPaused` voltam a `EM_ANDAMENTO`; o sinal é apagado em todas. A que a própria pessoa pausou continua pausada.
- **Peças de "Decidir em conjunto":** `tirarPessoas` segue como a única que tira uma pessoa. A `soltarEntregas` interna de `initiativeClose.ts` muda de nome, para não se confundir com a daqui. O que for comum aos dois arquivos fica em `initiativeDelivery.ts`, sem importação circular.
- **Entrada:** `POST …/initiatives` cria iniciativa, linhas e entregas em uma transação; `editarParticipantes` chama `iniciarEntregas` com quem entrou.
- **Novidade:** tipo `ENTREGA`, `meta.kind: 'CONCLUIDA'`, depois da transação, em grupos de 5.
- `page.tsx` do perfil: `deliverySummary.ongoing: number`.

## Decisões

- 29/12/2026 (Gabriel): a iniciativa criada entra como entrega em gestão de pessoas.
- 29/12/2026 (PM): é uma entrega só, em andamento desde a criação e concluída no encerramento. Duas dariam o mesmo trabalho repetido no perfil.
- 29/12/2026 (PM): vai ao perfil de quem participa, e não de todo o projeto nem só de quem criou.
- 29/12/2026 (PM): entra direto, sem confirmação, com a mesma saída de hoje: a pessoa é avisada e pode tirar.
- 29/12/2026 (PM): muda o critério E10 de "Fechar o ciclo" em um ponto: reabrir uma cancelada devolve a entrega. Sem isso, a iniciativa estaria aberta e fora do perfil.
- 29/12/2026 (PM): sem discovery nem protótipo. O estado "Em andamento" e as telas já existem.
