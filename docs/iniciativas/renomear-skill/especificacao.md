# Renomear uma skill sem perder as notas

Status: pronto para merge
Pedido em: 28/12/2026 (fila de atividades) · Branch: claude/project-thread-w7l7vi · PR: https://github.com/gabrielpms/coops-dp/pull/181

## Pedido

Primeira atividade de `docs/ATIVIDADES.md`, na ordem que o Gabriel aprovou em 28/12/2026: "Hoje, renomear uma skill do projeto apaga todas as notas dela, de todas as pessoas. As notas passam a acompanhar o novo nome."

## Problema e objetivo

O manager que quer corrigir o nome de uma skill não tem como: só pode tirar a antiga e escrever a nova. Em "Ajustar o projeto" (`/primeiro-acesso`), isso apaga a skill e, com ela, as notas de todas as pessoas em todos os ciclos, sem aviso. Em "Editar categoria", na Administração, a antiga fica sem categoria com as notas, e a nova nasce vazia.

A causa são duas: não existe a ação de renomear, e `updateProject` (`lib/projects.ts`) apaga toda skill cujo nome não veio na lista (`SkillRating` cai em cascata). A segunda causa também atinge quem não quis tirar nada: um rascunho ou uma aba antiga, salvos depois que outra skill foi criada em Categorias, apagam essa skill.

- **Necessidade:** ajustar o vocabulário do time sem perder a história de cada pessoa.
- **Como saber que deu certo:** depois de renomear, a nota de cada pessoa continua lá, com o nome novo. A plataforma não mede; o teste automático cobre.
- **Estratégia:** a skill passa a ser reconhecida pelo `id`, e tirar passa a ser sempre um pedido explícito. Não tentamos adivinhar que "tirei uma e pus outra" era renomear.

## O que entra

1. Em "Ajustar o projeto" e em "Editar categoria", tocar no nome de uma skill que já existe no projeto abre a edição do nome ali mesmo. O × continua tirando.
2. Ao salvar, a skill mantém notas (todas as pessoas e ciclos), categoria, ordem e conteúdos ligados no Brain gym. O nome novo vale também onde o antigo estava escrito por extenso: skill principal da pessoa, power up e foco da Jornada.
3. Tirar uma skill com notas, em "Ajustar o projeto", pede confirmação e diz de quantas pessoas são as notas. O resumo repete o que vai sair.
4. O servidor só apaga skill que veio marcada para sair. Skill ausente da lista fica.

## O que fica de fora

- Recuperar notas já apagadas: não há cópia na plataforma.
- Juntar duas skills em uma: exigiria decidir qual nota vale.
- Apagar uma skill pela Administração: hoje não existe.
- Textos de avisos já enviados, que registram o que aconteceu na época.

## Critérios de aceite

1. Dada uma skill com nota de duas pessoas e em dois ciclos, quando o manager muda o nome em "Ajustar o projeto" e salva, então as notas aparecem no deck de Skills e em Ciclos com o nome novo, e o nome antigo não aparece mais.
2. O mesmo vale ao mudar o nome em "Editar categoria", e a skill continua na categoria.
3. Skill principal, power up e foco da Jornada com o nome antigo passam a mostrar o novo, e o foco continua ligado ao nível. Pessoas de outro projeto, com skill de mesmo nome, não mudam.
4. Tirar uma skill com notas pede confirmação com o número de pessoas. Cancelar mantém a skill; confirmar e salvar apaga. Sem notas, sai direto.
5. Se a skill ganhou nota depois que a tela abriu, o servidor recusa apagar sem confirmação e nada é salvo pela metade.
6. Uma aba ou rascunho antigo, sem uma skill criada depois, não apaga essa skill ao salvar.
7. Nome vazio, ou igual ao de outra skill do projeto (sem diferenciar maiúsculas), não é aceito, na tela e no servidor. Mudar só maiúsculas ou acento da própria skill é aceito.
8. Tirar e escrever de volta o mesmo nome antes de salvar mantém a skill e as notas. Editar o nome e fechar o deck mantém o rascunho em "Ajustar o projeto".
9. IC recebe 403 e quem é de outro projeto recebe 404 nas rotas; `id` de skill de outro projeto é recusado.
10. Em 390 px e pelo teclado dá para renomear, cancelar e tirar. Os alvos de toque novos têm ao menos 44 px.
11. Criar projeto e criar categoria continuam como antes.

## Design

Sem protótipo: é uma ação nova dentro de uma peça que já existe. Uma peça única em `components/wizard/parts.tsx` serve aos dois decks. Cada skill salva é um chip com dois botões: o nome ("Renomear X") e o × ("Remover X"). Ao tocar no nome, o chip vira um `Input` com "Salvar nome" e "Cancelar"; Enter confirma, Esc cancela só a edição, sem fechar o deck, e o foco volta ao chip. Skill escrita agora, ainda não salva, só tem o ×. Um texto curto de ajuda diz que as notas acompanham o novo nome. Confirmação com `window.confirm`, como em "Remover esta categoria". A peça entra também na página `/ds`.

## Contrato

Sem mudança no banco.

**Projeto serializado** (`GET` e `PATCH /api/projects/:id`, página `/primeiro-acesso`): `skills: string[]` continua igual; entra `skillItems: { id: string; name: string; ratedPeople: number }[]`, na mesma ordem. `ratedPeople` conta pessoas não excluídas com nota (própria ou do manager) em qualquer ciclo.

**`PATCH /api/projects/:id`**: corpo atual mais dois campos opcionais (padrão `[]`):
- `skillRenames: { id: uuid; name: string }[]`: `name` já aparado, de 1 a 200 caracteres.
- `skillRemovals: { id: uuid; withRatings: boolean }[]`: `withRatings` diz que a pessoa confirmou perder as notas.

`skills` é a lista final, já com os nomes novos e sem os removidos. Ordem de aplicação, numa transação: remover, renomear, criar os nomes que faltam (comparação sem diferenciar maiúsculas), ordenar. Skill existente ausente de `skills` e de `skillRemovals` fica, no fim da ordem.

**`PATCH /api/projects/:id/categories/:cid`**: corpo atual mais `skillRenames`, igual ao de cima (nome de até 80, como os outros da categoria). Renomeia antes de sincronizar a categoria. O `POST` não muda.

| Erro | Resposta |
|---|---|
| Remover skill com nota e `withRatings: false` | 409 "A skill X recebeu notas depois que você abriu esta tela. Recarregue a página para conferir." |
| Nome já usado por outra skill do projeto | 409 "Já existe uma skill chamada X." |
| `id` que não é do projeto, repetido, ou nas duas listas | 409 "As skills mudaram desde que você abriu esta tela. Recarregue a página." |

Trocar os nomes de duas skills entre si é aceito. A regra comum fica em `lib/skills.ts`, usada pelas duas rotas. Ao renomear, atualizar também, só no projeto e sem diferenciar maiúsculas: `Person.mainSkill`, `PowerUp.skill` e `JourneyGoal.title` com `kind = FOCO`. Na troca, cada registro muda uma vez só.

**Página da administração** (`app/admin/[projectId]/page.tsx`): `categories[].skillItems: { id, name }[]` e `looseItems: { id, name }[]`, ao lado do que já existe. Fica com o front-end.

**Rascunho de "Ajustar o projeto"**: guarda também as renomeações e as remoções. Ao abrir, o deck parte das skills atuais do projeto e reaplica o rascunho; rascunho no formato antigo, sem esses campos, não tira nenhuma skill.

## Decisões

- 28/12/2026 (PM): sem discovery nem protótipo, porque o comportamento esperado é conhecido.
- 28/12/2026 (PM): renomear entra também em "Editar categoria", porque é na Administração que o manager organiza as skills.
- 28/12/2026 (PM): tirar uma skill continua apagando as notas, agora com confirmação. Guardar notas de skill removida mudaria a regra e fica como sugestão, se fizer falta.
- 28/12/2026 (PM): o foco da Jornada muda de nome também em ciclos passados, para continuar batendo com as notas daqueles ciclos.
- 28/12/2026 (PM, no desenvolvimento): seguir adiante com um nome em edição grava esse nome, para nada se perder. O resumo mostra o que muda de nome.
- 28/12/2026 (PM): aceito que um rascunho antigo, que só tem nomes, traga de volta como skill nova e vazia uma que foi renomeada depois. Aparece na lista antes de salvar, dá para tirar e nenhuma nota se perde.
- 29/12/2026 (PM, depois do QA): o nome antigo que volta por uma aba antiga fica como sugestão 20. Exige duas telas abertas ao mesmo tempo e nenhuma nota se perde. O erro 500 raro ao dar nota no instante em que a skill é apagada também fica: os dados continuam corretos.
