# Design: Direção do indicador

## Revisão · 31/12/2026 · BOM, COM DOIS AJUSTES

Primeira revisão de design desta mudança, que foi construída sem ela. Vista rodando, em 1280 e 390 px, como manager e IC, ao lado do protótipo (`Coops22-Ecossistema`) e das cartas de Dimensões e Experimentos. A carta parece irmã das outras e nada quebra. Os dois achados importantes são o texto do progresso e o rodapé da lista.

Imagens de hoje em `/mnt/project-files/direcao-do-indicador/revisao/`; `proposta-1280.png` e `proposta-390.png` simulam os achados 1, 2 e 4.

## Nasceu nesta mudança

### 1. Importante · Carta aberta, caindo e longe · 1280 e 390

**Problema.** "63% da meta do ciclo" não se sustenta quando o indicador cai. Com valor 8% e meta 5%, a leitura natural de "63% da meta" é 3,15%, ou seja, meta batida. Também parece dizer que 63% da queda já aconteceu, o que não sabemos. Num indicador em porcentagem ficam três na mesma caixa (8%, 5%, 63%). E a frase quebra no meio: "falta cair de 8% / para 5%".

**Solução.** A frase vem primeiro, sozinha na linha. A porcentagem sai de "caindo" e continua em "subindo", onde valor ÷ meta é literal. A barra e a sua conta não mudam.

| Estado | Linha principal | Linha de apoio |
|---|---|---|
| Caindo e longe | `Falta cair de 8% para 5%` | nenhuma |
| Subindo e longe | `Falta subir de 42% para 55%` | `76% da meta do ciclo` |
| Meta atingida, nas duas direções | `Meta atingida` | nenhuma |
| Caindo, meta zero (sem barra) | `Falta cair de 3 para 0` | nenhuma |
| Sem direção | não muda: `60% da meta do ciclo`, em `--fs-13` e peso normal | |

- Principal: `fontSize: 'var(--fs-14)', fontWeight: 600`. Apoio: `fontSize: 'var(--fs-13)'`. As duas em `EcoFocus`, no lugar do texto atual, abaixo da barra, com o `gap` da caixa.
- `goalProgress` passa a separar as duas linhas, por exemplo `text` e `note`.
- Dentro do valor e da meta, trocar espaços por espaço que não quebra (`\u00a0`). Hoje sai "falta cair de R$ / 1.200.500,00".

Com valores curtos cabe em uma linha nas duas larguras. Com valores longos ocupa duas, e o "R$" não se separa do número.

**Decisão do PM:** muda a tabela "Regra do progresso", os critérios 2 e 4 e os testes que leem esses textos. Imagens: `1280-carta-caindo-longe`, `390-carta-caindo-longe`, `1280-carta-longo`.

### 2. Detalhe · Carta aberta, meta atingida · 1280 e 390

**Problema.** A melhor notícia da carta é o menor texto da caixa, igual ao "76% da meta do ciclo".

**Solução.** Já resolvido pela linha principal do achado 1. Sem cor nova nem selo. Imagem: `1280-carta-caindo-atingida`.

### 3. Importante · Carta na lista, caindo · 1280

**Problema.** "melhora caindo" é o fim de um rodapé de uma linha, então é a primeira coisa a ser cortada. "Semanal · meta 5 dias · melhora caindo" cabe por 4 px; com "meta 10 dias" já corta. Com valor em reais corta nas duas larguras. Sem isso, 8% com meta 5% volta a parecer meta batida, que é o erro de origem.

**Solução.** Em `cardFace`, só com `cai`, a direção vem antes da meta: `Semanal · melhora caindo · meta 5 dias`. Se cortar, corta a meta, que já está no topo da carta. O resumo antes de salvar usa a mesma linha e acompanha. "Subindo" e sem direção não mudam. Imagens: `1280-lista`, `390-lista` (carta "Tempo médio…").

### 4. Detalhe · Carta aberta, convite do manager · 1280 e 390

**Problema.** O convite tem o mesmo peso e tamanho do progresso logo acima, e parece continuação do dado.

**Solução.** Manter o texto e separar com um fio: `borderTop: '1.5px solid color-mix(in srgb, var(--ink-900) 25%, transparent)', paddingTop: 'var(--sp-10)'`, o mesmo fio da ficha. Imagem: `390-carta-sem-direcao`.

### 5. Detalhe · Segunda pergunta · 1280 e 390

**Problema.** O texto de apoio lista o que responder e não cita a direção, a única resposta obrigatória da carta. O aviso de erro também não fica ligado ao grupo: quem usa leitor de tela ouve o aviso, mas não encontra o grupo marcado como inválido, como acontece com o nome.

**Solução.**
- `h2` de `indicadores`: `Como é calculado, o valor de hoje, a meta do ciclo e se ele melhora subindo ou caindo.`
- `Choices` ganha `invalid?: boolean`, que põe `aria-invalid` no `radiogroup`. Passar `err === 'direction'`. Sem mudança visual.

Imagens: `390-pergunta-erro`, `1280-pergunta-escolha`.

## Já existia

Nada disto bloqueia a mudança. Ficam para a fila do PM, se ele quiser.

- **Detalhe · opções de resposta · 1280 e 390:** as opções de `Choices` têm 40 px de altura, abaixo dos 44 px dos outros alvos, e as setas do teclado não trocam a opção. `components/ds/RadioPills.tsx` já trata as setas. Vale para os oito decks.
- **Detalhe · resumo · 390:** "Colocar no deck" quebra em duas linhas no botão.
- **Detalhe · segunda pergunta com erro · 390 × 844:** o aviso empurra "Próxima" para a borda e ela aparece cortada. O aviso fica visível e a tela rola.
- **Detalhe · lista · 1280 e 390:** o rótulo sai "META 5 dias", metade em maiúscula. É igual ao protótipo.

## Está bom

- "ELE MELHORA", "Subindo" e "Caindo": curto, claro e sem termo técnico. Nada vem marcado, e a escolha se destaca bem.
- O aviso de erro diz o que fazer e fica junto da pergunta.
- `MELHORA` na ficha usa o mesmo padrão das outras linhas.
- Meta zero sem barra: a frase basta.
- Valores e textos longos: sem rolagem lateral, sem sobreposição, em 1280 e 390.
- IC sem direção: vê a carta de sempre, sem um pedido que não pode atender.
- Barra decorativa com o texto ao lado: a informação não depende do desenho nem da cor.

## Vi e não mudaria

- **Pilha do deck:** segue "Contas canceladas: 8% · meta 5%". É só um resumo da primeira carta.
- **Resumo com "Subindo":** não repete a escolha. É coerente com a lista e já foi decidido na especificação.
- **Cor de alerta ou de sucesso na barra:** o design system não usa esse código no Ecossistema.

## Ordem sugerida

Achados 1 e 3 antes do merge. Os achados 2, 4 e 5 são pequenos e cabem na mesma rodada.
