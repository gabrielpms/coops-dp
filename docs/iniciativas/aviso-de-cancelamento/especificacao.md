# Avisar quando um cancelamento tira ou pausa a entrega

Status: pronto para merge
Pedido em: 01/01/2027 · Branch: claude/project-thread-z031ij · PR: https://github.com/gabrielpms/coops-dp/pull/198

## Pedido

Atividade da fila, aprovada pelo Gabriel em 29/12/2026 e antecipada por ele em 01/01/2027: "ja antecipe todos os pontos que estao com durante beta".

## Problema e objetivo

Ao cancelar uma iniciativa, a entrega em andamento sai do perfil de quem participa ou, se a pessoa já a completou, fica pausada (`pararEntregas`, em `lib/initiativeDelivery.ts`). Só quem cancelou fica sabendo. Os outros encontram o perfil diferente, sem saber quem mudou nem por quê.

- **Necessidade:** confiar que o próprio perfil não muda sem a pessoa saber.
- **Objetivo:** cada pessoa afetada recebe uma Novidade que diz quem cancelou, qual iniciativa e o que aconteceu com a entrega dela.
- **Como saber que deu certo:** quantas dessas Novidades são abertas (`readAt`, já gravado).
- **Estratégia:** usar a caixa de Novidades, sem confirmação nem tela nova.

## O que entra

1. Ao cancelar, quem perde a entrega do perfil recebe uma Novidade. Ela abre a mesa da iniciativa, onde está o que foi escrito no encerramento.
2. Quem fica com a entrega pausada recebe uma Novidade que abre as próprias Entregas.
3. Se a iniciativa é reaberta antes de a pessoa ler, a Novidade sai da caixa, porque a entrega já voltou.
4. A última carta do cancelamento conta a quem cancela que as pessoas serão avisadas.

## O que fica de fora

- **Excluir a iniciativa:** quem participa já recebe "excluiu uma iniciativa".
- **Sair dos participantes** e **avisar que a entrega voltou ao reabrir:** não são cancelamento. Ficam como sugestão.
- **O texto do encerramento na Novidade:** a carta leva até ele, e não o copia.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| A pessoa lê o aviso, a iniciativa é reaberta e ela não sabe que a entrega voltou | Iniciativas canceladas e reabertas depois da leitura | Avisar também a volta |

## Critérios de aceite

1. Dado que Bruno cancela uma iniciativa em que Ana participa e não mexeu na entrega, então Ana recebe uma Novidade com o nome de Bruno, o da iniciativa e que a entrega saiu do perfil dela. Tocar abre a mesa da iniciativa encerrada, sem passar por redirecionamento, mesmo que a mesa nunca tenha sido aberta antes.
2. Dado que Caio completou a entrega em andamento, então a Novidade dele diz que ela ficou pausada, e tocar abre as Entregas dele, com a entrega "PAUSADA".
3. Não recebe nada: quem cancelou, quem não tem conta, quem saiu do projeto e quem não teve a entrega mudada pelo cancelamento (já entregue por ela, já pausada por ela, registrada à mão ou tirada antes).
4. Finalizar como Entregue ou Entregue em parte não gera esta Novidade.
5. Reabrir apaga as não lidas desta iniciativa, e o contador acompanha. As já lidas ficam. Cancelar de novo gera outra, com uma só não lida por pessoa. Com cancelar e reabrir ao mesmo tempo, nunca sobra uma não lida de iniciativa aberta.
6. Excluir a iniciativa depois de cancelada tira estas Novidades, e só fica a de exclusão.
7. Dois pedidos de cancelar ao mesmo tempo geram uma Novidade por pessoa.
8. Se a Novidade não puder ser gravada, o cancelamento vale do mesmo jeito.
9. A última carta do cancelamento diz que as pessoas são avisadas. Com nome de iniciativa no limite do campo, em 1280 e 390 px, carta e Novidade se leem sem rolagem lateral, e o que aconteceu com a entrega nunca é cortado.

## Design

Sem componente novo nem protótipo. Textos conferidos em `NewsCard` e `CloseDeck`, em 1280 e 390 px, com nome de pessoa de 52 caracteres e de iniciativa de 160.

### Novidades (`lib/notifications/present.ts`)

| `meta.kind` | Título | Detalhe |
|---|---|---|
| `ENTREGA_SAIU` | `<ator>` cancelou uma iniciativa | A entrega saiu do seu perfil · `<iniciativa>` |
| `ENTREGA_PAUSADA` | `<ator>` cancelou uma iniciativa | A sua entrega ficou pausada · `<iniciativa>` |

- O que aconteceu vem antes do nome, e o corte de 90 vale para o detalhe inteiro: `cut(fato + ' · ' + n.title)`. Assim só o nome perde o fim. Cortar só o nome passaria das três linhas da carta.
- Sem `title`, o detalhe é só o que aconteceu, sem o " · ".
- O título não é cortado: com o nome longo, ocupa três linhas nas duas larguras.
- Não há texto agrupado: cada pessoa tem uma só não lida por iniciativa.

### Aparência

Mantém a do tipo `INICIATIVA` em `newsLook.tsx`: rótulo "INICIATIVA", placa `--lilac-300` e `DiRocket`. A cor diz a origem da carta, nunca o estado (PRD 4.1), e o que houve foi com a iniciativa. Cor ou ícone de alerta pareceria um Aviso. O detalhe já diz o que mudou na entrega.

### Última carta do deck (`components/initiative/CloseDeck.tsx`)

O título "Confere o encerramento?" não muda. Quando nada vai para o perfil, o texto depende de como terminou:

- **Cancelada**, em dois `Help` seguidos: "Nada vai para o perfil de ninguém. As entregas em andamento saem, e a que a pessoa já completou fica pausada." e "Se isso mudar o perfil de outra pessoa com conta na Coops, ela recebe uma novidade."
- **Entregue ou Entregue em parte, sem ninguém marcado:** "Nada vai para o perfil de ninguém. As entregas em andamento saem, e a que a pessoa já completou fica como está."

O "se" mantém a frase certa sem participante, só com quem cancela ou com quem não tem conta. No segundo caso, a frase de hoje está errada: só o cancelamento pausa (`finalizar`, em `lib/initiativeClose.ts`).

## Contrato

Sem rota nova e sem mudança no banco.

- Tipo `INICIATIVA`, `targetId` da iniciativa, `title` com o nome dela, `meta.kind`: `ENTREGA_SAIU` ou `ENTREGA_PAUSADA`, `groupKey: iniciativa-cancelada:<id>`. `personId` preenchido. Não usar o tipo `ENTREGA`: a caixa esconde a novidade não lida de entrega que já saiu do perfil (`visibleWhere`). Com `INICIATIVA`, renomear e excluir já cuidam destas cartas (`lib/initiativeEdit.ts`).
- `href`: `ENTREGA_SAIU`, `/p/<projeto>/iniciativas/<id>/mesa`; `ENTREGA_PAUSADA`, as Entregas da pessoa.
- `pararEntregas` passa a devolver também as que pausaram; `soltarEntregas` mantém a saída. `finalizar` avisa depois da transação, com `notifyEach`.
- `saveNotification`: nestes dois `kind`, a carta só entra se a iniciativa ainda está `ENCERRADA` e `CANCELADA`, na mesma consulta com `FOR KEY SHARE` que já existe (`travar` usa `FOR UPDATE`, então uma espera a outra). `reabrir` apaga as não lidas deste `groupKey` na própria transação.

## Decisões

- 01/01/2027 (PM): sem discovery. O texto passa pelo designer, pela regra do Gabriel de 31/12/2026.
- 01/01/2027 (PM): quem perdeu a entrega vai à mesa, porque nas Entregas não há mais nada para ver. Quem ficou com ela pausada vai às Entregas, onde pode decidir o que fazer.
- 01/01/2027 (PM): `docs/ATIVIDADES.md` não muda neste PR. Outra conversa atualiza a lista depois de cada merge, para evitar conflito entre as sete atividades paralelas.
- 01/01/2027 (PM): a frase final do encerramento sem ninguém marcado dizia que a entrega completada fica pausada, e isso só acontece ao cancelar. Corrigida aqui, na mesma linha que já muda.
