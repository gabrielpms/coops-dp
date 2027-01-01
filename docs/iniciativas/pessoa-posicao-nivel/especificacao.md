# Pessoa ligada a posição e nível

Status: design
Pedido em: 01/01/2027 (fila de atividades, antecipada pelo Gabriel) · Branch: claude/project-thread-maywov · PR: https://github.com/gabrielpms/coops-dp/pull/200

## Pedido

"Pessoa ligada a posição e nível", de `docs/ATIVIDADES.md`: "Cada pessoa ganha uma posição e um nível, e o perfil mostra o que falta para o próximo. O IC e o manager veem a mesma coisa." Em 01/01/2027, o Gabriel pediu para antecipar as atividades previstas para durante o beta.

Ajuste pedido pelo Gabriel em 01/01/2027, ao ver a área pronta: "Acho que a posição tem que ficar dentro do hero e o próximo nível mostra quando usuário clica na tag, mostrando nível atual e o que falta pro próximo. Tem mais alguma informação relevante que poderia estar aqui?"

## Problema e objetivo

O manager já cadastra posições, níveis e o que cada nível entrega, mas esse texto fica na Administração, onde o IC não entra. A causa é que nada liga a pessoa à escada: a conversa sobre crescer acontece sem uma referência comum.

- **Necessidade:** saber em que nível estou e o que se espera no próximo, com o mesmo texto que a minha liderança lê.
- **Objetivo:** o perfil mostra o nível atual e o próximo, para a pessoa e para os managers.
- **Como saber que deu certo:** quantas pessoas do projeto têm nível. Dá para contar no banco; nenhuma tela mostra isso hoje.
- **Estratégia:** mostrar o texto que o time escreveu, sem nota, porcentagem ou promessa de prazo. Se não ajudar, o problema está no texto dos níveis ou na conversa, não em uma conta nossa.
- **Troca entre produtos:** o próximo nível é insumo para o objetivo da Jornada e para o check-in.

## O que entra

1. No perfil de outra pessoa, o manager escolhe a posição e o nível em um deck curto (posição, nível, resumo). Também muda e tira.
2. O banner do perfil ganha uma tag com a posição e o nível. Tocar nela abre o nível atual, com o que ele entrega, e o que falta para o próximo. Ali também ficam as responsabilidades da posição e os objetivos do ciclo na Jornada. A pessoa e os managers leem o mesmo conteúdo; só o manager vê as ações. Não há mais área abaixo do banner.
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
2. A tag no banner mostra a posição e o nível. Tocar nela (ou usar o teclado) abre o detalhe, com a posição, o nível atual com o que ele entrega e o próximo nível na ordem da escada, com o que se espera nele. O IC vê no próprio perfil o mesmo conteúdo, sem ações.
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
15. O detalhe mostra as responsabilidades da posição e os objetivos da pessoa no ciclo atual, com o progresso e o caminho para a Jornada. Sem responsabilidades ou sem objetivos, não sobra espaço vazio nem rótulo solto. Fechar (botão, Esc, fora) devolve o foco à tag.

Nos critérios 2 a 8, "área" passa a ser a tag e o detalhe que ela abre.

## Design

Protótipo: [prototipo.html](prototipo.html). A barra no topo troca quem vê e o estado, e simula falha ao salvar e pessoa sem conta; ela não faz parte da plataforma. Banner, Power ups e decks estão resumidos ali, só como contexto: no app, não mudam.

### Decisões

- **Onde entra.** Seção própria entre o banner e "Power ups". Continua a identidade da pessoa (nome, cargo, posição, nível) e não mexe no banner nem na grade de decks. É um componente independente: a linha do tempo pode entrar antes ou depois, sem dividir layout.
- **O que se lê.** Nome da posição como título da seção e duas cartas: o nível atual, cheia, e o próximo, tracejada (`data-pending`, o desenho do que ainda não é do deck). Lado a lado no desktop e empilhadas até 620 px.
- **Altura.** Cada texto fecha em 4 linhas, com "Ver tudo" só quando não cabe. Com os textos sugeridos, a área tem cerca de 220 px em 1280 e 440 px em 390. Com nomes e textos no limite, 310 px e 695 px, em vez de crescer com os 2000 caracteres.
- **Sem promessa.** "O que se espera", nunca "o que falta". Sem porcentagem, barra ou prazo.
- **Quem vê.** Uma linha com cadeado, como na Saúde.
- **Responsabilidades da posição** (`responsibilities`) não aparecem na área: o critério 2 pede só os níveis.

### Componentes

| Uso | Componente |
|---|---|
| Cartas dos níveis | `components/ds/Card.tsx`: `Card` `as="article"` `size="free"` com `className` próprio (sem `coops-card`, que inclina e sugere clique), `CardKicker`, `CardTitle` |
| Textos | `components/ds/LongText.tsx`, `lines={4}`, `about` com o nome do nível |
| Ícone | `IconRank` de `components/ds/icons/AdminIcons.tsx`, sobre quadro de 44 px em `var(--deck-agente)`; some até 620 px. Serve também à Novidade `POSICAO` |
| Ações | `Button`/`ButtonLink`: "Mudar" `ghost` `compact`; "Definir posição", "Escolher nível" e "Criar posição" `accent` `sm` com `color="var(--deck-agente)"` |
| Deck | `BottomSheet`, `QuestionDeck`, `Title`, `Help`, `Err`, `SummaryRow`, como em `components/team/PersonSquadDeck.tsx` |
| Escolhas do deck | `components/ds/RadioPills.tsx`, que já tem 44 px, ✓ e setas. Não usar `chipStyle` (38 px) |

**Novos**, em `components/person/`: `PositionArea.tsx` (a seção e os estados) e `PersonPositionDeck.tsx` (o deck). O CSS a levar está marcado como "NOVO" no protótipo: as classes `pos-*` em `styles/profile.css`, e a regra que deixa o "Ver tudo" legível em carta `data-pending`, em `styles/card.css`.

**Ajustes no que existe:**
- `SummaryRow` tem o rótulo em 10 px. Não muda aqui: a atividade "Toque e leitura no celular", em paralelo, ajusta os textos pequenos em toda a plataforma.
- A Administração do projeto abre sempre em "Liderança". Passa a aceitar `?aba=posicoes` para abrir em "Posições e níveis"; sem o parâmetro, nada muda.
- O perfil passa ao deck se a pessoa tem conta (`person.userId`), para o resumo dizer a verdade sobre o aviso.

### Estados da área

`Marina` é o primeiro nome da pessoa.

| Situação | Manager, no perfil de outra pessoa | A própria pessoa |
|---|---|---|
| Completa | "POSIÇÃO" · nome · "Mudar" · "NÍVEL ATUAL · 2 DE 3" · "PRÓXIMO NÍVEL · O QUE SE ESPERA" · "Só Marina e os managers do projeto veem" | Igual, sem "Mudar" · "Só você e os managers do projeto veem" |
| Nível mais alto | Só a carta atual, com "É o nível mais alto desta posição." | Igual |
| Posição de um nível | Só a carta atual, com "É o único nível desta posição." | Igual |
| Nível sem texto | "Sem descrição ainda." na carta e, uma vez só no pé, "Descrever na Administração →" | "Sem descrição ainda." |
| Falta o nível | "Falta escolher o nível" · "O nível anterior saiu desta posição." · "Escolher nível", no lugar de "Mudar" | "Falta escolher o nível" · "A liderança do projeto ainda não escolheu o seu nível." |
| Sem posição | "Posição e nível" · "Marina ainda não tem posição neste projeto." · "Definir posição" | "Posição e nível" · "A liderança do projeto ainda não definiu a sua posição e o seu nível." |
| Projeto sem posições | "Este projeto ainda não tem posições. Crie a primeira para definir a de Marina." · "Criar posição" | A área não aparece |

O manager no próprio perfil vê o mesmo que a própria pessoa, sem ações; sem posição, a área não aparece.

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

- **Abrir.** "Mudar" e "Definir posição" abrem na carta 1, e "Escolher nível", na 2, com a posição já marcada. Trocar de posição desmarca o nível, mesmo ao voltar para a original.
- **"Sem posição".** "Próxima" pula a carta 2, e "Voltar" retorna à 1. O marcador da carta 2 segue o mesmo desvio.
- **Depois de salvar.** A sheet fecha, as cartas entram com `coopsRise` (460 ms, a segunda 80 ms depois), e um `role="status"` diz "Posição e nível salvos." ou "Posição tirada." O foco vai para o botão que ficou na área ("Mudar" ou "Definir posição"), porque quem abriu pode ter sumido: usar `returnFocus`.
- **Um texto aberto.** As cartas passam a alinhar pelo topo, para a vizinha não esticar.
- **Leitor de tela.** Seção "Posição e nível"; posição em `h2` e níveis em `h3`. "Mudar" se anuncia "Mudar posição e nível".
- **`prefers-reduced-motion`.** Sem entrada, sem sheet deslizando e sem o gesto da insígnia.

## Contrato

Banco (só acrescenta; repetir em `prisma/schema.sql`), em `Person`:

- `positionId String?` → `JobPosition` (`onDelete: SetNull`) e `levelId String?` → `JobLevel` (`onDelete: SetNull`), com índice em cada um.
- Regra: quando há nível, a posição é a dele. Só posição, sem nível, existe apenas depois de o nível ser removido.

Rota `PUT /api/projects/[id]/people/[personId]/position`, corpo `{ levelId: string | null }`, resposta `{ ok: true }`:

- O servidor acha a posição pelo nível. `null` limpa os dois.
- Só manager do projeto (`requireManagerOfProject`). 400 "Esse nível não existe mais. Recarregue a página e tente de novo." (também se ele for removido no mesmo instante), 403 "Outro manager define a sua posição e o seu nível." quando a pessoa é quem está logado, 404 "Pessoa não encontrada neste projeto.".
- Avisa com `notifyPosition`, tipo `POSICAO`, `groupKey` `posicao:<personId>`, sem `title`, só quando o nível muda para outro. Título: "{quem} atualizou a sua posição e o seu nível"; detalhe: "Abra o seu perfil para ver."; destino: o perfil.

`lib/positions.ts` (sem banco):

- `type PersonPosition = { id: string; name: string; responsibilities: string; level: PositionLevelView | null; next: PositionLevelView | null; step: number; total: number }`. `step` começa em 1 e é 0 sem nível; sem nível, `next` é null. No nível mais alto, `next` é null e `step === total`.
- `personPosition(position: PositionView | null, levelId: string | null): PersonPosition | null`, pura e testada.
- `PositionView` ganha `people?: number`, e `PositionLevelView`, `people?: number`: pessoas ativas ligadas, só na Administração.

`lib/positionData.ts` (com banco), para as páginas no servidor:

- `loadPositions(projectId): Promise<PositionView[]>`, posições por criação e níveis em ordem, com `people`. A página da Administração passa a usá-la.
- `loadPersonPosition(personId): Promise<PersonPosition | null>`.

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
