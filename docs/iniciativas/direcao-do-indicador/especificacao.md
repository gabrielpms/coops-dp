# Direção do indicador

Status: pronto para merge
Pedido em: 31/12/2026 (fila do PM) · Branch: claude/project-thread-xfqmnp · PR: https://github.com/gabrielpms/coops-dp/pull/194

## Pedido

"Dizer se o indicador melhora subindo ou caindo", da fila de [ATIVIDADES.md](../../ATIVIDADES.md). A origem é o P1 do [QA do Ecossistema](../ecossistema/qa.md): valor 8% com meta 5%, num indicador que deve cair, aparecia como "100%".

## Problema e objetivo

A plataforma não pergunta a direção do indicador e sempre supõe que ele deve subir. Desde a correção do P1, valor acima da meta não mostra barra: o "100%" sumiu, mas a causa ficou. Hoje, num indicador que deve cair:

- 8% com meta 5% não mostra progresso nenhum;
- 3% com meta 5%, que já **bateu** a meta, aparece como "60% da meta do ciclo".

- **Necessidade:** olhar o indicador e saber se o produto está perto ou longe do que o time combinou.
- **Objetivo:** cada indicador diz se melhora subindo ou caindo, e o progresso segue essa direção.
- **Como saber que deu certo:** indicadores com meta passam a ter direção. A plataforma não conta isso em tela; dá para ver no banco (`EcoCard.direction`).
- **Estratégia:** perguntar à pessoa, em vez de adivinhar pelo nome do indicador. Deixamos de completar sozinhos os que já existem.

## O que entra

1. No deck **Indicadores** do Ecossistema, a segunda pergunta ("Como ele está?") ganha **ELE MELHORA**: "Subindo" ou "Caindo". Nada vem marcado. Em carta nova é obrigatório.
2. A carta em foco mostra o progresso conforme a direção, com o texto que explica o número, e uma linha **MELHORA** na ficha.
3. A carta na mesa e o resumo dizem "melhora caindo" quando for o caso.
4. **Indicadores já cadastrados** ficam sem direção e continuam exatamente como estão. Só o manager vê, na carta em foco, um convite para dizer a direção.

## O que fica de fora

- **Indicadores do squad** (`components/squad`): lá a porcentagem da meta é digitada pela pessoa, não calculada, então o erro não acontece.
- **Valor de partida do ciclo:** com ele, o progresso seria exato ("caiu 2 dos 5 pontos"). Pede mais um campo a cada ciclo; fica para quando houver histórico de valores.
- Adivinhar a direção pelo nome, ou preencher os indicadores antigos por script.

## Regra do progresso

Só há progresso quando valor e meta são números claros na mesma unidade, como hoje (`readNumber`).

| Direção | Situação | Barra | Linha principal | Linha de apoio |
|---|---|---|---|---|
| Subindo | valor ≥ meta | cheia | `Meta atingida` | |
| Subindo | valor < meta | valor ÷ meta | `Falta subir de 42% para 55%` | `76% da meta do ciclo` |
| Caindo | valor ≤ meta | cheia | `Meta atingida` | |
| Caindo | valor > meta, meta > 0 | meta ÷ valor | `Falta cair de 8% para 5%` | |
| Caindo | valor > meta, meta = 0 | sem barra | `Falta cair de 3 para 0` | |
| Sem direção | como antes | como antes | | `76% da meta do ciclo`, ou nada |

- Caindo não mostra porcentagem em texto: com 8% e meta 5%, "63% da meta" se lê como meta batida.
- Valor e meta não se partem entre linhas (espaço que não quebra).
- A porcentagem é arredondada e para em 99 enquanto a meta não for atingida.
- Subindo com meta 0: valor ≥ 0 é meta atingida.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| Os indicadores antigos seguem sem direção porque ninguém os edita | O convite continua aparecendo depois de semanas | Perguntar a direção de todos de uma vez, na abertura do deck |
| A porcentagem de queda ser lida como "quanto já caiu" | Alguém pergunta de onde saiu o número | O texto ao lado já diz de quanto para quanto; se não bastar, pedir o valor de partida |
| A pergunta nova travar quem só quer registrar o nome | Rascunhos parados na segunda pergunta | Tornar opcional quando não há meta |

## Critérios de aceite

1. Dado um indicador novo, quando a pessoa tenta sair da segunda pergunta (pelo botão ou pelos traços) sem escolher a direção, então não avança e lê "Diga se ele melhora subindo ou caindo para seguir."
2. Dado "Caindo", valor 8% e meta 5%, a carta em foco mostra a barra em 63% e "Falta cair de 8% para 5%", sem porcentagem da meta em texto.
3. Dado "Caindo", valor 3% (ou 5%) e meta 5%, mostra a barra cheia e "Meta atingida".
4. Dado "Subindo", 42% de 55% mostra a barra em 76%, "Falta subir de 42% para 55%" e "76% da meta do ciclo"; 60% de 55% mostra "Meta atingida".
5. Meta 0 caindo, unidades diferentes e texto que não é número não geram porcentagem nem erro.
6. Dado um indicador que já existia, valor, meta, barra e textos ficam iguais aos de antes, para manager e IC. O manager vê também o convite "Diga se ele melhora subindo ou caindo em Editar carta."; o IC não vê. Sem valor ou sem meta, o convite não aparece, porque não há progresso a mostrar.
7. Editar um indicador antigo sem escolher a direção continua possível e não perde dado. Escolher a direção troca o progresso na hora e some com o convite.
8. A direção sobrevive a recarregar a página, ao rascunho e à edição. Os outros sete decks não mostram a pergunta.
9. API: direção inválida é recusada (400); direção enviada em outro deck é descartada; um PATCH sem o campo mantém a direção gravada; IC recebe 403, outro projeto 404, sem sessão 401.
10. Funciona em 390 px sem rolagem horizontal e por teclado; as opções têm nome para leitor de tela.
11. A mudança no banco só acrescenta uma coluna com valor padrão; atualizar um banco com cartas não perde nenhuma.

## Design

Revisão do designer em [design.md](design.md), com os cinco achados aceitos. Sem protótipo: cabe no que já existe. Reaproveitar `Choices` e `Err` em `EcoCardDeck`, e a caixa "VALOR DE HOJE" de `EcoFocus`. O convite é um texto pequeno dentro dessa caixa, abaixo do progresso, separado por um fio.

- `EcoFocus`, ficha: linha `MELHORA` com "Subindo" ou "Caindo", só com direção definida.
- `cardFace`, rodapé: com "cai", a direção vem antes da meta (`Semanal · melhora caindo · meta 5 dias`): se cortar, corta a meta, que já está no topo da carta. Com "sobe" ou sem direção, não muda.

## Contrato

- Banco: `EcoCard.direction String @default("")`, valores `''` (não informado), `'sobe'`, `'cai'`. Em `prisma/schema.prisma` e `prisma/schema.sql`.
- `lib/ecosystem.ts`: `ECO_DIRECTIONS = ['sobe', 'cai'] as const`, `type EcoDirection = '' | 'sobe' | 'cai'`, `EcoRule.direction?: true` (só em `indicadores`), `EcoCardView.direction: EcoDirection`.
- `ecoCardSchema`: `direction` opcional, aceita os três valores; inválido: "Escolha se ele melhora subindo ou caindo.". Em deck sem a regra vira `''`. Ausente no indicador continua ausente (`undefined`): o POST grava o padrão do banco e o PATCH não toca no campo. Assim uma aba aberta antes da publicação não apaga a direção.
- `cardView` em `lib/ecosystemData.ts` devolve `direction`.
- A obrigatoriedade em carta nova é da tela. A API aceita sem direção, que tem leitura segura.
- `components/ecosystem/meta.ts`: `goalProgress(value, target, direction)` devolve `{ pct: number | null; text: string | null; note: string | null } | null`, com `text` na linha principal e `note` na de apoio.

## Decisões

- 31/12 (PM): os indicadores já cadastrados ficam como "sem direção" e não mudam de leitura. Marcar todos como "Subindo" confirmaria em silêncio a suposição que causou o erro.
- 31/12 (PM): na queda, o progresso é meta ÷ valor, o espelho da conta de subida, sem pedir campo novo. O texto diz de quanto para quanto, porque a porcentagem sozinha não mostra o ponto de partida.
- 31/12 (PM): sem discovery nem protótipo; a resposta é conhecida e usa componentes existentes.
- 31/12 (PM, achado do QA): o convite também aparece quando valor e meta não dão para comparar ("3 dias" e "5%"). Fica assim: a direção aparece na ficha mesmo sem progresso.
- 31/12 (Gabriel): perguntou se o designer tinha revisado as cartas. Não tinha: o PM pulou a etapa. A revisão foi feita antes do merge, e o PM aceitou os cinco achados.
- 31/12 (designer e PM): a porcentagem sai do texto em "Caindo". A conta da barra continua a mesma.
