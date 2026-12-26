# Storytelling da landing page

Status: discovery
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
| **Ecossistema** | Quem precisa enxergar o produto inteiro | Nada no código, em nenhuma branch. Só o deck de visão do Gabriel (produto "Jungle"): mapear produtos, jornadas e estratégia num lugar só, ligado às iniciativas | Sai com selo "Em breve", até o Gabriel dizer outra coisa |

Necessidade comum já escrita no parecer do deck de visão (16/12/2026): times de design e produto decidem de forma reativa porque as informações sobre pessoas, jornadas, produtos e iniciativas estão espalhadas. É hipótese, sem pesquisa com usuários.

## O que o discovery precisa responder

1. Qual é a história: em que ordem contar dor, promessa, três pilares e convite, para quem nunca ouviu falar da Coops?
2. Qual frase abre a página?
3. Quais recursos de cada pilar entram e quais ficam de fora?
4. Como falar com gestor, mentor e IC sem virar três páginas?
5. Que interação cada bloco usa para demonstrar o recurso, inclusive no toque?
6. Quando apresentar a metáfora de deck e carta?

## O que fica de fora

- Mudar a identidade visual: cores, cartas, avatares e o estilo de uma interação por bloco são o que o Gabriel gosta.
- Construir o Ecossistema ou um modo de mentoria.
- Preços, depoimentos, logos de clientes e números de resultado: não existem.
- O formulário da wish list, salvo ajuste apontado pelo discovery.

## Decisões

- 26/12: o discovery vem antes da especificação completa, porque a história e os recursos em destaque estão em aberto (PM).
- 26/12: Ecossistema com selo "Em breve", como padrão enquanto o Gabriel não responde (PM).
