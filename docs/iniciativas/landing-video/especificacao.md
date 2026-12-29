# Chamada para o vídeo na landing

Status: desenvolvimento
Pedido em: 26/12/2026
Pull request:

## Pedido

"ficou otimo, precisamos pensar onde fazer a chamada para o video na landing page" (Gabriel, sobre o vídeo demo de gestão de pessoas, 1min34, sem narração).

## Problema

Quem chega à página entende a promessa, mas não vê o produto de verdade. O vídeo mostra as telas reais. Ele precisa de um lugar que não volte a poluir a página, que acabou de ser refinada.

## O que pesa na escolha

- Os primeiros 18 segundos do vídeo repetem a hero e o bloco "Onde foi parar aquela conversa?". Uma chamada logo depois desse bloco soaria repetida.
- O vídeo mostra só a gestão de pessoas. A chamada não pode prometer a plataforma inteira.
- O vídeo já termina com o convite para a lista.

## Critérios de aceite

1. Uma chamada só na página, que diz o que a pessoa vai ver e quanto dura.
2. O vídeo só é baixado quando a pessoa pede. A página não fica mais lenta.
3. Toca na própria página, com pausar, avançar, som e tela cheia, e com fechar por botão, Esc ou toque fora. O foco volta ao lugar.
4. Ao terminar, oferece entrar na lista e ver de novo.
5. Funciona no celular, no teclado, com movimento reduzido e com conexão ruim, e tem descrição em texto do que aparece.
6. A chamada só vai ao ar depois da correção de sigilo da saúde, porque o vídeo mostra "Só Davi e você veem".

## Design

Protótipo: [prototipo/index.html](prototipo/index.html). O seletor tracejado, fixo embaixo, troca a opção (`#hero`, `#pessoas`, `#faixa`) e não faz parte da página. O vídeo não está no repositório: para tocar, o arquivo `demo.mp4` precisa estar ao lado do `index.html`. `?estado=carregando` e `?estado=falha` mostram esses estados.

### Onde fica a chamada

| Opção | O que muda | A favor | Contra |
|---|---|---|---|
| **Hero** (recomendada) | "Ver como funciona" vira "Ver um time na Coops · 1min34" (no celular, "Ver um time · 1min34") | Todo mundo vê, e nenhum elemento novo entra na página | O botão deixa de levar ao bloco 2; a hero fala de quatro assuntos e o vídeo mostra um |
| **Pessoas** | Uma linha depois do ano do Davi: recorte da tela, "Veja esse ano nas telas da Coops" e "Ver em 1min18" | O assunto é o mesmo, e as telas provam o que a pessoa acabou de ler | Só vê quem rola quatro blocos; soma um elemento a um bloco já cheio |
| **Faixa** | Bloco lilás entre as pessoas e as iniciativas, com um quadro grande: "Agora, nas telas da Coops." | É a que mais mostra o produto, até para quem não dá play | Alonga a página, pesa mais na gestão de pessoas e põe um terceiro lilás no meio, quando ele só abria e fechava |

**Recomendação: hero.** Quem não conhece a Coops termina de ler a promessa e quer saber como ela é na prática, e o segundo botão já responde a isso. O vídeo foi montado para essa pessoa: começa pelo problema, mostra as telas e termina no convite. Nos outros lugares, o começo precisa ser cortado. O texto diz "um time" para não prometer a plataforma inteira. Se depois houver dados de clique e poucos chegarem ao vídeo, a opção "pessoas" é a segunda melhor. Que mais gente clique na hero é hipótese, não fato medido.

A faixa ficou entre as pessoas e as iniciativas porque ali fecha o assunto do vídeo. Logo depois do bloco 2 repetiria a cena; antes do convite, viria depois de dois blocos sobre outros assuntos.

### Tocador

- **Início:** a hero toca desde o zero. Pessoas e faixa começam em 15,9 s, quando "Seu time inteiro, em cartas." termina de entrar, e a barra mostra "Ver do início". Por isso a duração delas é 1min18.
- **Controles próprios**, e não os do navegador, que mudam em cada aparelho e não permitem "Ver do início", a descrição em texto nem o convite no fim. Ficam embaixo da imagem, sem cobrir as telas; só na tela cheia ficam por cima e somem depois de 2,5 s.
- **Abrir:** a carta cresce a partir da chamada em 460 ms e já toca, com som. Se o navegador não deixar, fica pausado com o foco em "Tocar". Fechar faz o caminho de volta em 240 ms. Fecha por botão, Esc ou clique fora, e o foco volta à chamada. Com movimento reduzido, abre e fecha direto.
- **Rede:** o vídeo não tem endereço até o clique, então nada dele é pedido antes. Fechar interrompe o download. A capa (71 KB) só é pedida no clique, na hero, ou perto de aparecer, nas outras duas.
- **Carregando:** o aviso aparece depois de 0,4 s de espera. Sem avanço por 20 s, ou com erro: "O vídeo não carregou.", "Tentar de novo" (volta ao mesmo ponto) e "Ler em texto".
- **Fim:** repete o último quadro do vídeo com botões de verdade, "Quero entrar na lista" e "Ver de novo". Um clique no vídeo a partir de 1min28 já leva a essa tela, porque ali aparece um botão desenhado que não funciona.
- **Em texto:** descreve as 12 cenas. Cada uma é um botão que leva àquele momento.
- **Teclado:** Tab percorre tudo; espaço pausa; setas andam 5 s; Home e End vão às pontas.
- **Celular:** em pé, a barra de avanço ganha uma linha só dela, e o fim, a falha e o texto ficam mais altos que o vídeo. Deitado, o título sai e o fechar vai para o canto. No iPhone, a tela cheia é a do sistema.

### Componentes

- **Existentes:** botões, barra e `Topo` em `components/landing/`, a turma do convite (`Convite.tsx`), os avatares e a lista de espera (`WishlistSheet.tsx`), que passa a poder ser aberta pelo fim do vídeo. Os estilos estão em `styles/landing.css`.
- **Novo:** o tocador, um `<dialog>` que recebe vídeo, capa, ponto de início e cenas. Serve a outros vídeos da plataforma. Nenhum token novo.

### Antes de ir ao ar

- A trava do critério 6 vale também para a **capa**: ela traz "Só a pessoa e o manager veem" na carta de saúde. Aparece na faixa em telas largas e, nas três opções, enquanto o vídeo carrega.
- Testar em iPhone e Android de verdade: som, tela cheia e o início em 15,9 s só foram conferidos no Chromium.

## Decisões

- 27/12: a versão escura da landing entrou na `main` (PR 172). O tocador e a chamada nascem com as duas versões: tema em `<html data-tema>`, cores em `styles/landing.css`; superfície nova também em `styles/landing-filtro.css`, com texto escuro sobre cor acesa em elemento próprio; conferir com `e2e/landing-filtro.mjs`. Falta testar no Samsung se o filtro altera o vídeo e a capa.
- Para ir ao ar faltam: a escolha do lugar pelo Gabriel e a correção de sigilo da saúde na `main`.
- 27/12: o Gabriel escolheu "Em uma faixa própria". O recomendado era o botão da hero; vale a escolha dele.
