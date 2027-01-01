# Acertos em perfil e registros

Status: pronto para merge
Pedido em: 01/01/2027 (fila de atividades) · Branch: claude/project-thread-z11c7i · PR: https://github.com/gabrielpms/coops-dp/pull/196

## Pedido

"Acertos em perfil e registros", de `docs/ATIVIDADES.md`, achados na revisão de gestão de pessoas de 26/12/2026. Os três foram conferidos no código da `main` (f481649) em 01/01/2027 e continuam lá.

## Problema e objetivo

A plataforma promete o que não faz, ou fala da pessoa de um jeito errado:

1. **"Sugerir conteúdo".** No perfil de outra pessoa com o Brain gym vazio, a carta mostra ao manager esse botão. Ele abre o Brain gym dela, onde o manager só lê: não há o que fazer. Pelo PRD (seção 7), só a própria pessoa edita o Brain gym, e a API recusa o manager. Causa: `components/ds/EmptyDeckCard.tsx` veio do protótipo Coops16, sem essa regra.
2. **"Quem pode editar".** Todo registro aberto, menos entrega, mostra "Quem pode editar: Só o manager" ou "Manager e você". Nenhum registro pode ser editado. O que existe é arquivar (o manager ou quem registrou, conforme a API) e comentar. Causa: `eventos/EventosClient.tsx` seguiu o protótipo Coops12.
3. **"Decks da João".** O título supõe o feminino para todo nome. A plataforma não pergunta o gênero. Causa: texto fixo em `ProfileClient.tsx`; o rótulo de acessibilidade da mesma seção já usa "Decks de".

- **Necessidade:** confiar que um botão leva a uma ação e que o texto diz a verdade.
- **Como saber que deu certo:** nenhuma dessas telas oferece ação que a pessoa não consegue fazer. A plataforma não mede isso.

## O que entra

- Os três acertos, como a seção "Design" definir.

## O que fica de fora

- O manager sugerir conteúdo no Brain gym de outra pessoa e a edição de registros: são regras novas do produto, decisão do Gabriel.
- API e banco: não mudam.

## Critérios de aceite

1. Dado um manager no perfil de outra pessoa com o Brain gym vazio, então a carta não mostra "Sugerir conteúdo" nem outro botão que leve a uma tela sem ação para ele.
2. No próprio perfil, IC e manager com o Brain gym vazio continuam com "+ Primeiro estudo", que abre o próprio Brain gym, onde dá para adicionar.
3. As cartas vazias de Registros, Skills e Jornada não mudam.
4. Em qualquer tipo de registro aberto, para manager e IC, "Quem pode editar" não aparece. O que ficar no lugar, se ficar algo, diz só o que a API permite àquela pessoa.
5. Quem registrou continua à vista uma vez em cada registro (no feedback que a própria pessoa registrou, na linha do autor), e arquivar, desarquivar e comentar funcionam como antes. Registro sem autor não deixa uma linha ou um espaço vazio.
6. No perfil de outra pessoa, o título é "Decks de {primeiro nome}", qualquer que seja o nome; no próprio, "Meus decks".
7. Em 1280 px e 390 px, nada é cortado nem cria rolagem lateral, também com primeiro nome longo no título dos decks, e o que for tocável tem ao menos 44 px.

## Design

Só texto e condição: nenhum componente, token, rota ou permissão nova.

### 1. Carta vazia do Brain gym vista pelo manager (`components/ds/EmptyDeckCard.tsx`)

Carta **sem botão** quando `kind="gym"` e `asManager`:

| | Manager em outra pessoa | No próprio perfil (não muda) |
|---|---|---|
| Título | Nada em estudo | Nada em estudo |
| Texto | O que a pessoa estudar aparece aqui, com o progresso. Curso criado como power up também entra. | Livros, vídeos, artigos e cursos, com o progresso de cada um. |
| Botão | nenhum | + Primeiro estudo |

- No lugar do botão não entra nada: nem link, nem botão desabilitado, nem espaço reservado. O `ButtonLink` não é renderizado (`cta` nulo). O `flex: 1` do ícone absorve a sobra, e o texto encosta na base, como nas pilhas de Saúde e Entregas. Altura, borda, ícone, título e respiro ficam como estão.
- A carta inteira não vira link e não recebe foco.
- `ProfileClient.tsx` não muda neste ponto: a carta já recebe `asManager`.
- `app/ds/DsPage.tsx`, "Estados vazios": manter a lista atual (o gym passa a aparecer sem botão) e acrescentar `<EmptyDeckCard kind="gym" asManager={false} … />`, para mostrar as duas versões. Descrição: "Contorno tracejado na cor do deck, com a primeira ação. Sem botão quando quem vê só lê."

**Por que não um botão de power up:** a ação existiria. O manager pode criar power up para a pessoa, e o do tipo Curso nasce junto no Brain gym. Mas "+ Power up" já está na seção logo acima, na mesma página, e abre escolhendo entre três tipos; com Mentoria ou Projeto paralelo, o Brain gym continuaria vazio. O texto indica o caminho sem repetir o botão.

### 2. Rodapé do registro aberto (`eventos/EventosClient.tsx`)

Tirar "Quem pode editar" e **não pôr nada no lugar**. O botão "Arquivar" ou "Desarquivar" já aparece só para quem a API deixa (`isManager || cur.mine`).

A linha fica só com "Registrado por {autor}", no estilo atual (rótulo a 68%, borda fina em cima), e aparece quando `cur.author && !cur.selfRecorded`:

| Caso | Em cima | Rodapé |
|---|---|---|
| Check-in, promoção, mérito, mudança de time | não muda | Registrado por Marina Gestora · manager |
| Feedback que o manager registrou | Autor do feedback | Registrado por Marina Gestora · manager |
| Feedback que a própria pessoa registrou | Autor do feedback · registrado por você (ou o nome) | sem a linha: já está dito em cima |
| Sem autor conhecido | não muda | sem a linha |
| Entrega | não muda | sem a linha, como hoje |

Sem a linha, o bloco inteiro sai, com borda e `paddingTop`. Comentários vem em seguida, com a borda que já tem. Com um item só, o `display: flex` e o `gap` da linha saem: em bloco simples, nome longo quebra dentro da carta.

### 3. Título dos decks (`ProfileClient.tsx`)

- `Decks de {primeiro nome}`; no próprio perfil, `Meus decks`.
- No `h2`, acrescentar `minWidth: 0`. O nome quebra em linhas, sem reticências. Sem o `minWidth`, um primeiro nome de 48 letras em 390 px cria rolagem lateral (medido: 569 px de largura); com ele, não.
- "Toque num deck…" e "Histórico de ciclos →" não mudam: em 390 px já descem para baixo do título.

## Decisões

- 01/01/2027 (PM): correção com causa conhecida, sem discovery nem protótipo HTML. O designer define a solução das três telas antes do desenvolvimento e revê o resultado, por regra do Gabriel.
- 01/01/2027 (PM, com o designer): a carta do Brain gym fica sem botão. Levar o manager ao "+ Power up" seria possível, mas ele já está na seção acima, e Mentoria ou Projeto paralelo não enchem o Brain gym.
- 01/01/2027 (PM): o nome do topo do perfil já é cortado quando uma só palavra não cabe na largura. É anterior e fica de fora.
- 01/01/2027 (designer): reviu as telas prontas em 1280 e 390 px e aprovou, sem ajustes.
- 01/01/2027 (PM): saiu o `lineHeight: 1.2` do título. Ele dava ao título uma altura quebrada, e o botão da Jornada, alcançado pelo teclado em 390 px, parava 0,4 px além da borda da tela (achado pelo roteiro `jornada-vazia` no GitHub). A entrelinha de antes é quase igual (27 px em vez de 26,4) e não muda a quebra do nome.
