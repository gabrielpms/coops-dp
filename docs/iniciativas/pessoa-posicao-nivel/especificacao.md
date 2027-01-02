# Pessoa ligada a posição e nível

Status: pronto para o merge
Pedido em: 01/01/2027 (fila de atividades, antecipada pelo Gabriel) · Branch: claude/project-thread-maywov · PR: https://github.com/gabrielpms/coops-dp/pull/200

## Pedido

"Pessoa ligada a posição e nível", de `docs/ATIVIDADES.md`: "Cada pessoa ganha uma posição e um nível, e o perfil mostra o que falta para o próximo. O IC e o manager veem a mesma coisa." Em 01/01/2027, o Gabriel pediu para antecipar as atividades previstas para durante o beta.

Ajuste pedido pelo Gabriel em 01/01/2027, ao ver a área pronta: "Acho que a posição tem que ficar dentro do hero e o próximo nível mostra quando usuário clica na tag, mostrando nível atual e o que falta pro próximo. Tem mais alguma informação relevante que poderia estar aqui?"

Resposta do Gabriel em 01/01/2027 à proposta da tag que abria uma carta dentro do banner: "Nada deve abrir em drop down informações adicionais ou detalhadas devem abrir como demais informações na plataforma. Esse comportamento deve estar no design system tb". A regra no design system é de outra iniciativa; aqui fica o ajuste da posição e do nível.

Em 02/01/2027, a forma do hero mudou: papel e nível ficam em uma tag só, e a carta ganhou squad, empresa e skill. Vale o desenho de [hero-no-celular](../hero-no-celular/especificacao.md); aqui continuam valendo as regras, o conteúdo sobre níveis, o deck e a Administração.

## Problema e objetivo

O manager já cadastra posições, níveis e o que cada nível entrega, mas esse texto fica na Administração, onde o IC não entra. A causa é que nada liga a pessoa à escada: a conversa sobre crescer acontece sem uma referência comum.

- **Necessidade:** saber em que nível estou e o que se espera no próximo, com o mesmo texto que a minha liderança lê.
- **Objetivo:** o perfil mostra o nível atual e o próximo, para a pessoa e para os managers.
- **Como saber que deu certo:** quantas pessoas do projeto têm nível. Dá para contar no banco; nenhuma tela mostra isso hoje.
- **Estratégia:** mostrar o texto que o time escreveu, sem nota, porcentagem ou promessa de prazo. Se não ajudar, o problema está no texto dos níveis ou na conversa, não em uma conta nossa.
- **Troca entre produtos:** o próximo nível é insumo para o objetivo da Jornada e para o check-in.

## O que entra

1. No perfil de outra pessoa, o manager escolhe a posição e o nível em um deck curto (posição, nível, resumo). Também muda e tira.
2. O banner do perfil ganha uma tag com o nível, ao lado do cargo. Tocar nela abre uma carta em foco (`FocusCard`), como o detalhe no resto da plataforma, com o nível atual, o que ele entrega e o que falta para o próximo. Ali também ficam as responsabilidades da posição e um link para os objetivos na Jornada. A pessoa e os managers leem o mesmo conteúdo; só o manager vê as ações. Não há mais área abaixo do banner.
3. A pessoa recebe uma Novidade quando a posição ou o nível muda. A carta não diz qual é o nível, porque pode ser uma promoção, que é conversa para ter ao vivo.
4. Na Administração, remover uma posição ou um nível com pessoas avisa quantas ficam sem ele. Voltam os textos que dizem que a pessoa vê o próprio nível e o próximo, tirados em 26/12 porque ainda não era verdade.
5. "Baixar meus dados" inclui posição e nível. A exclusão de conta que guarda registros limpa os dois.

## O que fica de fora

- O nível nas cartas de Time, squads ou qualquer lugar visto por outros ICs: senioridade é assunto da pessoa e da liderança.
- Mudar o cargo (`title`) junto: ele é texto livre e continua como está.
- Ligar ao registro de Promoção, guardar o histórico de níveis e criar um objetivo da Jornada a partir do próximo nível. São os próximos passos.
- Definir posição no cadastro da pessoa ou para várias de uma vez.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| A pessoa lê o próximo nível como promessa de promoção | Managers evitam preencher, ou surgem dúvidas no check-in | Ajustar o texto: o perfil diz o que se espera, não quando acontece |
| Os níveis estão sem descrição e a área fica vazia | Muitos perfis com "Sem descrição ainda" | Levar o manager do perfil ao cadastro da posição |
| A pessoa descobre uma mudança de nível sem conversa | Novidade aberta antes do check-in | O resumo do deck diz ao manager que a pessoa será avisada |

Abre depois: a promoção que atualiza o nível, o objetivo criado a partir do próximo nível e o nível na linha do tempo da pessoa.

## Critérios de aceite

1. Dado um manager no perfil de outra pessoa sem posição, em um projeto com posições, quando ele escolhe posição e nível e salva, então o perfil mostra os dois sem recarregar, e continuam lá depois de recarregar.
2. A tag no banner mostra o nível ao lado do cargo. Tocar nela (ou usar o teclado) abre uma carta em foco, sem empurrar nem mudar o perfil atrás, com a posição, o nível atual com o que ele entrega e o que falta para o próximo na ordem da escada, os dois sem outro toque. O IC vê no próprio perfil o mesmo conteúdo, sem ações. Nada no banner abre para baixo.
3. No nível mais alto, a área diz isso e não mostra um próximo. Em posição de um nível só, também.
4. Nível atual ou próximo sem descrição aparece com "Sem descrição ainda."; o manager tem um caminho para a Administração do projeto.
5. O manager muda o nível e tira a posição; ao abrir o deck, a escolha atual já está marcada. Trocar de posição no deck desmarca o nível, e não dá para seguir sem escolher um.
6. Projeto sem nenhuma posição: o manager vê, no perfil de outra pessoa, o caminho para criar a primeira; o IC não vê a área.
7. IC sem posição, em projeto com posições: vê que a liderança ainda não definiu. Manager no próprio perfil sem posição: não vê a área. Ninguém define a própria posição, na tela (sem ação) nem na API (403).
8. Remover o nível em que alguém está deixa a pessoa só com a posição: o perfil diz que falta escolher o nível. Remover a posição deixa a pessoa sem as duas. As duas remoções pedem confirmação com o número de pessoas ligadas; sem ninguém ligado, tudo segue como hoje.
9. Renomear, reordenar ou descrever níveis reflete no perfil sem mexer no vínculo.
10. A pessoa com conta recebe uma Novidade quando alguém define ou muda o nível dela, sem o nome da posição nem do nível, e ela leva ao perfil. Salvar o mesmo nível ou tirar a posição não avisa.
11. Permissões na API: sem sessão, 401; IC, 403; manager de fora do projeto, 404; nível de outro projeto, 400; pessoa de outro projeto ou removida, 404. Nenhuma tela ou resposta mostra a outro IC a posição ou o nível de alguém.
12. "Baixar meus dados" traz posição e nível. Na exclusão com registros guardados, os dois ficam vazios.
13. 1280 e 390 px sem rolagem lateral nem corte, com nome de posição (80), nível (40) e textos (2000) no limite. Alvos com ao menos 44 px, textos com ao menos 11 px, teclado, foco visível e movimento reduzido.
14. O resto do perfil, a Administração e os decks vizinhos não mudam.
15. O detalhe mostra as responsabilidades da posição e um link com a quantidade de objetivos da pessoa no ciclo atual, que leva à Jornada. Sem responsabilidades ou sem objetivos, não sobra espaço vazio nem rótulo solto. Fechar (botão, Esc, fora) devolve o foco à tag.

Nos critérios 2 a 8, "área" passa a ser a tag e o detalhe que ela abre.

## Design

A tag do nível fica ao lado do cargo e abre uma carta em foco, a mesma de Skills, Entregas, Jornada e Brain gym. Protótipo: [prototipo.html](prototipo.html). A barra no topo dele troca quem vê e o estado, e não faz parte da plataforma. As alternativas anteriores estão em [opcoes.html](opcoes.html).

### Decisões

- **Tag na linha do cargo.** O cargo já diz "Product Designer"; a tag só acrescenta o nível. 34 px à vista e 44 de toque, com `::after`.
- **Cheia e com a seta de ampliar (`DetailMark`): abre carta. Tracejada e sem seta: ação direta. Só texto: não há o que tocar.** Borda e sombra são as da etiqueta da conversa (`.yt`). O protótipo ainda mostra a seta para o lado.
- **Escada em miniatura na tag**, de 2 a 6 níveis: um traço por nível, cheio até o atual. Fora disso, só o nome.
- **O que falta vem primeiro**, na única área clara da carta. O nível atual já está no título, e o que ele entrega vem logo abaixo. Com um texto de 2000 caracteres no próximo nível, o que falta continua no topo.
- **Nada abre dentro da carta.** Os textos aparecem inteiros, sem "Ver tudo", e a carta rola. O título e o pé ficam fixos.
- **Os outros níveis ficam no fim, já abertos**, nas mesmas linhas do detalhe de Skills. Sem abas: trocar de nível na carta esconderia o atual e o próximo.

### A carta, de cima para baixo

1. Rótulo "PERFIL › POSIÇÃO E NÍVEL", título "Pleno", apoio "Product Designer · nível 2 de 3", e `FocusClose`. É aqui que aparece a posição diferente do cargo.
2. Área clara: "PRÓXIMO NÍVEL", "O que falta para Sênior" e o texto do próximo.
3. "NÍVEL ATUAL", "O que Pleno entrega" e o texto.
4. "RESPONSABILIDADES, EM TODOS OS NÍVEIS" e o texto da posição.
5. "OUTROS NÍVEIS" ("OUTRO NÍVEL" com um só): número na escada, nome e texto.
6. Pé (`coops-fx-foot`): "3 objetivos na Jornada →" ("1 objetivo"), "Mudar" só para o manager em outro perfil, e "Só Marina e os managers do projeto veem" ou "Só você e os managers do projeto veem".

### Componentes

| Uso | Componente |
|---|---|
| Carta | `FocusCard` e `FocusClose` (`components/ds/FocusCard.tsx`), largura padrão de 560 px, `bg="var(--deck-agente)"`, `ariaLabel="Posição e nível de Marina Duarte"`. Conteúdo em `coops-fx-body` |
| Tag e conteúdo da carta | Novos, em `components/person/PositionTag.tsx` (sugestão). A tag vai em `.h06`, no `ProfileClient.tsx` |
| Ações | `Button` `outline` `md` para "Mudar", `dark` `md` para "Escolher nível"; `CoopsLink` para os links |
| Deck de mudar | `PersonPositionDeck.tsx`, sem mudança |

**Do que já foi construído**
- **Fica:** `PersonPositionDeck.tsx`, a Administração, a Novidade e, em `PositionArea.tsx`, o estado (`shown`, `saved`, `said`, `returnFocus`).
- **Sai:** a seção entre o banner e "Power ups"; `LevelCard`, `Empty` e o cabeçalho com ícone; as classes `pos-*` dessa seção; e a regra de `.ds-long` em carta `data-pending` de `styles/card.css`, que fica sem uso.
- **CSS novo:** o bloco `pn-*` marcado "NOVO" no protótipo, para `styles/profile.css`. Nenhum token novo.

### Estados

`Marina` é o primeiro nome da pessoa. "Pessoa" inclui o manager no próprio perfil.

| Situação | Na linha do cargo | Na carta |
|---|---|---|
| Completa | Tag "Pleno" | Como acima |
| Nível mais alto | Tag "Sênior" | Sem "PRÓXIMO NÍVEL". A área clara fica com o nível atual e termina em "É o nível mais alto desta posição." |
| Posição de um nível | Tag sem a escada | Igual, com "É o único nível desta posição."; sem "· nível 1 de 1" e sem outros níveis |
| Nível sem texto | Igual | "Sem descrição ainda." Se falta o texto do próximo ou do atual, o manager vê "Descrever na Administração →" uma vez, no primeiro dos dois que estiver vazio. Leva a `/admin/[projectId]?aba=posicoes` |
| Sem responsabilidades, sem outros níveis ou sem objetivos | Igual | A parte some com o rótulo |
| Falta o nível | Tag "Falta o nível", sem a escada | Título "Falta o nível", apoio com a posição. Manager: "O nível anterior saiu desta posição", "Escolha outro para mostrar o que falta para o próximo." e "Escolher nível" no lugar de "Mudar". Pessoa: "Seu nível ainda não foi escolhido", "A liderança do projeto define. Enquanto isso, veja o que cada nível entrega." Depois, as responsabilidades e "NÍVEIS DA POSIÇÃO", com todos |
| Sem posição, manager em outro perfil | "+ Definir posição", tracejada | Não há: abre o deck direto |
| Sem posição, IC | "A liderança ainda não definiu o seu nível.", só texto, abaixo do cargo | Não há |
| Projeto sem posições, manager em outro perfil | "+ Criar a primeira posição", tracejada, leva a `/admin/[projectId]?aba=posicoes` | Não há |
| Projeto sem posições, IC · manager no próprio perfil sem posição | Nada | Não há |
| 12 níveis | Tag sem a escada | Sem mudança: o próximo e o atual continuam no topo |

**Cargo**
- Cargo que termina com o nome do nível atual perde esse final: "Product Designer Pleno" vira "Product Designer" + "Pleno". Só na tela; o dado não muda.
- Sem cargo, o nome da posição entra no lugar de "Sem cargo ainda".
- Cargo que é só o nome do nível também mostra a posição.
- Nome longo: a tag desce para a linha de baixo e cresce em altura, sem cortar o texto.

### Deck

Rótulo "PESSOA · POSIÇÃO", título "Posição e nível de Marina Duarte". Sem rascunho, como o de squad.

| Carta | Textos |
|---|---|
| 1, posição | "Qual é a posição de Marina?" · "A atividade no projeto. O nível vem na próxima carta." · as posições e, só quando já há uma definida, "Sem posição" · erro "Escolha a posição para seguir." |
| 2, nível | "Em que nível Marina está?" · "Product Designer, do primeiro nível para o mais alto." · "1. Júnior", "2. Pleno"… · o texto do nível marcado, em "O QUE ESTE NÍVEL ENTREGA" · erro "Escolha o nível para seguir." |
| Resumo | "Confere?" · um dos apoios abaixo · PESSOA, POSIÇÃO e NÍVEL ("Sem posição" e "Sem nível" ao tirar) · botão "Salvar" ou "Tirar posição", "Salvando…" |

Apoio do resumo:
- nível novo: "Marina recebe uma novidade que não diz qual é o nível. Vale conversar antes de salvar.";
- pessoa sem conta: "Marina ainda não tem conta e não recebe aviso. Vê a posição e o nível ao entrar.";
- mesmo nível: "Marina já está neste nível. Salvar não envia aviso.";
- sem posição: "Marina fica sem posição e sem nível. Não enviamos aviso."

Falhas: o texto do servidor ou, sem ele, "Não deu para salvar. Tente de novo."; sem rede, "Sem conexão. Tente de novo."

### Administração

Textos tirados em 26/12 que voltam:

| Onde | Texto |
|---|---|
| Banner, em `AdminProjectClient.tsx` (`banner.pos.desc`; `AdminBanner.tsx` não tem texto próprio) | "As posições do time, os níveis de cada uma e o que cada nível entrega. As pessoas veem o seu nível e o próximo." |
| Resumo do `PositionDeck.tsx`, com tudo descrito | "As pessoas veem a descrição do seu nível e do próximo." no lugar de "Todos os níveis estão descritos." Sem o final antigo, "para saber o que falta para crescer", que soa como promessa |
| Carta do nível sem texto | Não volta: fica "Sem descrição ainda." O antigo "O time vê só o nome do nível" continua falso, porque o time não vê |

Confirmações, com `window.confirm`, como no resto da plataforma:

| Quando | Texto |
|---|---|
| Remover posição, ninguém ligado | O de hoje |
| Remover posição, com pessoas | "Remover a posição "X"? 3 pessoas ficam sem posição e sem nível. Os níveis e as descrições da posição também saem." · no singular, "1 pessoa fica" |
| Salvar sem um nível que tem pessoas | "Salvar sem o nível "Pleno"? 2 pessoas ficam só com a posição, até um manager escolher outro nível." |
| Salvar sem vários níveis | "Salvar sem os níveis "Pleno" e "Sênior"? 5 pessoas ficam só com a posição, até um manager escolher outro nível." Soma as pessoas; cita só níveis com alguém |

A do nível aparece em "Salvar posição", e não no × da escada: só ali a remoção acontece. Tirar e recolocar o mesmo nome não pergunta, porque o servidor mantém o vínculo. Cancelar volta ao resumo sem perder nada.

### O que a imagem não mostra

- **Onde a carta é montada.** No `body`, com `createPortal`: dentro de `.h06`, herdaria o texto centralizado e as animações do banner. `origin` é o retângulo da tag.
- **Fechar.** Pelo botão, por Esc ou tocando fora. O foco volta à tag, como o `FocusCard` já faz.
- **"Mudar" e "Escolher nível".** A carta fecha e o deck entra no lugar dela, como "Editar entrega". Uma janela por vez, para o Esc fechar só uma. Cancelar leva o foco à tag, sem reabrir a carta. Salvar atualiza a tag e leva o foco a ela; depois de tirar a posição, a "+ Definir posição". O `role="status"` continua com "Posição e nível salvos." ou "Posição tirada."
- **Leitor de tela.** A tag é um botão com `aria-haspopup="dialog"` e nome "Nível: Pleno. Posição: Product Designer. Ver detalhes". Sem nível, "Falta o nível. Posição: Product Designer. Ver detalhes". Os outros níveis são uma lista; o número da escada é lido junto do nome.
- **Quebras de linha** dos textos são mantidas (`white-space: pre-line`).
- **Linha de pills.** Ganha `align-items: center`.
- **`prefers-reduced-motion`.** Sem entrada nem saída da carta e sem movimento na tag.

## Contrato

Banco (só acrescenta; repetir em `prisma/schema.sql`), em `Person`:

- `positionId String?` → `JobPosition` (`onDelete: SetNull`) e `levelId String?` → `JobLevel` (`onDelete: SetNull`), com índice em cada um.
- Regra: quando há nível, a posição é a dele. Só posição, sem nível, existe apenas depois de o nível ser removido.

Rota `PUT /api/projects/[id]/people/[personId]/position`, corpo `{ levelId: string | null }`, resposta `{ ok: true }`:

- O servidor acha a posição pelo nível. `null` limpa os dois.
- Só manager do projeto (`requireManagerOfProject`). 400 "Esse nível não existe mais. Recarregue a página e tente de novo." (também se ele for removido no mesmo instante), 403 "Outro manager define a sua posição e o seu nível." quando a pessoa é quem está logado, 404 "Pessoa não encontrada neste projeto.".
- Avisa com `notifyPosition`, tipo `POSICAO`, `groupKey` `posicao:<personId>`, sem `title`, só quando o nível muda para outro. Título: "{quem} atualizou a sua posição e o seu nível"; detalhe: "Abra o seu perfil para ver."; destino: o perfil.

`lib/positions.ts` (sem banco):

- `type PersonPosition = { id: string; name: string; responsibilities: string; level: PositionLevelView | null; next: PositionLevelView | null; levels: PositionLevelView[]; step: number; total: number }`. `levels` são todos os da posição, na ordem da escada, sem `people`: a pessoa pode ler a escada inteira da própria posição. `step` começa em 1 e é 0 sem nível; sem nível, `next` é null. No nível mais alto, `next` é null e `step === total`.
- `personPosition(position: PositionView | null, levelId: string | null): PersonPosition | null`, pura e testada.
- `PositionView` ganha `people?: number`, e `PositionLevelView`, `people?: number`: pessoas ativas ligadas, só na Administração.

`lib/positionData.ts` (com banco), para as páginas no servidor:

- `loadPositions(projectId): Promise<PositionView[]>`, posições por criação e níveis em ordem, com `people`. A página da Administração passa a usá-la.
- `loadPersonPosition(personId): Promise<PersonPosition | null>`.
- `loadPositionOptions(projectId): Promise<PositionView[]>`: as mesmas posições, sem contar pessoas. É a que o perfil usa, para o deck do manager.

Dados pessoais: `lib/privacy/export.ts` ganha `posicao` e `nivel` em cada carta (e o rótulo no HTML); `lib/privacy/erase.ts` limpa os dois nas cartas guardadas.

## Decisões

- 01/01/2027 (PM): sem discovery. O design de 09/12/2026 (`../posicoes-e-niveis/design.md`, regras 8 e 9) já previa o vínculo e o que o perfil mostra. Protótipo sim, porque a área no perfil é nova.
- 01/01/2027 (PM): posição e nível seguem a regra das notas de skill: a pessoa e todos os managers do projeto veem, e nenhum outro IC.
- 01/01/2027 (PM): ninguém define o próprio nível, nem o manager.
- 01/01/2027 (PM): a Novidade não diz o nível, como já acontece com Promoção e Mérito.
- 01/01/2027 (PM): `docs/ATIVIDADES.md` não muda neste PR; a fila é atualizada à parte, porque há sete atividades em paralelo.
- 01/01/2027 (PM, sobre o protótipo): aceitas a área entre o banner e os Power ups, o `?aba=posicoes` na Administração e a informação de conta no deck. As responsabilidades da posição ficam fora da área; é um próximo passo.
- 01/01/2027 (designer e QA): telas prontas revistas sem ajustes, e os 14 critérios aprovados na primeira rodada ([qa.md](qa.md)). O rótulo de 10 px do resumo do deck fica para "Toque e leitura no celular".
- 01/01/2027 (Gabriel): a posição fica dentro do banner, em uma tag, e o nível atual e o próximo abrem ao tocar nela. Substitui a área entre o banner e os Power ups, que não entra no ar.
- 01/01/2027 (PM, sobre o que mais mostrar): entram as responsabilidades da posição, que o IC hoje não lê em lugar nenhum, e os objetivos do ciclo na Jornada, que a pessoa e os managers já veem. As skills com nota mais baixa ficam de fora: nenhum nível diz que skill ou nota ele pede, então a lista pareceria um requisito que não existe. "Desde quando está no nível" não existe nos dados, e a data do registro enganaria quem já estava no nível antes: só entra com a data informada pelo manager, se o Gabriel quiser.
- 01/01/2027 (Gabriel): nada abre em drop down; informação adicional ou detalhada abre como no resto da plataforma. A carta dentro do banner sai, e a tag abre uma carta em foco. Ele não comentou o lugar da tag nem as informações a mais, que seguem como na proposta.
- 01/01/2027 (PM): a pessoa passa a ler todos os níveis da própria posição, como dito ao Gabriel na proposta.
- 01/01/2027 (designer e QA): telas prontas aprovadas sem ajuste obrigatório, e os 15 critérios aprovados na rodada 2. A etiqueta da conversa (PR 208) foi conferida junto com a tag de nível, em 1280 e 390 px.
- 01/01/2027 (design system): quem abre carta em foco leva a seta de ampliar no fim, e a tag do nível segue o desenho da etiqueta da conversa. A seta para o lado fica para "vai para outra tela".
