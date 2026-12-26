# Storytelling da landing page

Status: design
Pedido em: 26/12/2026 · Branch: claude/project-thread-hme266

## Pedido

"Boa eu quero que a gente faça um trabalho para estruturar a landing page da plataforma, entendendo quais recursos vamos destacar, entendendo que temos a parte de gestão de pessoas que pode ser usada para mentoria ou para gerenciar time, a parte de iniciativas que tem como foco ICs e também um mapeamento de produto na parte de ecossistema que ajuda a centralizar as informações. Eu gosto muito de como pensamos o visual da home, com interações diferentes a cada bloco que ajudam a ilustrar os recursos da plataforma, mas eu acho que o storytelling ainda não tá bom. Precisa ser algo mais atrativo para um público que não conhece a plataforma."

## Problema e objetivo

Quem chega à landing sem conhecer a Coops (quem lidera ou mentora designers, e quem faz design) encontra o vocabulário de dentro da plataforma antes do problema que ela resolve. O objetivo é que essa pessoa entenda em poucos segundos o que é a Coops, se reconheça em uma dor, veja como cada recurso responde a ela e entre na wish list.

O que se vê na página atual (`components/landing/Landing.tsx`, leitura do PM):

- O título é "Your design companion.", em inglês, e não diz o que é nem para quem.
- Nenhum bloco fala da vida da pessoa antes da Coops. A página abre direto na solução.
- "Deck", "carta", "mesa", "brain gym", "power up", "champion", "momento" e "Soft prepare" aparecem sem explicação.
- A mesma ideia (time e iniciativas) é contada três vezes: hero, "em cima da mesa" e os dois cartões do fim. Os cartões do fim estão em inglês.
- A ordem salta de time para IC, agente e volta para manager. Mentoria só aparece como etiqueta. Ecossistema não aparece.
- As interações são por hover. No celular, quem não tem mouse perde o que elas contam. Também não há resposta a `prefers-reduced-motion` nos estilos inline.

## Os três pilares, e o que é verdade hoje

A landing só promete o que existe, ou diz que está por vir.

| Pilar | Para quem | O que existe na plataforma | Cuidado |
|---|---|---|---|
| **Pessoas** | Quem gerencia um time e quem mentora | Perfil com decks de registros (check-in, feedback, promoção), skills com autoavaliação, brain gym (estudos), jornada (objetivos do ciclo), saúde, entregas e power ups; squads com desafios, frentes e indicadores | Mentoria é um uso possível dos mesmos decks. Não há um modo "mentor", e o projeto pede nome de empresa. "Mentoria" existe como tipo de power up |
| **Iniciativas** | IC, quem faz design | Descrever a demanda, tirar dúvidas com o agente, mesa com cartas de contexto, momento da iniciativa (5) e deck de ferramentas; análise de telas e materiais pelo Claude da própria pessoa | Não prometer que o agente decide ou entrega sozinho, nem citar números de resultado |
| **Ecossistema** | Quem precisa enxergar o produto inteiro | Nada no código, em nenhuma branch. Só o deck de visão do Gabriel (produto "Jungle"): mapear produtos, jornadas e estratégia num lugar só, ligado às iniciativas | O Gabriel decidiu mostrar como disponível. Descrever só o que ele disse: um mapa do produto que centraliza as informações |

Necessidade comum já escrita no parecer do deck de visão (16/12/2026): times de design e produto decidem de forma reativa porque as informações sobre pessoas, jornadas, produtos e iniciativas estão espalhadas. É hipótese, sem pesquisa com usuários.

## O que o discovery precisava responder

Respondido em [discovery.md](discovery.md). As perguntas eram:

1. Qual é a história: em que ordem contar dor, promessa, três pilares e convite, para quem nunca ouviu falar da Coops?
2. Qual frase abre a página?
3. Quais recursos de cada pilar entram e quais ficam de fora?
4. Como falar com gestor, mentor e IC sem virar três páginas?
5. Que interação cada bloco usa para demonstrar o recurso, inclusive no toque?
6. Quando apresentar a metáfora de deck e carta?

## O que entra

Caminho C do discovery, "quatro perguntas", com os ajustes abaixo. Onde este roteiro e o discovery divergem, vale este. O que o discovery detalha (interação, componentes a aproveitar) continua valendo.

Menu: Pessoas · Iniciativas · Ecossistema · Entrar · **Quero entrar na lista**.

1. **Abertura.** Título: "Tudo o que seu time de design sabe, na mesma mesa." Apoio: "A Coops junta as conversas, os objetivos e o contexto de cada projeto. Para quem gerencia, mentora ou faz design. Estamos abrindo aos poucos." Botões "Quero entrar na lista" e "Ver como funciona". Interação: escolher uma pessoa e ver os registros dela.
2. **A dor.** "Onde foi parar aquela conversa?" A pessoa vira os papéis soltos (mensagem, planilha, caderno) e eles viram cartas. Aqui, e só aqui, "carta" e "deck" são apresentados.
3. **Pessoas.** "Como essa pessoa está crescendo?" Um seletor alterna "Gerencio um time" e "Faço mentoria": a pessoa fica, as cartas em destaque mudam.
4. **Iniciativas.** "O que falta saber antes de desenhar?" A pessoa responde a uma pergunta do agente e a resposta vira carta junto do pedido. Fala com quem faz design: "Um pedido chega em uma frase. A Coops pergunta o que falta e reúne respostas, referências e telas. Quem faz design chega ao desenho sabendo o que resolver." Nota menor: a análise do material com o Claude conectado.
5. **Ecossistema.** "Onde isso entra no produto?" Sem selo. "O Ecossistema é o mapa do seu produto: jornadas, estratégia e iniciativas num lugar só, para ninguém precisar perguntar onde está." A pessoa toca num ponto e o caminho acende, chegando à iniciativa do bloco 4.
6. **Convite.** "Quer experimentar a Coops?" Três botões ("Gerencio um time", "Faço mentoria", "Faço design") abrem a wish list com o papel marcado. A wish list ganha o papel de mentoria. "Your design companion" vira assinatura no rodapé.

A mesma história liga os blocos: a iniciativa do bloco 4 ("Pessoas desistem no envio do documento") reaparece no mapa do bloco 5.

## Critérios de aceite

1. Dado um visitante novo, quando a página abre em 1280 e em 390 px, então título, apoio e "Quero entrar na lista" aparecem sem rolar e dizem o que é e para quem.
2. Os seis blocos aparecem na ordem do roteiro, em português, e nenhum termo próprio (carta, deck, iniciativa, ecossistema) aparece no texto corrido antes de ser explicado. O menu é exceção.
3. Cada bloco tem uma interação própria, que funciona com mouse, toque e teclado, com foco visível e alvo de 44 px ou mais.
4. O texto essencial de cada bloco se entende sem interagir.
5. No bloco Pessoas, trocar entre time e mentoria muda o texto e as cartas, e o estado escolhido é anunciado a leitores de tela.
6. No convite, cada botão abre a wish list com o papel certo já marcado, inclusive mentoria.
7. Em 390 px não há rolagem horizontal, texto cortado nem elemento cobrindo texto ou botão.
8. Com `prefers-reduced-motion`, nada se move e todo conteúdo continua acessível.
9. Não há número de resultado, depoimento, cliente nem preço.
10. A inscrição na wish list continua funcionando como hoje (salvar, reabrir, editar).

## Antes de ir ao ar

- **IC conduzir iniciativas.** O bloco 4 fala com quem faz design, como no pedido e no PRD (seção 7), mas hoje o código só deixa o manager criar e conduzir (`lib/initiatives.ts`, linha 13). Ou a permissão muda antes, ou o texto volta a "Quem lidera conduz, e o time acompanha."
- **Ecossistema.** Não está no repositório. A página só deve ser publicada quando ele estiver no ar, já que aparece como disponível.

- **Formato do Ecossistema.** O mapa do protótipo (estratégia, jornadas e iniciativas ligadas) é ilustração do designer. O Gabriel precisa confirmar que o recurso real funciona assim.

## O que fica de fora

- Mudar a identidade visual: cores, cartas, avatares e o estilo de uma interação por bloco são o que o Gabriel gosta.
- Construir o Ecossistema ou um modo de mentoria.
- Mudar a permissão do IC em iniciativas: é outra iniciativa, se o Gabriel quiser.
- Preços, depoimentos, logos de clientes e números de resultado: não existem.
- O resto do formulário da wish list, fora o papel de mentoria.

## Design

Protótipo: [prototipo.html](prototipo.html). Abre direto no navegador, com os seis blocos funcionando. Em textos, medidas e movimento, ele é a referência.

**Reaproveitar**

- Avatares: `components/avatar/Avatar.tsx`. São cinco pessoas fictícias: Lia, Davi e Theo fazem design, Nina gerencia, Bia faz mentoria. Elas se repetem entre os blocos, sem coroa.
- Cartas, linhas tracejadas, mesa escura, estrela do agente e ícones: `components/landing/Landing.tsx` e `data.ts`.
- Wish list: `WishlistSheet.tsx`, com o papel novo "Mentor(a)" em `WISH_ROLES` e em `ROLE_OPTIONS`. A ficha do protótipo é só ilustrativa: o formulário real continua inteiro.

**Componentes novos**

- **Pista:** ícone de toque e uma frase curta, sempre com a mesma cara. Ensina que dá para mexer. Serve a estados vazios e ao primeiro acesso.
- **Seletor de dois usos** (bloco 3): dois `input radio` com a cara de pill. Setas e leitor de tela funcionam sem código extra.
- **Papel que vira** (bloco 2) e **mapa** (bloco 5): só da landing. O mapa é ilustração, não o desenho do Ecossistema.

**Comportamento que a imagem não mostra**

1. *Abertura:* mouse por cima, toque, Enter ou setas escolhem a pessoa. Nina já vem escolhida, então os registros aparecem sem interagir. No celular, só a pessoa escolhida mostra cartas.
2. *A dor:* com os três papéis virados, as cartas se juntam em um deck. O primeiro papel faz um aceno, uma vez, quando o bloco entra na tela.
3. *Pessoas:* as cartas de um uso se recolhem atrás do Davi e as do outro saem.
4. *Iniciativas:* são duas perguntas, uma por vez. A resposta voa até a vaga tracejada e, no fim, a estrela junta as respostas em uma frase. A frase é fixa por resposta, sem IA.
5. *Ecossistema:* mouse por cima acende o caminho, e clique ou toque fixa. A estrela marca a iniciativa do bloco 4. No celular o mapa fica vertical, com três iniciativas em vez de cinco.
6. *Convite:* a wish list abre com o papel marcado. Ao fechar, o foco volta ao botão.

- **Celular (até 820 px):** ficam visíveis a marca, "Quero entrar na lista" e o botão de menu, que guarda os outros quatro itens.
- **`prefers-reduced-motion`:** a troca é direta, sem animação.
- **Frase acrescentada:** "Cada projeto desses é uma iniciativa." (do discovery) entrou no bloco 4 para o termo ser explicado antes do mapa.

## Decisões

- 26/12: o discovery vem antes da especificação completa, porque a história e os recursos em destaque estão em aberto (PM).
- 26/12: Ecossistema aparece como já disponível, sem selo (Gabriel).
- 26/12: seguir o caminho C, porque põe a dor antes do recurso e funciona para quem só passa os olhos. É só texto e ordem, fácil de trocar (PM).
- 26/12: título da abertura diferente do proposto no discovery. "Na mesma mesa" traz a metáfora da marca numa expressão que qualquer pessoa entende, e "tudo o que o time sabe" cobre os três pilares (PM).
- 26/12: o botão geral "Quero entrar na lista" abre o formulário sem papel marcado, e o formulário usa as mesmas palavras do convite ("Gerencio um time", "Faço mentoria", "Faço design"). Entra no desenvolvimento, junto com as opções próprias de quem mentora (PM, sugestão do designer).
- 26/12: protótipo conferido pelo PM em 1280 e 390 px. O desenvolvimento espera o Gabriel aprovar a história, porque texto e ordem são a escolha dele (PM).
- 26/12: mentoria aparece como uso do pilar Pessoas, sem prometer formação de pares nem agenda, que não existem (PM).
