# Design: Toque e leitura no celular

Medidas para aplicar como estão. Testadas por CSS injetado em 390 × 844 (calendário e marcadores também em 360), no servidor local: opções dos decks, marcadores, calendário, blocos, título das skills e carta de indicador e de dimensão. As outras saíram da leitura do código. Estilos inline perdem para o CSS só com `!important`: onde a regra abaixo muda no celular, tire a propriedade do inline ou use `!important`, como o projeto já faz.

**Regra geral.** Alvo de 44 × 44. Quando o desenho for menor, o botão tem 44 e fica transparente, e um `<span aria-hidden>` dentro dele leva a borda e o fundo. Não use `::after` para crescer o alvo: o medidor lê a caixa do botão. Falta espaço? Diminua o vão, nunca o alvo.

## 1. Opções dos decks

| Peça | Medida |
|---|---|
| `chipStyle` | `minHeight: 44, minWidth: 44, padding: '6px 10px'`. O resto não muda |
| `removableChip` | `minHeight: 44` |
| `Choices` (`components/ecosystem/parts.tsx`) | `minHeight: 44, minWidth: 44, padding: '6px 10px'` |
| Vão entre opções | Continua `--sp-6`, nas duas direções |

O respiro lateral menor faz caber mais opções por linha. No editor de avatar, a carta vai de 2193 para 2273 px (+4%); com 12 px iria a 2373.

## 2. Marcadores do deck (`QuestionDeck`)

Todos os decks de hoje têm até 8 cartas. Em linha própria, 8 × 44 = 352 px cabem nos 358 px de 390. Os marcadores continuam tocáveis e não mudam de função.

- Botão: `width: 44, height: 44`. A barra de 22 × 6 não muda. `.wz-dots` com `gap: 0`.
- Sai o `data-wide`. A linha própria vira regra em telas estreitas, no lugar de `styles/motion.css:44`:

```css
.wz-dots{gap:0}
.wz-dots button{flex:0 1 44px;min-width:0}
@media (max-width:680px){.wz-nav{flex-wrap:wrap}.wz-dots{order:-1;flex:1 0 100%;justify-content:center}}
```

Acima de 680 px nada muda de lugar: 8 marcadores, "Voltar" e "Próxima" cabem nos 680 da folha. Se um deck passar de 8 cartas, ou em 360 px com 8, os marcadores encolhem juntos (41 px) e não passam da borda.

## 3. Calendário (`DateCalendar`)

No celular ele vira uma faixa de ponta a ponta da carta. Os dias ficam com 47 × 44 em 390 px e 41 × 44 em 360.

- Dia: `height: 44`. Setas: `44 × 44`. Mês e ano: `minHeight: 44`.
- Letras dos dias: `--fs-11`, `letterSpacing: 0`.
- O círculo desenhado do dia escolhido (52 × 46) não muda; ele não recebe toque.

```css
@media (max-width:520px){
  .coops-wz-card .tw-cal{margin:0 -28px;border-left:0!important;border-right:0!important;border-radius:0!important;padding:12px 4px!important}
  .coops-wz-card .tw-cal>div{gap:0!important}
}
```

O `-28px` é o respiro da carta. A regra só vale dentro dela, para não vazar na página `/ds`.

## 4. Brain gym: blocos (`bg-blk`)

O botão fica transparente (`padding: 0; border: 0; display: flex; align-items: center`) e um `<span>` com `width: 100%` leva o desenho de hoje.

| | Até 10 blocos | 20 blocos |
|---|---|---|
| Altura do botão | 44 | 24 |
| Altura do desenho | 30 na lista, 36 na carta aberta (como hoje) | 14 (como hoje) |
| `row-gap` / `column-gap` | 0 / `--sp-4` | 0 / `--sp-4` |

Para quem só lê (`<span>`), nada muda. A largura é uma exceção: veja a seção 9.

## 5. Cartas em que o título é o botão

Uma classe nova em `styles/card.css`, somada à atual:

```css
.ds-card-open{box-sizing:border-box;min-height:44px;padding:14px 0 8px!important;margin-bottom:-8px!important}
```

- **Skills:** no botão do nome, que hoje não tem classe. Mantém `marginTop: 'auto'`. A carta de quem se avalia continua com 340 px; a do manager, com as duas filas de notas, não foi medida.
- **Jornada:** nos três `.jr-open`. O de "Progresso do ciclo" leva também `marginTop: -14`, porque o rótulo fica logo acima.
- **Brain gym:** em `.bg-open`, com `marginTop: -14`, também na carta de sugestão.

O respiro ocupa o vão que já existe, e o nome fica no mesmo lugar. O foco contorna a área toda.

## 6. Carta de indicador e de dimensão (`EcoFocus`)

> Substituída pelo caminho B, na seção seguinte. Fica como registro da primeira versão.

Até 680 px, a ordem passa a ser título, valor (ou notas de 1 a 5), descrição e ficha. Acima disso continuam as duas colunas. Classes: `eco-fx-cols` na linha das colunas, `eco-fx-desc` na descrição, `eco-fx-side` na coluna da direita e `eco-fx-box` nas duas caixas (`face.big` e `rule.score`).

```css
@media (max-width:680px){
  .eco-fx-cols{gap:16px!important}
  .eco-fx-side{display:contents!important}
  .eco-fx-box{order:-1;flex:1 1 100%}
  .eco-fx-desc,.eco-fx-side>dl{flex:1 1 100%!important}
  .eco-fx-side>dl{order:1}
}
@media (max-width:520px){
  .eco-fx-head{gap:10px!important}
  .eco-fx-head>:first-child{width:44px!important;height:44px!important}
}
```

Com título de 4 linhas, "R$ 1.250.000" e 900 caracteres de descrição, a caixa do valor termina em 514 px e o rodapé começa em 684. Antes, ela começava em 1020. Na dimensão, termina em 347. A descrição continua inteira, sem "ver mais".

## Carta de indicador: caminhos comparados

Montados sobre a página real, com a mesma carta (título de 3 linhas, "R$ 1.250.000", descrição longa). Imagens em `/mnt/project-files/toque-no-celular/`: `opcoes-carta.png` (390 px) e `opcoes-carta-1280.png`.

| | A. Caixa antes da descrição (primeira versão) | B. Valor no topo, com o título | C. O valor abre a carta | D. Valor na pílula |
|---|---|---|---|---|
| Lê de relance | Sim, mas a caixa compete com o título | Sim: nome, número e barra numa leitura só | O número vem antes de dizer o que é | Não: a barra e quanto falta só ao toque |
| Cabe em 390 × 844 | O valor sim; a carta rola 427 px | Tudo, sem rolar | Tudo, sem rolar | Não: rola 79 px |
| Manager e IC | Serve aos dois | Serve aos dois; o IC só não vê "Editar carta" | Serve aos dois | Um toque a mais para os dois |
| Irmã das outras cartas | Caixa dentro da carta, que a lista não tem | Sim: a lista também põe o número solto no topo | Perde o ícone e inverte a ordem das outras | A pílula hoje só informa, não abre nada |
| Custo | Nenhum | Médio: só `EcoFocus` e o CSS dele | Médio | Médio, com um componente de abrir e fechar |

**Recomendação: B.** O valor mora no topo que já existe, sem bloco à parte, e o detalhe vem ao toque, como o Gabriel pediu no Brain gym e no perfil. Nesta comparação, a descrição e a ficha abriam ao toque; isso mudou depois, em "Dados da carta: formas comparadas". D segue a ideia da pílula ao pé da letra, mas esconde o que a pessoa veio ver e não atende ao critério 5.

B também valeu com valor e descrição curtos, sem direção, meta atingida, dimensão e a visão do IC. Em 360 × 740, o valor cabe sem rolar; o fim da descrição e a ficha, não.

**Decisão do PM:** B muda também 1280, e o critério 6 pede telas iguais ali. Em 1280 o valor fica à direita do título, e some a coluna vazia que a descrição curta deixa hoje. Vale para os 8 decks, porque a peça é a mesma; nos que não têm valor nem notas, o título ocupa a linha toda.

### Medidas de B (substituem a seção 6)

Ordem dentro de `.coops-fx-body`, que ganha a classe `eco-fx`:

1. **`eco-fx-top`**, a única parte que fica presa ao rolar: ícone de 44 × 44, a linha "INDICADORES › INDICADOR 4 DE 9" (`flex: 1; min-width: 0`) e o Fechar.
2. **`eco-fx-hero`**: `eco-fx-t` (título e pílulas) e, se houver `face.big` ou `rule.score`, `eco-fx-v`.
   - `eco-fx-v` tem o conteúdo de hoje da caixa, sem fundo, borda, respiro nem os rótulos "VALOR DE HOJE" e "HOJE E ALVO · DE 1 A 5". Os dois continuam em texto só para leitor de tela.
   - Número, meta, barra, textos de `goalProgress` e `Meter` não mudam.
   - "Diga se ele melhora subindo ou caindo em Editar carta." perde a linha de cima e o `paddingTop`.
3. **`<dl className="eco-fx-dados">`**: uma linha de dados, como "Squad / Status" na entrega aberta. Cada item é `<div><dt>Produto</dt><dd>Conta Aurora</dd></div>`, com o nome em caixa normal. Ordem: Métrica (Experimentos), Melhora (se houver direção), Produto, Ciclo. Saem tipo, frequência, status, fonte, impacto, confiança e adoção ou prazo, porque a pílula já os mostra.
4. **`eco-fx-desc`**: o rótulo e o texto inteiro, em `--fs-16`, `lineHeight: 1.6` e `white-space: pre-line`. Sem `LongText`. Sem descrição, "Sem descrição ainda.".

O rodapé não muda. Saem `eco-fx-cols`, `eco-fx-side`, `eco-fx-box`, `eco-fx-head` e as regras deles.

```css
.coops-focus .eco-fx{gap:var(--sp-20)!important}
.coops-focus .eco-fx>.eco-fx-top{display:flex;align-items:center;gap:var(--sp-12);padding-bottom:8px;margin-bottom:0;border-bottom:0}
.eco-fx-hero{display:flex;flex-wrap:wrap;align-items:flex-start;gap:var(--sp-16) var(--sp-28)}
.eco-fx-t{flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:var(--sp-10)}
.eco-fx-v{position:relative;flex:1 1 240px;min-width:0;display:flex;flex-direction:column;gap:var(--sp-10)}
.eco-fx-desc{display:flex;flex-direction:column;gap:var(--sp-8);padding-top:14px;border-top:1.5px solid color-mix(in srgb,var(--ink-900) 25%,transparent)}
.eco-fx-dados{display:flex;flex-wrap:wrap;gap:4px var(--sp-16);margin:0;font-size:var(--fs-13);line-height:1.45}
.eco-fx-dados>div{display:flex;gap:5px;min-width:0}
.eco-fx-dados dt{flex:none;font-weight:700}
.eco-fx-dados dd{margin:0;min-width:0}
@media (max-width:680px){.coops-focus .eco-fx{gap:var(--sp-12)!important}}
```

Em 1280 a carta continua com 760 px de largura: título e valor lado a lado, descrição na largura toda. Até 680 px as duas partes do topo se empilham sozinhas. Nada abre no lugar: o que não couber, a carta rola.

### Dados da carta: formas comparadas

Regra do Gabriel, 01/01/2027: nada abre em drop down. Saem a "Ficha da carta" e o "Ver tudo". A carta aberta já é o detalhe, então mostra tudo. Imagem: `/mnt/project-files/toque-no-celular/opcoes-ficha.png`.

| Com a carta longa, em 390 × 844 | Dados à vista sem rolar | Quanto rola | Irmã das outras | Repete a pílula |
|---|---|---|---|---|
| **A. Linha sob o topo (recomendada)** | Sim | 150 px | Mesma linha de Entregas, em outro lugar | Não |
| B. Grade de duas colunas antes do texto | Sim | 205 px | Não há grade assim nas cartas abertas | Sim |
| C. Linha no fim, como em Entregas | Não | 165 px | Sim, igual | Não |
| D. Tabela no fim | Não | 272 px | Não | Sim |

**Por que A:** os dados moram no topo que já existe, aparecem sempre, e o texto longo fica por último, sem nada escondido embaixo dele. Em Experimentos, a métrica passa a ser lida antes da hipótese. C seria a mais fiel a Entregas, mas uma descrição pode ter 2000 caracteres, e os dados sumiriam lá embaixo.

Valor, meta e barra terminam em 361 px, e o rodapé começa em 684: o critério 5 continua atendido. Com descrição curta, na dimensão e nas cartas sem valor, nada rola em 390. Em 1280, nenhuma das quatro cartas testadas rola. Em 360 × 740, o valor e os dados cabem, e o texto rola.

## 7. Outros controles

| Peça | Medida |
|---|---|
| Posição: subir, descer, remover (`RowButton`) | Botão 44 × 44 transparente, desenho de 36 × 36 no `<span>`. Os três num `<span>` com `display: flex; gap: 0` |
| Linha da escada (`.pw-row`) | `padding: '4px 0 4px 10px'`. Até 480 px, `margin-left: 0`, para sobrar largura para o nome; o número já diz a ordem |
| `pw-seg`, "Usar sugestão" | `minHeight: 44` |
| `pw-link` "Editar" / "Descrever" | `minHeight: 44, minWidth: 44`; o `<li>` passa a `padding: '0 14px 12px'` |
| `.coops-abtn`, `.coops-apill` | `min-height: 44px` |
| Marca "coops." | `display: 'inline-flex', alignItems: 'center', minHeight: 44` |
| Nota do manager em Skills | `height: 44` |
| Links e anexos da mesa, das entregas e dos registros; "abrir conteúdo ↗"; "Abrir o deck →" | `display: 'inline-flex', alignItems: 'center', minHeight: 44, minWidth: 44`. Em lista, o vão entre eles vira 0 |
| "Ver todas as cartas" | `minHeight: 44` |
| "Suposições do agente" | `<details>` com `padding: '0 16px'`; `<summary>` com `padding: '12px 0', lineHeight: '20px'`; a lista ganha `paddingBottom: 12` |
| Remover link (folha da mesa) | `minHeight: 44` |
| Abas do painel do cadastro e do convite | Trocam o destaque, então são controles. Botão `height: 44, minWidth: 44`, transparente, com a barra de 10 px dentro. A barra ativa ocupa o botão todo e as outras têm `max(30px, 100% - 14px)`, para a ativa se destacar (70 e 30 px em 390). A fila ganha `margin: '-17px 0'` |
| Botões da carta de projeto no hub | `padding: '0 8px'`. Em 360 px, "Gestão de time" não cabe com 18 |
| `.coops-mban-btn` | `max-width: 100%` |

Não consegui repetir os 6 px de "Iniciativas" e "+ Adicionar liderança" em 390: paradas, as duas telas ficam dentro da borda. Meça de novo depois da animação de entrada, com os dados do roteiro que acusou.

## 8. Textos de 11 px

`--fs-9`, `--fs-9-5`, `--fs-10` e `--fs-10-5` saem de `styles/tokens.css`, e todo uso vira `--fs-11`. `label(9.5)`, `label(10)` e `label(10.5)` viram `label(11)`, com o mesmo espaçamento. O mesmo vale para os tamanhos fixos em `avisos.css`, `deck-motion.css` e `.s11-minit`. Onde o texto aperta:

| Onde | Ajuste |
|---|---|
| `.coops-newtag` | `font-size: 11px`, `padding: 3px 9px` (21 px de altura) |
| `.coops-nbadge` | `font-size: 11px`, `padding: 3px 10px` (21 px, hoje 22) |
| `.coops-peek` | Rótulo `font: 11px/1`, `white-space: nowrap`; a ficha passa a `padding: 6px 14px`. O rótulo sobe e o título aparece mais do que hoje |
| "PROJETO" e "MANAGER" no cabeçalho | `lineHeight: 1.2`. O nome do projeto continua cortando com "…" |
| "NOTA DE {NOME}" em Skills e Saúde | `textAlign: 'right', overflowWrap: 'anywhere'` e `minWidth: 0` na coluna: nome longo quebra |
| Pontas das escalas ("COMEÇANDO" / "SINAL ATINGIDO", menor / maior) | `gap: 'var(--sp-8)'` e `textAlign: 'right'` no segundo texto |
| Selos em pílula (categoria, "EM ANDAMENTO", `CardTag`) | Mesmo respiro; quebram de linha inteiros, nunca no meio |

## 9. Exceções

Para o PM registrar em "Decisões" e o roteiro conhecer:

| Peça | Tamanho | Por quê | Caminho de 44 px |
|---|---|---|---|
| Blocos do Brain gym (`.bg-blk`) | 25 × 44 com 10 blocos, 25 × 24 com 20. Com 5, 53 × 44 | 10 por linha não cabem na carta, e quebrar em mais linhas dobraria a altura dela | Os botões − e + na mesma carta chegam a qualquer valor |
| Dias do calendário abaixo de 390 px | 41 × 44 em 360 | 7 × 44 = 308, e a carta tem 299 | Não há. Passa do mínimo de 24 px do WCAG 2.5.8 |
| Marcadores com 8 cartas abaixo de 390 px | 41 × 44 em 360 | 8 × 44 = 352, e a folha tem 328 | "Voltar" e "Próxima" |

No roteiro, em 390 px, só `.bg-blk` fica fora da regra de 44, com mínimo de 24 × 24.

## Revisão das telas prontas

01/01/2027, em 390 × 844 e 1280 × 900. **Aprovado com uma correção.** As medidas das seções 1 a 8 estão aplicadas, sem corte nem sobreposição nas telas vistas.

| Gravidade | Onde | O que corrigir |
|---|---|---|
| Bloqueia (critério 1) | "Editar" do impacto, na entrega aberta (`EntregasClient.tsx`, só aparece com impacto preenchido) | Está com 37 × 24. Usar `minHeight: 44, minWidth: 44, padding: 0, margin: '-10px 0', textAlign: 'right'`: a caixa não cresce. Incluir a entrega aberta com impacto no roteiro |
| Detalhe | Abas do cabeçalho acima de 480 px (`AppHeader.tsx`) | Têm 40 de altura, como na `main`. `padding: '12px 16px'` leva a 44. Não fere o critério 1, que é de 390 px |
| Detalhe, já era assim | Ficha atrás da pilha (`.coops-peek`) | Com o cursor em cima, as camadas da pilha e o selo cobrem quase todo o rótulo e o título. Fica para outra atividade |

### Carta aberta do Ecossistema (caminho B) e abas do cadastro

01/01/2027, em 390 × 844, 360 × 740 e 1280 × 800, como manager. **Aprovado, com um detalhe que não bloqueia.** O código segue as medidas de B.

- **Valor, meta e barra:** à vista sem rolar nas três larguras, com título de 3 linhas, "R$ 1.250.000" e descrição longa. Em 390 e 1280 a carta fechada não rola. Nada rola para o lado.
- **Ficha ao toque (retirada depois, pela regra do Gabriel):** termina 12 px acima do rodapé preso nas três larguras, e o nome dela não some atrás do topo. O ajuste do front-end fica e entrou nas medidas.
- **Troca de carta:** a ficha volta recolhida.
- **Deck sem valor (Visão):** o título ocupa a linha toda, sem buraco, em 390 e 1280.
- **Abas do cadastro:** alvos de 44 de altura e 44 ou mais de largura. A ativa se destaca: 70 contra 30 px em 390, e 234 contra 45 em 1280.

**Detalhe, não bloqueia.** Em 360 px, "Próxima" cai sozinha para outra linha e o rodapé ocupa três. B não mexeu no rodapé. Sugestão pela conta das larguras, ainda não testada: `@media (max-width:389px){.coops-fx-foot{gap:6px!important}.coops-fx-foot>.coops-btn--outline{padding:0 10px}}`.
