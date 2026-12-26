# Virada do ciclo na Jornada

Status: pronto para merge
Pedido em: 26/12/2026 · Branch: claude/project-thread-nnnny1 · PR: [157](https://github.com/gabrielpms/coops-dp/pull/157)

## Pedido

O Gabriel escolheu "Virada do ciclo" entre as prioridades da [revisão de gestão de pessoas](https://claude.ai/artifact/Qmm5apzrdgdFtHRyTFtkpA): "Objetivos em aberto podem continuar no ciclo novo, que começa em 1º de janeiro."

## Problema e objetivo

Quando o ciclo vira, os objetivos e focos em aberto vão para "Ciclos anteriores" e a Jornada aparece vazia. A pessoa e o manager precisam lembrar do que havia e digitar tudo de novo. No perfil do IC é pior: a carta de Jornada vazia fica travada com "Vem do seu manager". Com isto, eles decidem carta a carta o que continua e o que se encerra, sem perder o histórico.

## O que entra

- Na Jornada (abas Ciclo atual, Objetivos e Focos), a **primeira carta da grade** avisa o que ficou do ciclo anterior e abre um sheet.
- O sheet "O que continua neste ciclo?" mostra cada carta pendente, com **Continuar neste ciclo** e **Encerrar**.
- Continuar cria uma cópia no ciclo atual, com atividades, estados e progresso. A carta original fica no histórico como estava.
- Encerrar só tira a carta das pendências. Dá para desfazer logo em seguida.
- No perfil, a carta de Jornada vazia avisa que há pendências e leva até elas, também para o IC.
- O histórico diz o que aconteceu com cada carta.

## O que fica de fora

- Continuar tudo de uma vez, editar cartas da jornada, avisos por e-mail.
- Skills e Saúde: cada ciclo pede respostas novas, de propósito.
- A trava "Vem do seu manager" quando não há pendências.

## Regras

- **Ciclo de origem:** entre os ciclos diferentes do atual em que a pessoa tem cartas, o que **termina** por último (`cycleRange`). Se mais de um termina na mesma data (Q4 e S2, depois de trocar a duração), todos são origem. O fim de um ciclo que passa do início do atual conta como o início do atual, para a regra valer também quando a duração diminui. Ciclos mais antigos não voltam, mesmo depois de tudo decidido.
- **Nome no aviso:** o ciclo das cartas pendentes; se vierem de mais de um, o de início mais recente e, no empate, o mais curto.
- **Pendente:** carta do ciclo de origem, não removida, sem decisão e, se for objetivo, não atingida (`goalReached`). Focos sempre contam, porque não têm conclusão.
- Não é pendente a carta que é cópia de uma carta do ciclo atual (acontece quando a duração do ciclo muda e volta).
- Quem decide: a própria pessoa ou um manager do projeto, como no resto da Jornada.

## Critérios de aceite

1. Dado um objetivo a 50% e um foco do ciclo anterior, quando a pessoa abre a Jornada, então a primeira carta da grade diz "2 cartas ficaram do Q4 2026" (com o ciclo certo) e "Decidir o que continua". Com uma: "1 carta ficou do Q4 2026".
2. Ao tocar nela, abre o sheet com as duas cartas: tipo, título, progresso ou nível.
3. "Continuar neste ciclo" cria a carta no ciclo atual com título, por quê, atividades com sinais e estados, progresso, níveis e prática iguais. Ela aparece na grade e continua lá depois de recarregar.
4. Objetivo com prazo ou medida mostra o campo "PRAZO OU MEDIDA" preenchido, editável antes de continuar; a cópia usa o valor do campo, e a original não muda.
5. "Encerrar" tira a carta do sheet sem apagar nada, e a tela oferece "Desfazer", que a traz de volta. Continuar não tem desfazer: a cópia pode ser removida da jornada como qualquer carta.
6. Decidida a última carta, o sheet fecha e a carta de aviso some. Nada volta depois de recarregar.
7. Objetivo atingido, carta removida e cartas de ciclos mais antigos que o de origem não aparecem como pendentes. Sem pendências, a Jornada fica como é hoje.
8. Clique duplo ou duas pessoas decidindo a mesma carta geram uma cópia só; quem chega depois vê "Essa carta já foi decidida." e a lista atualizada.
9. Com erro ou sem conexão, a carta continua no sheet, com a mensagem, e o prazo digitado não se perde.
10. No perfil, com pendências e sem cartas no ciclo atual, a carta de Jornada diz "2 cartas ficaram do Q4 2026" e o botão "Decidir o que continua" leva à Jornada, para o manager e para o IC. Sem pendências, fica como hoje.
11. Em "Ciclos anteriores" e no Histórico de ciclos, a carta decidida diz "Continuou em outro ciclo" ou "Encerrada". O progresso mostrado é o do fim daquele ciclo.
12. A carta em foco de uma cópia diz de qual ciclo ela veio.
13. Outro IC recebe 403; pessoa de outro projeto, 404; sem sessão, 401. O manager decide pela pessoa.
14. Continuar um foco não altera notas de Skills.
15. Funciona em 390 px sem rolagem lateral, por teclado, com foco visível, com os resultados anunciados (`aria-live`) e com `prefers-reduced-motion`.

## Design

Tela existente, sem protótipo. Reaproveitar `BottomSheet`, `Button`, `InlineNotice`, `SegBar`, `JourneyCardIcon kind="past"` e o formato de 340 px das cartas da grade. Um sheet por vez: o campo de prazo fica dentro da carta, no próprio sheet.

- **Carta de aviso:** fundo `var(--lilac-300)` (a carta que importa agora), número grande com a quantidade, rótulo "JORNADA · FICOU DO Q4 2026", título do critério 1 e, no rodapé, "Decidir o que continua".
- **Sheet:** tag "JORNADA · VIRADA DO CICLO", título "O que continua neste ciclo?", apoio "O que continuar entra no Q1 2027 com o progresso de hoje. O resto fica no histórico."
- **Perfil:** `EmptyDeckCard` de Jornada, destravado, com o texto do critério 10. Quando já há cartas no ciclo atual, a pilha do perfil não muda.

## Contrato

Banco, em `JourneyGoal` (só acrescenta; repetir em `prisma/schema.sql`):

- `outcome String?` — `CONTINUADA` | `ENCERRADA`; nulo = sem decisão.
- `continuedFromId String?` — id da carta original. **Sem `@unique` nem relação:** `prisma db push` recusa índice único em tabela existente sem `--accept-data-loss`, e o deploy seguiria sem os campos.

`lib/journeyCarry.ts`, puro, usado pelos dois lados:

```ts
export type CarryGoal = { id: string; kind: 'OBJETIVO' | 'FOCO'; cycle: string; progress: number; activities?: GoalActivity[]; outcome: string | null; continuedFromId: string | null };
/** Recebe todas as cartas não removidas da pessoa. */
export function pendingCarry<T extends CarryGoal>(goals: T[], current: string): { cycle: string | null; goals: T[] };
/** "2 cartas ficaram do Q4 2026" */
export function carryTitle(n: number, cycle: string): string;
```

`POST /api/people/[personId]/journey/[id]/carry`

| Corpo | Resposta |
|---|---|
| `{ action: 'CONTINUAR', measure?: string }` | 201 `{ goal: { id } }` |
| `{ action: 'ENCERRAR' }` | 200 `{ ok: true }` |
| `{ action: 'DESFAZER' }` (só de `ENCERRADA`) | 200 `{ ok: true }` |

- `measure` ausente copia o valor original; vazio limpa. Só vale para objetivo. Limite 2000, como em `journeySchema`.
- A decisão e a cópia ficam na mesma transação; a decisão usa `updateMany` com `outcome: null` na condição, e só cria a cópia se alterou uma linha.
- Erros: 400 inválido, carta do ciclo atual ("Essa carta já é do ciclo atual.") ou objetivo atingido ("Esse objetivo já foi atingido."); 404 "Carta não encontrada"; 409 "Essa carta já foi decidida."; mais 401 e 403 de `personAccess`.
- `JourneyView` ganha `outcome` e `continuedFromId`, preenchidos em `jornada/page.tsx` (front-end).

## Decisões

- 26/12 (Gabriel): começar por esta iniciativa.
- 26/12 (PM): copiar em vez de mover, para o histórico guardar como o ciclo terminou.
- 26/12 (PM): focos entram junto com objetivos, porque somem da mesma forma na virada.
- 26/12 (PM): o prazo é revisto ao continuar, porque costuma citar uma data do ciclo que acabou e a carta não pode ser editada depois.
- 26/12 (PM): a carta de aviso fica na grade, e não numa seção própria, pelo princípio 6 do PRD.
- 26/12 (PM): a rota também recusa com 400 a carta que não está entre as pendências do ciclo e o "Desfazer" de carta que não está encerrada. O link do perfil usa `?virada=1` para abrir em "Ciclo atual".
- 26/12 (PM, após o QA): a origem passa a ser escolhida pelo fim do ciclo, porque trocar de 3 para 6 meses escondia as cartas em aberto na virada seguinte.
- 26/12 (PM, limite aceito): se a duração vai de 3 para 6 meses e volta para 3 no mesmo período, a virada seguinte oferece a cópia feita no semestre, com o progresso dela, e não oferece o que foi encerrado no semestre. É raro, nada se perde e tudo segue no histórico.
- 26/12 (PM): efeito aceito da regra: logo após uma troca de duração, cartas sem decisão do ciclo que acabou na véspera aparecem junto com as do ciclo trocado.
