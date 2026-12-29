# Editar e excluir uma iniciativa

Status: pronto para merge
Pedido em: 29/12/2026 · Branch: claude/project-thread-yjkghi · PR: https://github.com/gabrielpms/coops-dp/pull/190

## Pedido

"Implemente editar e excluir após o participante e comentarios." Vem da sugestão 22 de `docs/SUGESTOES.md`. A outra metade da mensagem, a iniciativa aparecer como entrega em gestão de pessoas, é outra iniciativa.

**Parte de:** [Decidir em conjunto](../decidir-em-conjunto/especificacao.md) e [Iniciativa como entrega](../iniciativa-como-entrega/especificacao.md), as duas na `main` desde 29/12/2026.

## Problema e objetivo

Produto, problema e necessidade são escritos no primeiro minuto da iniciativa, quando menos se sabe, e não mudam mais. São eles que aparecem na lista, na mesa e no pedido de análise. E uma iniciativa aberta por engano não sai da lista: antes de abrir a mesa, nem dá para finalizá-la.

- **Necessidade:** manter a iniciativa fiel ao que o time já entendeu, e tirar da frente o que nunca deveria estar ali.
- **Objetivo:** corrigir os três textos a qualquer momento enquanto ela está aberta, e apagar uma iniciativa sabendo o que vai junto.
- **Como saber que deu certo:** iniciativas com o problema preenchido depois de criadas, e menos iniciativas abertas sem mesa. A plataforma não mede; dá para consultar no banco.
- **Estratégia:** excluir é para engano. O que parou no caminho se finaliza como Cancelada, que guarda o aprendizado. A confirmação diz isso.
- **Troca entre produtos:** excluir uma iniciativa não apaga a trajetória de ninguém. Entrega concluída ou mexida pela pessoa fica no perfil.

## O que entra

1. **Editar** na carta "A iniciativa" da mesa e na carta "Produto" do "Confere se entendi?": abre as três perguntas da criação, já preenchidas, e o resumo.
2. **Excluir iniciativa** na mesa e no "Confere", com uma confirmação que conta o que será apagado.
3. **Aviso** aos participantes e a quem abriu, quando outra pessoa exclui.

## O que fica de fora

- **Lixeira ou desfazer:** exigiria esconder a iniciativa em todas as telas, na análise e no conector do Claude. A trava é quem pode excluir e a confirmação. Se alguém perder algo, é o próximo passo.
- **Excluir pela lista:** a pessoa abre a iniciativa e vê o que está apagando.
- **Editar a iniciativa encerrada:** segue a regra de hoje, reabrir antes.
- **Participantes no deck de editar:** já têm "Editar participantes".
- **Histórico de edições.**
- **Marcar o parecer como desatualizado:** é a sugestão 23. Aqui, só um aviso no resumo do deck.
- **Reescrever os caminhos já gerados** com o nome antigo do produto: são texto de uma decisão já vista pelo time.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| Alguém apaga o trabalho do time | Pedido para recuperar uma iniciativa | Lixeira por 30 dias |
| Excluir vira o jeito de encerrar o que não deu certo, e o aprendizado some | Quase nenhuma iniciativa Cancelada | Oferecer "Finalizar como Cancelada" dentro da confirmação |
| O texto muda e o parecer fala de outra coisa | Análise mais antiga que a edição | Sugestão 23 |

## Critérios de aceite

**Editar**

1. Dada uma iniciativa aberta, manager e IC do projeto veem "Editar" na carta "A iniciativa" da mesa e na carta "Produto" do "Confere". O deck abre na primeira pergunta, com os três textos atuais.
2. Ao salvar, os textos novos aparecem na mesa, no "Confere", na lista e no próximo pedido de análise. A mesa aberta continua aberta, e as cartas, dúvidas respondidas, conversas e participantes não mudam.
3. Produto vazio não passa da primeira pergunta e diz por quê. Problema e necessidade podem ficar em branco. Limites de hoje: 160, 1.000 e 1.000.
4. Apagar a necessidade faz o agente deduzir de novo, com os textos novos, e o "Confere" volta a mostrar "PRECISA CONFIRMAR".
5. As dúvidas do agente que citam o produto passam a citar o nome novo. Preencher o problema tira a dúvida "Qual problema essa iniciativa resolve, e para quem?" se ninguém respondeu a ela; com alguma resposta, ela fica.
6. Duas pessoas editando textos diferentes não desfazem uma à outra: só é gravado o que cada uma mudou. Salvar sem mudar nada fecha o deck.
7. Fechar o deck no meio guarda o rascunho, que volta ao reabrir. O rascunho traz só os textos que a pessoa mudou; os outros vêm como estão na iniciativa. Salvar apaga o rascunho.
8. Com uma análise pronta, o resumo diz: "A análise que já existe não muda. Para considerar o que você mudou, analise de novo."
9. Iniciativa encerrada não mostra "Editar". Salvar por uma aba aberta antes mostra "Esta iniciativa foi encerrada. Reabra para fazer mudanças.", sem perder o texto.
10. As Novidades já recebidas sobre a iniciativa mostram o nome novo.

**Excluir**

11. Quem abriu a iniciativa e os managers do projeto veem "Excluir iniciativa", na mesa (aberta ou encerrada) e no "Confere". Os outros ICs não veem, e a tentativa direta recebe 403. Nas iniciativas antigas, sem autor, só managers.
12. A confirmação diz o nome da iniciativa e conta só o que existe: cartas de contexto, arquivos, caminhos que foram para a mesa, comentários, as respostas ao agente e a análise. Sem nada disso, diz que ela ainda está vazia. O foco começa em "Cancelar", e fechar não apaga nada.
13. Ao confirmar, a pessoa volta à lista, que diz "Iniciativa excluída." e não mostra mais a carta. O contador muda.
14. Somem junto: cartas, arquivos (também do armazenamento), dúvidas, caminhos, conversas, participantes, análises, rascunhos de todos e as Novidades que levavam a ela. Nenhuma Novidade leva a uma página que não existe.
15. Nos perfis: entrega já concluída fica, sem ligação com a iniciativa. Entrega em andamento que a pessoa não mexeu sai. Entrega em andamento que ela completou fica como "Pausada". A confirmação avisa: "Entregas concluídas continuam no perfil de cada pessoa."
16. Participantes e quem abriu recebem "Ana excluiu uma iniciativa", com o nome do produto, que abre a lista. Quem excluiu não recebe.
17. Quem estava com ela aberta e tenta salvar vê "Iniciativa não encontrada. Ela pode ter sido excluída.", sem perder o texto da tela. Um link antigo abre a página de não encontrada.
18. Excluir e finalizar no mesmo instante não deixam nada pela metade: vale quem chegou primeiro, e o outro recebe o erro certo.
19. Uma análise em andamento no Claude recebe a mensagem de iniciativa não encontrada no próximo passo, sem quebrar.
20. Se o armazenamento falhar ao apagar um arquivo, a iniciativa é excluída mesmo assim.

**Geral**

21. Quem é de outro projeto recebe 404 nas duas ações; sem sessão, 401.
22. Em 390 px, com textos no limite, nada vaza nem se sobrepõe, e os alvos têm 44 px. Por teclado, o foco entra na folha, é visível e volta ao botão.
23. Com erro ou sem conexão, a mensagem aparece na folha e dá para tentar de novo.

## Design

Sem protótipo: cabe em peças que já existem. Textos finais aqui.

- **`InitiativeDeck.tsx`** ganha o modo de edição: tag "INICIATIVA · EDITAR", título "Editar iniciativa", sem a pergunta "Quem participa?", resumo "Confere as mudanças?" e botão "Salvar mudanças" (ocupado: "Salvando…").
- **"Editar"** é `dark` `sm` no pé da carta, como nas cartas de contexto.
- **`components/initiative/DeleteInitiative.tsx`:** o botão `ghost` `md` "Excluir iniciativa" e a folha, usados nas duas telas. Na mesa, por último na linha de ações do topo. No "Confere", na linha de "Isso mesmo, abrir a mesa".
- **Folha:** `BottomSheet` "INICIATIVA · EXCLUIR", título "Excluir esta iniciativa?".
  - Texto: "“{produto}” sai da lista de todo o time, com {3 cartas de contexto, 2 arquivos, 1 caminho, 4 comentários e a análise}. Não dá para desfazer." Vazia: "“{produto}” ainda está vazia e sai da lista de todo o time. Não dá para desfazer."
  - Linha seguinte, sempre: "Entregas concluídas continuam no perfil de cada pessoa."
  - Só com a mesa aberta e a iniciativa em andamento: "Se ela só parou, finalize como Cancelada: o que o time aprendeu fica guardado."
  - Botões: "Cancelar" (`ghost`, com foco) e "Excluir iniciativa" (`primary`, ocupado: "Excluindo…").
- **Lista:** "Iniciativa excluída." em `InlineNotice` com `role="status"`, acima dos filtros. Some ao recarregar.

## Contrato

Sem mudança no banco: as relações já apagam em cascata, e `Delivery.initiativeId` fica nulo.

- **`PATCH /api/initiatives/[id]`** `{ product?, problem?, need? }`, ao menos um, com os limites de `initiativeSchema` e sem preencher os ausentes. Usa `openInitiativeAccess`. 200 `{ ok: true }`; 400, 401, 404, 409 `CLOSED`.
  - Em transação que trava a iniciativa (`FOR UPDATE`) e confere de novo se está aberta. Refaz `deducedNeed` com o resultado final, ajusta as dúvidas (critério 5), o `title` das Novidades com `targetId` da iniciativa e tipo `INICIATIVA`, e apaga o rascunho de quem salvou.
  - Se o produto mudou, chama `renomearEntregas(tx, id, de, para)`.
- **`DELETE /api/initiatives/[id]`** usa `initiativeAccess`, porque vale também na encerrada. 200 `{ ok: true }`; 401; 403 "Só quem abriu a iniciativa ou um manager pode excluir."; 404.
  - Em transação: trava, lê participantes, autor e chaves dos arquivos, chama `soltarEntregas(tx, id)`, apaga rascunhos (escopos de iniciativa com `entityId` dela), Novidades (da iniciativa e das entregas que saíram) e a iniciativa.
  - Depois da transação: apaga os arquivos do armazenamento, em grupos, sem derrubar a resposta; grava as Novidades da exclusão em grupos de 5.
- **`renomearEntregas` e `soltarEntregas`** já existem em `lib/initiativeDelivery.ts`. As duas esperam a iniciativa travada com `travar`, de `lib/initiativeClose.ts`. `soltarEntregas` roda antes do delete e devolve os ids das entregas que saíram do perfil.
- **`lib/initiatives.ts`:** `canDelete(user, initiative)`, usada na rota e nas telas. A mensagem do 404 passa à do critério 17 nas rotas, no encerramento e no conector do Claude.
- **Novidade:** tipo `INICIATIVA`, `meta.kind: 'EXCLUIDA'`, grupo `iniciativa-excluida:<id>`, sem `targetId`, abre `/iniciativas`.
- **Rascunho:** escopo `initiative-edit`, `entityId` da iniciativa, `{ form: Partial<InitiativeForm>, step }`.
- **Telas:** `MesaClient` e `ConfereClient` recebem `canDelete: boolean`, `editDraft` e `holds: { cards, files, paths, comments: number; answers, analysis: boolean }`. `need` da mesa mistura a escrita e a deduzida: o deck precisa da escrita, em `writtenNeed`. Após excluir, vai para `/iniciativas?excluida=1`, e a lista troca o endereço sem o parâmetro.

O back-end cuida de `lib/`, `app/api/` e dos `page.tsx`; o front-end, de `components/` e dos `*Client.tsx`.

## Decisões

- 29/12/2026 (Gabriel): entra depois de participantes e comentários.
- 29/12/2026 (PM): sem discovery nem protótipo. O pedido tem forma conhecida e cabe no deck, na folha e nos botões que já existem.
- 29/12/2026 (PM): editar é de todos que conduzem, como o resto da iniciativa. Excluir é só de quem abriu e dos managers, porque apaga o trabalho de outras pessoas e não tem volta. Fácil de mudar: uma função.
- 29/12/2026 (PM): excluir apaga de verdade, sem lixeira.
- 29/12/2026 (PM): dá para excluir também a encerrada, senão um engano finalizado ficaria na lista para sempre.
- 29/12/2026 (PM, com "Mostrar iniciativas como entregas"): a entrega acompanha o nome novo só se a pessoa não mudou o título, e o que é da trajetória dela fica no perfil.
- 29/12/2026 (PM): a confirmação conta também as respostas dadas ao agente, para não chamar de vazia uma iniciativa em que alguém já escreveu.
- 29/12/2026 (PM): a mesa confere o acesso antes de ler qualquer dado do projeto. Veio de uma falha que os testes acusaram uma vez e não se repetiu.
