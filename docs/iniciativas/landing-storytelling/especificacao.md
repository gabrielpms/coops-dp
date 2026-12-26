# Storytelling da landing page

Status: pronto para merge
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
| **Ecossistema** | Quem precisa enxergar o produto inteiro | Design aprovado no canvas "Forja" (telas 22, 22b e 22c): aba do projeto onde se cadastram produtos, cada um com momento e até oito decks. Em implementação, fora da `main` | O Gabriel decidiu mostrar como disponível. Descrever só o que o design aprovado traz |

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
4. **Acompanhamento** (novo, pedido do Gabriel depois do protótipo). "O que mudou desde a última conversa?" Apoio: "A Coops acompanha a pessoa entre uma conversa e outra: como ela está, o que estuda, o que faz para evoluir e cada conquista." A interação é percorrer o ano do Davi: a pessoa arrasta uma linha do tempo e as cartas entram conforme os meses passam, até a promoção, que é comemorada. Quatro recursos sempre visíveis, com o nome da plataforma e o que significam:
   - **Saúde:** "Como a pessoa está no trabalho, a cada ciclo."
   - **Power ups:** "Mentoria, curso ou projeto paralelo para ela evoluir."
   - **Brain gym:** "Os livros, cursos e podcasts que ela estuda, e quanto já avançou."
   - **Promoções:** "Cada passo na carreira, com a história de como chegou lá."
5. **Iniciativas.** "O que falta saber antes de desenhar?" A pessoa responde a uma pergunta do agente e a resposta vira carta junto do pedido. Fala com quem faz design: "Um pedido chega em uma frase. A Coops pergunta o que falta e reúne respostas, referências e telas. Quem faz design chega ao desenho sabendo o que resolver." Nota menor: a análise do material com o Claude conectado.
6. **Ecossistema.** "Para onde esse produto está indo?" Sem selo. "O Ecossistema reúne cada produto num lugar só: a visão, os desafios, as apostas, os indicadores e o que o time já aprendeu. Quem chega entende sem precisar perguntar." Segue o design aprovado (canvas "Forja", telas 22, 22b e 22c): um produto com momento (Descoberta, Construção, Crescimento ou Maturidade) e até oito decks: Visão do produto, Desafios do momento, Apostas, Key features, Dimensões estratégicas, Indicadores, Experimentos e Insights. A pessoa abre um deck e lê a carta em foco. Etiqueta "Exemplo".
7. **Convite.** "Quer experimentar a Coops?" Três botões ("Gerencio um time", "Faço mentoria", "Faço design") abrem a wish list com o papel marcado. A wish list ganha o papel de mentoria. "Your design companion" vira assinatura no rodapé.

A mesma história liga os blocos: o problema do bloco 5 ("Pessoas desistem no envio do documento") é um dos desafios do produto no bloco 6, e a decisão do bloco 2 ("Pedir a foto do documento no final") é uma das apostas. É só a narrativa: a página não diz que a plataforma liga iniciativa e produto sozinha, porque o design aprovado não prevê isso.

## Critérios de aceite

1. Dado um visitante novo, quando a página abre em 1280 e em 390 px, então título, apoio e "Quero entrar na lista" aparecem sem rolar e dizem o que é e para quem.
2. Os sete blocos aparecem na ordem do roteiro, em português, e nenhum termo próprio (carta, deck, iniciativa, ecossistema) aparece no texto corrido antes de ser explicado. O menu é exceção.
3. Cada bloco tem uma interação própria, que funciona com mouse, toque e teclado, com foco visível e alvo de 44 px ou mais.
4. O texto essencial de cada bloco se entende sem interagir.
5. No bloco Pessoas, trocar entre time e mentoria muda o texto e as cartas, e o estado escolhido é anunciado a leitores de tela.
6. No convite, cada botão abre a wish list com o papel certo já marcado, inclusive mentoria.
7. Em 390 px não há rolagem horizontal, texto cortado nem elemento cobrindo texto ou botão.
8. Com `prefers-reduced-motion`, nada se move e todo conteúdo continua acessível.
9. Não há número de resultado da Coops, depoimento, cliente nem preço.
10. No bloco de acompanhamento, saúde, power ups, brain gym e promoções aparecem com nome e explicação sem interagir, e a linha do tempo funciona arrastando, tocando nos meses e com as setas do teclado. Com o mouse em cima da área ela anda sozinha, para quando o mouse sai, e quem arrasta, toca num mês ou usa o teclado assume o controle até o mouse sair e voltar. Com movimento reduzido, é só manual.
11. A inscrição na wish list continua funcionando como hoje (salvar, reabrir, editar).

## Antes de ir ao ar

- **IC conduzir iniciativas.** O Gabriel decidiu liberar em 26/12. Está em outra iniciativa (`iniciativas-para-ics`, PR 152), que também deixa o IC conectar o próprio Claude. O bloco 5 já fala assim, então a landing só entra depois dela.
- **Ecossistema.** Está sendo implementado em outra iniciativa e ainda não está na `main`. A página só deve ser publicada quando ele estiver no ar, já que aparece como disponível.


## Contrato

Sem mudança no banco nem rota nova. `WISH_ROLES` (`lib/validation.ts`) ganha `'Mentor(a)'`; os valores atuais não mudam, porque há inscrições salvas com eles. `POST` e edição da wish list seguem iguais. Cada botão do convite abre a ficha com o papel certo marcado; o botão geral abre sem papel marcado e o envio pede a escolha.

## O que fica de fora

- Mudar a identidade visual: cores, cartas, avatares e o estilo de uma interação por bloco são o que o Gabriel gosta.
- Construir o Ecossistema ou um modo de mentoria.
- Mudar a permissão do IC em iniciativas: é outra iniciativa, se o Gabriel quiser.
- Preços, depoimentos, logos de clientes e números de resultado: não existem.
- O resto do formulário da wish list, fora o papel de mentoria.

## Design

Protótipo: [prototipo.html](prototipo.html). Abre direto no navegador, com os sete blocos funcionando. Em textos, medidas e movimento, ele é a referência.

**Reaproveitar**

- Avatares: `components/avatar/Avatar.tsx`. São cinco pessoas fictícias: Lia, Davi e Theo fazem design, Nina gerencia, Bia faz mentoria. Elas se repetem entre os blocos, sem coroa.
- Cartas, linhas tracejadas, mesa escura, estrela do agente e ícones: `components/landing/Landing.tsx` e `data.ts`.
- Acompanhamento: cores e nomes de `SaudeClient.tsx`, `PowerUpDeck.tsx`, `BrainGymClient.tsx` e `EventosClient.tsx`. Festa de `CelebrationStage.tsx` e garrafa de `EventTypeIcon.tsx`. O `#E8C46A` da promoção não tem token: proposta `--deck-promocao`.
- Wish list: `WishlistSheet.tsx`, com o papel novo "Mentor(a)" em `WISH_ROLES` e em `ROLE_OPTIONS`. A ficha do protótipo é só ilustrativa: o formulário real continua inteiro.

**Componentes novos**

- **Pista:** ícone de toque e uma frase curta, sempre com a mesma cara. Ensina que dá para mexer. Serve a estados vazios e ao primeiro acesso.
- **Seletor de dois usos** (bloco 3): dois `input radio` com a cara de pill. Setas e leitor de tela funcionam sem código extra.
- **Linha do tempo** (bloco 4): `input type=range` nativo, com pegador que mostra o mês e um ponto na cor do deck onde há registro. Pode servir ao histórico no perfil da pessoa.
- **Papel que vira** (bloco 2): só da landing.
- **Pilha que abre** (bloco 6): oito decks e uma carta em foco. Nomes, cores, ícones e campos vêm do design aprovado do Ecossistema (telas 22, 22b e 22c). Quando ele entrar no código, a landing deve usar os mesmos ícones e a mesma lista de decks. As cores são tokens que já existem, e as cartas de trás são a mesma cor misturada com `--ink-900`.

**Comportamento que a imagem não mostra**

1. *Abertura:* mouse por cima, toque, Enter ou setas escolhem a pessoa. Nina já vem escolhida, então os registros aparecem sem interagir. No celular, só a pessoa escolhida mostra cartas.
2. *A dor:* com os três papéis virados, as cartas se juntam em um deck. O primeiro papel faz um aceno, uma vez, quando o bloco entra na tela.
3. *Pessoas:* as cartas de um uso se recolhem atrás do Davi e as do outro saem.
4. *Acompanhamento:* começa em julho, com três cartas. Arrastar e setas passam mês a mês, de março a dezembro. Com o mouse em cima, avança um mês a cada 1,2 s a partir de onde está, espera 3,6 s na promoção e recomeça em março. No toque não há mouse, então é manual. Tocar leva ao mês. No celular só cinco meses têm nome, e o toque vai para o mais próximo deles, para o alvo ter 44 px. Em outubro a carta de saúde troca a nota e mostra "Em março: 2" e "+2". Em dezembro, confete, pulo do Davi e garrafa tocam uma vez. O leitor de tela ouve o mês e o que há de novo.
5. *Iniciativas:* são duas perguntas, uma por vez. A resposta voa até a vaga tracejada e, no fim, a estrela junta as respostas em uma frase. A frase é fixa por resposta, sem IA.
6. *Ecossistema:* começa com Desafios do momento aberto. Clique ou toque em um deck: a pilha sai do lugar, cresce até o foco e as cartas de trás se abrem. Na mesa fica a vaga tracejada, com o nome. Mouse por cima só levanta a pilha. É um conjunto de abas (`tablist`): esquerda e direita passam de deck em deck, cima e baixo trocam de linha, Home e End vão às pontas. A área da carta tem sempre a altura da maior, para a página não pular. No computador são dois decks por linha, em cartas largas como as do canvas (cerca de 270 px), ao lado da carta aberta. No celular também são dois por linha, com o nome dentro da carta, e a carta aberta logo depois: tudo cabe em 844 px. O produto, os números e as cartas são exemplo, com a etiqueta "Exemplo".
7. *Convite:* a wish list abre com o papel marcado. Ao fechar, o foco volta ao botão.

- **Celular (até 820 px):** ficam visíveis a marca, "Quero entrar na lista" e o botão de menu, que guarda os outros quatro itens.
- **`prefers-reduced-motion`:** a troca é direta, sem animação.
- **Datas do bloco 4:** o livro entra em junho, e não em agosto, para estar em 6 de 10 capítulos em julho, mês da apresentação no bloco 3.
- **Frase acrescentada:** "Cada projeto desses é uma iniciativa." (do discovery) entrou no bloco 5 para o termo ser explicado.

## Decisões

- 26/12: o discovery vem antes da especificação completa, porque a história e os recursos em destaque estão em aberto (PM).
- 26/12: Ecossistema aparece como já disponível, sem selo (Gabriel).
- 26/12: seguir o caminho C, porque põe a dor antes do recurso e funciona para quem só passa os olhos. É só texto e ordem, fácil de trocar (PM).
- 26/12: título da abertura diferente do proposto no discovery. "Na mesma mesa" traz a metáfora da marca numa expressão que qualquer pessoa entende, e "tudo o que o time sabe" cobre os três pilares (PM).
- 26/12: o botão geral "Quero entrar na lista" abre o formulário sem papel marcado, e o formulário usa as mesmas palavras do convite ("Gerencio um time", "Faço mentoria", "Faço design"). Entra no desenvolvimento, junto com as opções próprias de quem mentora (PM, sugestão do designer).
- 26/12: protótipo conferido pelo PM em 1280 e 390 px. O desenvolvimento espera o Gabriel aprovar a história, porque texto e ordem são a escolha dele (PM).
- 26/12: o Gabriel gostou da história e pediu de volta os diferenciais de acompanhamento: saúde, promoções, brain gym e power ups. Entram num bloco próprio, depois de Pessoas (Gabriel).
- 26/12: a linha do tempo mostra os quatro recursos como uma história só, em vez de uma lista de funções. Ela não afirma que a Coops causou a promoção (PM).
- 26/12: o bloco do Ecossistema deixou de ser um mapa de ligações. O design aprovado foi encontrado e mostra produtos com decks de cartas; a página segue esse design, sem esperar o Gabriel explicar de novo (PM).
- 26/12: mentoria aparece como uso do pilar Pessoas, sem prometer formação de pares nem agenda, que não existem (PM).
- 26/12: a linha do tempo anda sozinha com o mouse em cima e continua podendo ser arrastada (Gabriel).
- 26/12: as cartas dos decks do Ecossistema ficaram largas, porque estavam estreitas demais (Gabriel).
- 26/12: protótipo aprovado, desenvolvimento liberado (Gabriel).
- 26/12: quem já está na lista e clica em outro papel no convite continua vendo a inscrição que fez, e muda o papel em editar. É o comportamento de hoje (PM).
- 26/12: o bloco 5 diz que cada pessoa do time pode conectar o próprio Claude, e não só quem lidera. A página não diz se o IC conduz todas as iniciativas ou só as dele. O Gabriel decidiu depois que ele conduz todas as do projeto; o texto não precisou mudar (PM).
