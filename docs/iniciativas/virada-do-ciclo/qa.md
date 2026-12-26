# QA: Virada do ciclo na Jornada

## Rodada 1 · 26/12/2026 · APROVADO

Os 15 critérios passaram. Há um problema importante na regra da especificação, ligado à troca da duração do ciclo, para o PM decidir antes do merge.

Base: `npm run typecheck` e `npm run build` sem erros; `npm test` com 198 testes passando. Fluxo novo: `e2e/virada-ciclo.mjs`, sem falhas e sem erros no console. A virada foi simulada recuando o campo `cycle` e, à parte, com um servidor de relógio adiantado para 02/01/2027.

### Critérios de aceite

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Primeira carta da grade em Ciclo atual; aviso também em Objetivos e Focos; textos no plural e no singular. Com o relógio em 02/01/2027: "1 carta ficou do Q4 2026" |
| 2 | Passou | Sheet com as duas cartas, tipo, título, 50% e 2→4 |
| 3 | Passou | Cópia comparada campo a campo no banco; continua na grade depois de recarregar |
| 4 | Passou | Campo preenchido, editado e apagado; a cópia usa o campo e a original não muda. Objetivo sem prazo não mostra o campo |
| 5 | Passou | Encerrar não apaga; Desfazer funciona no sheet e na página; desfazer um "continuar" dá 409; cópia removida não traz a original de volta |
| 6 | Passou | O sheet fecha, o aviso some e nada volta ao recarregar |
| 7 | Passou | Atingida, removida e de ciclo mais antigo ficam fora, inclusive depois de decidir tudo; sem pendências, Jornada e perfil como antes |
| 8 | Passou | Clique duplo na tela e quatro decisões simultâneas na API: só uma vale. Quem chega depois vê a mensagem e a lista atualizada |
| 9 | Passou | Sem conexão, erro 500 e sessão expirada: carta e mensagem ficam. Nos dois primeiros, o prazo digitado também foi conferido |
| 10 | Passou | IC em 390 px e manager em 1280 px; o link abre em Ciclo atual mesmo com outro filtro lembrado; sem pendências, o IC vê a trava de sempre |
| 11 | Passou | Ciclos anteriores e Histórico de ciclos; o 50% da original ficou igual depois de a cópia ir a 100% |
| 12 | Passou | "VEIO DO Q3 2026" na carta em foco |
| 13 | Passou | Sem sessão 401; outro IC 403; manager e IC de outro projeto 404; carta de outra pessoa 404; o manager decide pela pessoa |
| 14 | Passou | Notas comparadas antes e depois, sem nota e com notas nos dois ciclos |
| 15 | Passou | 390 px sem rolagem lateral, também com título de 500 letras; percurso inteiro por teclado com foco visível; resultado em região anunciada; fluxo completo com menos movimento ligado |

### Problemas

1. **Importante · PM (regra), depois `dev-backend`.** Trocar a duração do ciclo pode esconder cartas em aberto na virada seguinte. Nada é apagado, mas o aviso não aparece. Reproduzido com o relógio em 02/01/2027:
   - **3 → 6 meses:** a pessoa tem cartas do Q4 2026 já decididas e duas em aberto no S2 2026 (uma cópia e uma nova). Na virada para o S1 2027: esperado, 2 cartas pendentes; obtido, nenhum aviso. O ciclo de origem escolhido é o Q4, porque começou depois do S2.
   - **3 → 6 → 3 meses:** no semestre, a pessoa decide as cartas do Q4; a duração volta para 3 e elas seguem em uso no Q4. Na virada para o Q1 2027: esperado, as cartas em aberto pendentes; obtido, nenhum aviso, porque guardaram a decisão tomada no semestre.
   - O código segue a especificação; o que falta é a regra para esses casos.
2. **Detalhe · `dev-frontend`.** Depois de um erro numa carta, a mensagem "Não deu para salvar. Tente de novo." continua nela enquanto a pessoa decide outra carta com sucesso.

### Regressão

- Jornada, comparada com a `main`: criar foco pela tela (e a nota de skill que ele gera), marcar atividade, remover carta e pilha do perfil se comportam igual.
- `segmento-livre.mjs` passa. `jornada-saude`, `person-flow`, `time-flow` e `squad-flow` falham no mesmo ponto na `main` e na branch: estão desatualizados (três criam membro sem senha, hoje obrigatória). Mesmo com a senha corrigida, `jornada-saude` e `person-flow` param mais adiante, também igual na `main`.
- `/ds`: o erro de hidratação e a rolagem lateral em 390 px já existem na `main`.

### Diff

Sem mudança fora do escopo. O banco só ganha duas colunas opcionais, sem `@unique`. O `prisma db push` da branch, num banco com o esquema da `main` e uma carta, passou sem pedir confirmação e manteve a carta. `schema.sql` passou a incluir a tabela `JourneyGoal` inteira, que faltava.

### Não testado

- Leitor de tela real: foi conferida a marcação e o foco, não a fala.
- Navegadores além do Chromium.
- Telas de Saúde, power ups, entregas e squads além do ponto em que os fluxos antigos param; a mudança não toca nelas.

## Rodada 2 · 26/12/2026 · APROVADO

Reteste dos dois problemas da rodada 1. Os dois estão resolvidos, e não apareceu regressão.

Base: `npm run typecheck` e `npm run build` sem erros; `npm test` com 205 testes passando. `e2e/virada-ciclo.mjs` inteiro, com a data real, sem falhas e sem erros no console. Nenhuma expectativa antiga precisou mudar; entraram cinco verificações: a mensagem de erro que some e a virada com semestre e trimestre como origem.

### Problema 1: troca da duração · resolvido

Conferido na tela, com o relógio do servidor avançando e a duração trocada em Dados do projeto. Em cada caso, foram conferidos o nome no aviso, as cartas do sheet, a decisão (que passa pela rota) e o ciclo da cópia.

| Caso | Resultado |
|---|---|
| 3 → 6 em dezembro, Q4 todo decidido, virada para o S1 2027 (era a falha) | Passou: "2 cartas ficaram do S2 2026", a cópia e a nova |
| 3 → 6 com uma carta do Q4 sem decisão | Passou: as do Q4 e do S2 juntas, com o nome do Q4; decidida a do Q4, o nome passa a S2, e volta com o Desfazer |
| 3 → 6 → 3, virada para o Q1 2027 | Passou, como no limite aceito: oferece a cópia do semestre e a carta sem decisão; a encerrada no semestre fica no histórico |
| 6 → 3 em agosto, virada para o Q4 2026 | Passou: as cartas do Q3 aparecem, mesmo com o S2 ainda aberto; na virada para o Q1 2027, só as do Q4 |
| 3 → 4 em dezembro, virada para o C1 2027 | Passou: "1 carta ficou do C3 2026" |
| 3 → 4 em agosto, viradas para o C3 2026 e o C1 2027 | Passou: Q3 e C2 juntos; depois, só o C3 |

Chamada direta à rota: carta já decidida 409; encerrar e desfazer cartas dos dois ciclos de origem 200; continuar 201. Decidido tudo, nada voltou ao recarregar.

### Problema 2: mensagem de erro · resolvido

Depois do erro numa carta, encerrar ou continuar outra limpa a mensagem e mantém o prazo digitado. Com erro em duas seguidas, só a última mostra mensagem. A nova tentativa grava o prazo digitado.

### Problemas

1. **Detalhe · `dev-frontend`.** O "Desfazer" some se a decisão seguinte falha. Passos: encerrar a carta A; tentar continuar a B com erro 500. Esperado: ainda poder desfazer a A, já que nada mais foi decidido. Obtido: o aviso com "Desfazer" some, e a A não tem outro caminho de volta na tela. Não foi verificado se já era assim na rodada 1. **Corrigido depois pelo PM**, com verificação nova em `e2e/virada-ciclo.mjs`.

### Não testado

- O que já estava na lista da rodada 1.
- Os critérios sem relação com as correções foram conferidos só pelo fluxo automático.
- Com o relógio adiantado só no servidor, o console acusa diferença em "semana N de 14" entre servidor e navegador. É efeito da simulação: com a data real não aparece.
