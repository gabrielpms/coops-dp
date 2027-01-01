# Pessoa ligada a posição e nível

Status: design
Pedido em: 01/01/2027 (fila de atividades, antecipada pelo Gabriel) · Branch: claude/project-thread-maywov · PR:

## Pedido

"Pessoa ligada a posição e nível", de `docs/ATIVIDADES.md`: "Cada pessoa ganha uma posição e um nível, e o perfil mostra o que falta para o próximo. O IC e o manager veem a mesma coisa." Em 01/01/2027, o Gabriel pediu para antecipar as atividades previstas para durante o beta.

## Problema e objetivo

O manager já cadastra posições, níveis e o que cada nível entrega, mas esse texto fica na Administração, onde o IC não entra. A causa é que nada liga a pessoa à escada: a conversa sobre crescer acontece sem uma referência comum.

- **Necessidade:** saber em que nível estou e o que se espera no próximo, com o mesmo texto que a minha liderança lê.
- **Objetivo:** o perfil mostra o nível atual e o próximo, para a pessoa e para os managers.
- **Como saber que deu certo:** quantas pessoas do projeto têm nível. Dá para contar no banco; nenhuma tela mostra isso hoje.
- **Estratégia:** mostrar o texto que o time escreveu, sem nota, porcentagem ou promessa de prazo. Se não ajudar, o problema está no texto dos níveis ou na conversa, não em uma conta nossa.
- **Troca entre produtos:** o próximo nível é insumo para o objetivo da Jornada e para o check-in.

## O que entra

1. No perfil de outra pessoa, o manager escolhe a posição e o nível em um deck curto (posição, nível, resumo). Também muda e tira.
2. O perfil ganha uma área com a posição, o nível atual com o que ele entrega, e o próximo com o que se espera. A pessoa e os managers leem o mesmo conteúdo; só o manager vê as ações.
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
2. A área mostra a posição, o nível atual com o que ele entrega e o próximo nível na ordem da escada, com o que se espera nele. O IC vê no próprio perfil o mesmo conteúdo, sem ações.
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

## Design

A definir pelo designer: onde a área entra no perfil (banner, seção própria ou carta), com os estados dos critérios 2 a 8 para manager e IC, o deck e as confirmações na Administração. Reaproveitar `components/ds/Card.tsx`, o ícone de insígnia de `components/ds/icons/AdminIcons.tsx`, `QuestionDeck`, `BottomSheet`, `wizard/parts` e o modelo de `components/team/PersonSquadDeck.tsx`. Cor: `var(--deck-agente)`, a mesma das posições na Administração.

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
