# Hero do perfil, simples no celular e no computador

Status: pronto para o merge
Pedido em: 01/01/2027 (Gabriel, ao ver o PR 200 no celular) · Branch: claude/project-thread-maywov · PR: https://github.com/gabrielpms/coops-dp/pull/200

## Pedido

Nas palavras do Gabriel, em ordem: "No mobile precisamos pensar em uma solução melhor"; "Será que não vale combinar o papel e o nível de senioridade numa mesma coisa? O tempo de Coops não importa tanto e sim o tempo de empresa"; "a ideia era usar tags para ser uma visão simplificada"; "Desktop e mobile podem ter visualizações diferentes"; "Vamos listar as 4 infos mais importantes?"; "Acho que o champion é mais importante que tempo de casa. Ou mantemos o nome da squad e o ícone acima do avatar". Entre os dois caminhos, ele escolheu o segundo. Em 02/01: "Se champion for um power up? Faz sentido?" e "A skill principal poderia voltar". Ao ver o desenho: "No desktop não precisa mostrar o label skill principal, só o nome da skill e o ícone" e "Falta o ícone para editar o squad ao lado do nome da squad".

## Problema e objetivo

O hero juntou, com o tempo, sete coisas de pesos diferentes: linha do squad, cargo, nível, skill principal, tempo, conversa, mudar de squad e champion. No celular, viraram uma pilha de quase 800 px, e quem abre o perfil não sabe para onde olhar.

- **Objetivo:** num relance, quem é a pessoa, em que squad, em que ponto da carreira e quando foi a última conversa. O resto, a um toque.
- **Como saber que deu certo:** no celular, o hero completo cabe em até 450 px (eram 797), com no máximo duas linhas de tags.

## O que entra

1. **Acima do avatar:** "SQUAD PAGAMENTOS". Para o manager, em perfil de outra pessoa, nome e lápis formam um botão que abre a folha de squad; sem squad, "+ Squad" abre a mesma folha. Os demais só leem o nome, ou nada.
2. **Abaixo do nome, quatro tags:** papel e nível em uma só, que abre a carta; skill principal, que só informa; última conversa, que abre a carta do ano (sem mudança na carta); tempo de empresa, que só informa. No computador, em uma linha; no celular, em até duas.
3. **Champion é power up.** Cada frente aberta que a pessoa conduz vira uma carta em Power ups, antes das outras, com squad, nome e progresso, que leva à frente. Vem da frente: ninguém cadastra nem remove pelo perfil.
4. **A carta do papel** passa a trazer, antes do que falta para o próximo nível, os fatos: squad, empresa (tempo e data; manager: Informar ou Mudar) e skill principal inteira.
5. **Data de entrada na empresa:** o manager informa, corrige ou tira pela carta. Até aqui, só dava para informar no cadastro da pessoa.
6. **Textos:** "de casa" vira "de empresa" onde o tempo aparece por extenso, e o cadastro pergunta quando a pessoa entrou na empresa.

## O que sai do hero

"Mudar de squad" solto, caixa de champion, tempo de Coops, "MEU PERFIL" e o nome do projeto na linha de cima, e os ícones de novidade na tag da conversa (continuam na carta dela).

## O que fica de fora

Mudar o cargo pelo perfil; a própria pessoa ou um IC mudar a data de entrada; avisar a pessoa quando a data muda; a carta do ano.

## Critérios de aceite

1. Em 390 px, com o nome em uma linha, o hero completo tem até 450 px de altura, e as quatro tags ocupam no máximo duas linhas. De 901 px para cima, uma linha. Em 360, 390, 768, 901, 1024 e 1280 px não há rolagem lateral.
2. Papel e nível estão em uma tag só, que abre a carta em foco. Os estados da especificação de posição e nível valem na nova tag: completa, nível mais alto, falta o nível, sem posição, projeto sem posições. Sem posição, o manager em outro perfil lê "Sem nível" quando o projeto tem posições, e a carta abre com os fatos e a ação de definir.
3. O squad aparece acima do avatar. Cada frente aberta de que a pessoa é champion aparece em Power ups, antes dos outros, com squad, nome inteiro e o mesmo progresso da frente; tocar leva à frente, e não há como remover por ali. A carta só é link para quem pode abrir a frente: o manager, ou a própria pessoa quando é membro daquele squad. Para a pessoa que é champion em um squad de que não faz parte, é a mesma carta, só para ler. Frente encerrada ou removida sai. Sem champion, a seção é a de hoje.
4. Em perfil de outra pessoa, o manager muda o squad em um lugar só: a linha acima do avatar, com o nome e um lápis, é um botão e abre a folha de squad de hoje. O lápis aparece sempre, mesmo com nome longo ou vários squads. Sem squad, "+ Squad" ocupa o mesmo lugar e abre a mesma folha. Ao fechar, com ou sem salvar, o foco volta a esse botão. A carta do papel mostra o squad, sem ação. A própria pessoa e ICs leem só o nome, sem lápis.
5. O tempo usa só a data de entrada na empresa. Sem data, a tag não aparece, e o tempo de Coops não aparece em lugar nenhum do perfil. Com menos de um mês: "1º mês de empresa". De 1 a 11 meses: "8 meses de empresa". Depois, anos inteiros: "1 ano de empresa". A carta mostra anos e meses, e a data.
6. O manager informa, muda e tira a data pela carta; a tag e a carta mudam sem recarregar. Data futura ou inválida é recusada, na tela e na API. A data escolhida é a que aparece, em qualquer fuso do navegador.
7. Na API da data: sem sessão, 401; IC, 403; manager de fora do projeto, 404; pessoa de outro projeto ou removida, 404; manager no próprio perfil, 403.
8. Papel, nível, squad e skill longos cortam com reticências na tag, sem quebrar uma palavra entre linhas, e aparecem inteiros na carta. Nada passa por cima de nada.
9. Uma janela por vez, e ao fechar o foco volta a quem abriu. Teclado, foco visível, Esc, 44 px de toque, 11 px de texto e movimento reduzido.
10. Permissões e privacidade de hoje continuam: nível só para a pessoa e os managers; saúde nunca muda a tag da conversa.
11. A barra que aparece ao rolar segue as mesmas regras: squad, cargo, skill principal e tempo de empresa; sem tempo de Coops.
12. O resto do perfil, Time, cadastro de pessoa e a carta do ano não mudam, fora os textos do item 6. Os power ups cadastrados continuam iguais: adicionar, remover e progresso.

## Contrato

`PUT /api/projects/[id]/people/[personId]/joined`, corpo `{ "joinedAt": "2025-08-04" }` ou `{ "joinedAt": null }` para tirar. Responde `{ ok: true }`. Erros: 400 "Data inválida" ou "Escolha uma data até hoje."; 401; 403; 404, com os textos da rota de posição. Aceita até o dia de hoje em Brasília.

`app/p/[projectId]/pessoas/[personId]/page.tsx` passa à tela o dia como `AAAA-MM-DD`. `lib/format.ts` ganha o tempo curto da tag.

## Design

[Protótipo](prototipo.html): o estado, a largura e a resposta da API se escolhem na barra de cima. Os caminhos comparados estão em [opcoes.html](opcoes.html). O CSS pronto está no protótipo, entre `NOVO` e `fim do NOVO`, só com tokens: leve para `styles/profile.css`.

### Peças

| Trecho | O que usar | O que muda |
| --- | --- | --- |
| Tag e carta do papel | `components/person/PositionTag.tsx`, com `FocusCard` e `DetailMark` | A tag ganha o cargo e o nível; a carta ganha os fatos. Existe mesmo sem posição |
| Conversa | `components/person/YearTag.tsx` | Só o texto da tag. Os ícones de novidade saem dela e ficam na carta |
| Tempo de empresa | Novo `.hp-info`, um `<span>` | Lisa, sem borda, sombra nem sinal, porque não abre nada |
| Skill principal | Novo `.hp-info.hp-skill`, um `<span>` com a estrela do deck de Skills | Lisa, em `--deck-skills`. Sai a pílula de hoje |
| Linha de cima | Novo `.hp-top`, no `ProfileClient` | Para o manager em outro perfil, o botão `.hp-muda`: nome e lápis, ou "+ Squad". Para os demais, só o nome |
| Lápis | Novo `Pencil` em `components/ds/icons/PersonTagIcons.tsx` | O mesmo traço de "Editar carta", em `components/ecosystem/EcoFocus.tsx` |
| Champion | Novo `.coops-pu.hp-pu`, um `CoopsLink` em Power ups | Sai a caixa do hero |
| Fatos | Novo `.hp-fatos`, um `<dl>` | Serve a outras cartas com pares de nome e valor |
| Folha de squad | `components/team/PersonSquadDeck.tsx` | Não muda |
| Folha da data | `BottomSheet`, `DateCalendar`, `Title`, `Help` e `Err` (`components/wizard/parts.tsx`) | Nova. Sem `QuestionDeck`: com uma carta só, ele a chama de "RESUMO" |

### Medidas

- **Linha de cima:** texto em `--font-mono` `--fs-12`, maiúsculas por CSS, 20 px de altura. Com ela, o hero começa a 28 px da borda; sem ela, a 44 px.
- **Botão do squad:** pílula de 32 px com borda, toque de 47, em `--lilac-200`; no hover e no foco, `--paper`. Lápis de 14 px depois do nome; quem corta é o nome. Nome e lápis ficam centrados como uma peça só. Sem squad, a mesma pílula, tracejada e sem fundo. Com ela, o hero começa a 22 px da borda.
- **Tags, na ordem:** papel e nível, skill principal, última conversa, tempo de empresa. Papel em menta, ou `--paper` sem posição; skill em `--deck-skills`; conversa em `--paper`; tempo em `--lilac-200`. Quem abre algo tem borda e sombra; skill e tempo são lisas. 36 px de altura, toque de 48.
- **Até 900 px:** duas duplas (`.hp-dupla`), uma por linha, em `--fs-13`. Na primeira, papel e skill têm 48 px e dois andares: cargo em cima, nível embaixo; a skill quebra em até duas linhas. Na segunda, conversa e tempo, com textos curtos. Sem skill, o papel volta a um andar.
- **Até 374 px:** sem a estrela da skill e com menos espaço interno.
- **De 901 px para cima:** uma linha. Até 1099 px, `--fs-14`, conversa com texto curto. De 1100 em diante, `--fs-15` e "Conversa há 12 dias".
- **Skill:** estrela e nome em qualquer largura, também na barra ao rolar. Até 374 px, só o nome. "Skill principal: " fica no texto só para o leitor de tela.
- **Cortes:** cargo e nível cortam na letra, com `white-space: nowrap` e reticências, sem vão antes da escada. No celular, a skill quebra entre palavras. De 901 px para cima, a tag do papel encolhe antes da skill.
- **Altura em 390 px, com nome em uma linha:** 444 px para o manager em outro perfil e 438 para a própria pessoa. Com nome em duas linhas, 36 a mais.

### Estados do hero

| Estado | Linha de cima | Tags |
| --- | --- | --- |
| Manager em outro perfil | "SQUAD PAGAMENTOS" e lápis, em um botão | Papel, skill, conversa, tempo |
| A própria pessoa | "SQUAD PAGAMENTOS", só texto | "Meu ano" no lugar da conversa, nas regras de hoje |
| Sem squad, manager | "+ Squad" | As mesmas |
| Sem squad, a própria pessoa | Nada | As mesmas |
| Vários squads | "SQUADS PAGAMENTOS · CADASTRO", com reticências; o lápis fica | As mesmas |
| Referência no squad (hoje "LIDERADA") | Igual a quem não é; a palavra sai | As mesmas; o fato vai para a carta |
| Falta o nível | Sem mudança | "Product Designer Falta o nível", menta, sem escada |
| Sem posição, manager, projeto com posições | Sem mudança | "Product Designer Sem nível", em `--paper` |
| Sem posição, os outros casos | Sem mudança | Só o cargo, em `--paper`, com o sinal de detalhe |
| Sem skill | Sem mudança | Sem a tag de skill |
| A própria pessoa, sem nada para a carta mostrar | Nada | Cargo em `.hp-info`, que não toca |
| Sem data | Sem mudança | Sem a tag de tempo; a conversa fica centrada |
| Sem conversa | Sem mudança | "Sem conversa" |

Conversa no celular: "Hoje", "Ontem", "Há 12 dias", "Há +1 ano". No computador: "Conversa hoje", "Conversa há 12 dias", "Conversa há mais de um ano".

### Carta do papel

Menta com posição, `--paper` sem. Nesta ordem:

1. "PERFIL › PAPEL E NÍVEL"; "Product Designer, Pleno"; "Nível 2 de 3". Se o cargo for outro: "Posição: Product Designer · nível 2 de 3". Sem nível: "Falta o nível". Sem posição, só o cargo.
2. Fatos, um por linha. No celular, o nome do fato fica em cima do valor. Os botões são `Button` `outline` `compact`, só para o manager.
3. Com posição, as seções de hoje, na ordem e com os textos de hoje. Sem posição, a caixa da tabela abaixo.
4. Pé: a ação e, só quando há posição, "Só Marina e os managers do projeto veem".

| Fato | Valor | Apoio | Botão |
| --- | --- | --- | --- |
| Squad ou Squads | "Pagamentos", um por linha | "Referência no squad"; em vários, "Referência em Pagamentos" | |
| Squad, sem nenhum (só manager) | "Sem squad" | | |
| Empresa | "1 ano e 5 meses"; antes de um mês, "Menos de 1 mês" | "Desde 2 de agosto de 2025" | "Mudar" |
| Empresa, sem data (só manager) | "Sem data de entrada" | | "Informar" |
| Skill principal | "Pesquisa com usuários" | | |

| Sem posição | Caixa | Ação no pé |
| --- | --- | --- |
| Manager, projeto com posições | "Falta definir a posição" / "Com ela, você e Marina veem o nível atual e o que falta para o próximo." | "Definir posição" |
| Manager, projeto sem posições | "Este projeto ainda não tem posições" / "Crie a primeira para mostrar o nível de cada pessoa e o que falta para o próximo." | "Criar a primeira posição", para `/admin/[projectId]?aba=posicoes` |
| A própria pessoa, projeto com posições | "A liderança ainda não definiu o seu nível" / "Quando definir, você vê aqui o que falta para o próximo." | |
| A própria pessoa, projeto sem posições; manager no próprio perfil | Sem caixa, só os fatos | |

"Mudar", "Informar" e as ações do pé fecham a carta antes de abrir a folha. Ao fechar a folha, o foco volta à tag do papel. A folha de squad só abre pela linha de cima, e o foco volta a ela: nome com lápis e "+ Squad" são o mesmo botão, que só muda de texto ao salvar.

O champion não está nesta carta: fica em Power ups, logo abaixo do hero. A skill entra porque a tag corta nomes longos.

### Champion em Power ups

- **De onde vem:** uma carta por frente aberta em que a pessoa é champion (`champions`, que a página já recebe). Ninguém cadastra, edita nem remove por aqui. Frente encerrada ou champion trocado: a carta some.
- **Ordem:** champion primeiro, da frente mais antiga para a mais nova; depois os power ups, como hoje. "+ Power up" continua no fim.
- **Desenho:** a carta de power up de hoje, com três trocas: quadrado em `--deck-brain` com a coroa, rótulo e barra em `--deck-brain`, e uma seta no lugar do x, na mesma coluna. No hover e no foco, borda e brilho do quadrado em `--deck-brain`, não em menta.
- **Textos:** rótulo "CHAMPION · PAGAMENTOS", nome da frente inteiro, barra e "60%".
- **Toque:** a carta inteira é o link para `/p/[projectId]/squads/[squadId]/frentes`. Nome acessível: "Champion da frente Checkout em um passo, squad Pagamentos, 60%. Abrir a frente".
- **Quem não pode abrir:** a pessoa que é champion de uma frente de um squad em que não está vê a mesma carta sem link, sem seta, sem hover e sem foco. Nome acessível: "Champion da frente Checkout em um passo, squad Pagamentos, 60%". A página decide no servidor e passa `canOpen` por frente; as permissões e o champion não mudam.
- **Espaço vazio:** a conta passa a somar frentes e power ups. Com soma ímpar, um espaço tracejado; com zero, "Nenhum power up ainda", como hoje.
- **No celular, até 620 px:** uma coluna, com cartas e "+ Power up" na largura toda, e sem o espaço tracejado, que só serve para completar a segunda coluna. Hoje a carta para em 294 px, e o nome da frente quebra mais cedo do que precisa.
- **Ajuda da seção:** "Ações para acelerar o desenvolvimento: mentorias, cursos, projetos paralelos e as frentes em que a pessoa é champion. Cursos aqui também entram no Brain gym, com o mesmo progresso."
- **Quem vê:** a própria pessoa e o manager veem a mesma carta. Ela não entra no `useDeckEntry` nem na contagem de power ups da carta do ano.

### Folha da data

`BottomSheet` com `width={560}`, `sub={null}`, etiqueta "PESSOA · EMPRESA" e título "Data de entrada de Marina Duarte". Dentro, uma carta `.coops-wz-card` em `--deck-agente`, com raio `--r-26` e espaço interno `--sp-28`:

- **Título:** "Quando Marina entrou na empresa?"
- **Ajuda:** "O perfil mostra o tempo de empresa a partir deste dia."
- **Calendário:** `DateCalendar` com `max={todayIso()}`. Abre no mês da data salva ou no atual.
- **Embaixo do calendário:** com um dia escolhido, "1 ano e 5 meses de empresa". Salvar sem escolher: "Escolha o dia para salvar.", por `Err`.
- **Botões, fora da carta:** "Tirar data" (`ghost`) à esquerda, só se há data salva; "Salvar" (`primary`) à direita. Ocupados, "Tirando…" e "Salvando…", com os dois desabilitados.
- **Erro da API**, entre a carta e os botões, em `--deck-jornada` e `role="alert"`: a mensagem do servidor; sem ela, "Não deu para salvar. Tente de novo."; sem rede, "Sem conexão. Tente de novo.". A folha fica aberta, com o dia escolhido.
- **Deu certo:** a folha fecha, tag e carta mudam, e um `role="status"` diz "Data de entrada salva." ou "Data de entrada tirada.".

"Tirar data" não pede confirmação: a data volta pelo mesmo caminho.

### Nomes acessíveis

- **Papel:** "Product Designer, Pleno. Ver detalhes"; "Product Designer, falta o nível. Ver detalhes"; "Product Designer, sem nível. Ver detalhes"; "Product Designer. Ver detalhes".
- **Conversa:** "Conversa há 12 dias. Ver detalhes"; "Sem conversa ainda. Ver detalhes"; "Meu ano. Ver detalhes".
- **Skill:** lida como texto, "Skill principal: Pesquisa com usuários".
- **Linha de cima:** "Squad Pagamentos. Mudar de squad"; "Squads Pagamentos e Cadastro. Mudar de squad"; "+ Squad. Colocar em um squad".
- **Carta:** "Mudar a data de entrada na empresa"; "Informar a data de entrada na empresa"; "Mudar nível e posição".

### Barra ao rolar

Linha 1, "SQUAD PAGAMENTOS"; sem squad, a linha some. Linha 2, o nome. Linha 3, "Product Designer · Pleno"; sem nível, só o cargo. Cada uma corta com reticências. Duas pílulas lisas em `.hp-info.mb-hide`, que somem até 860 px: estrela e "Pesquisa com usuários", em `--deck-skills`, e "1 ano de empresa". Sem lápis, coroa, "MEU PERFIL" nem nome do projeto. O botão e o momento em que ela aparece não mudam.

### Movimento

O de hoje: `FocusCard` sai da tag e volta a ela, `BottomSheet` sobe, o círculo do dia se desenha. O hero não ganha animação. Com `prefers-reduced-motion`, tudo aparece direto.
