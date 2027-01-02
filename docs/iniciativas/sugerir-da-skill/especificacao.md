# Sugerir conteúdo a partir da skill

Status: aprovado pelo Gabriel em 02/01/2027
Pedido em: 01/01/2027 · Branch: claude/project-thread-pw4f2x · PR: https://github.com/gabrielpms/coops-dp/pull/213

## Pedido

"Sim" (Gabriel, 01/01/2027), à proposta: "Sugerir conteúdo direto da skill com nota baixa: o manager dá a nota e já indica o que estudar." É a sugestão 33 de `docs/SUGESTOES.md`.

## Problema e objetivo

O manager dá a nota em Skills e, para indicar o que estudar, precisa voltar ao perfil, abrir o Brain gym, sugerir e escolher a mesma skill em uma lista. No caminho a intenção se perde, e a nota baixa chega à pessoa sem um próximo passo.

- **Necessidade:** a pessoa saber por onde evoluir na skill em que está mais longe, e o manager ajudar no momento em que percebe isso.
- **Objetivo:** da própria skill, o manager indica um conteúdo que já nasce ligado a ela.
- **Como saber que deu certo:** parte das sugestões ligadas a uma skill com nota 1 ou 2 do manager. O banco guarda o que é preciso; nenhuma tela mostra.
- **Estratégia:** convidar, sem cobrar. A nota nunca espera a sugestão, e a sugestão continua sendo uma escolha da pessoa. Deixamos de recomendar conteúdos sozinhos.
- **Troca entre produtos:** Skills diz onde falta, e Brain gym recebe o que fazer.

## O que entra

1. Em Skills de outra pessoa, a ação de sugerir mora **só na skill aberta** (carta em foco), junto do nível que o manager marcou. Vale para qualquer nota; sem nota, vem depois dos níveis.
2. A carta da lista não ganha botão. Só quando há sugestão à espera, para o manager, traz a etiqueta discreta "1 SUGESTÃO".
3. O caminho é o que já existe: escolher o tipo e responder ao deck. A skill já vem definida e aparece no deck; não é perguntada de novo.
4. Depois de enviar, o manager continua em Skills, com a confirmação. A skill passa a mostrar que há sugestão à espera, para ninguém indicar a mesma coisa duas vezes.
5. Na skill aberta, aparecem as sugestões daquela skill que esperam resposta, com título e quem sugeriu. Vale para o manager e para a própria pessoa.
6. A régua do manager na carta escura (pessoa que ainda não se avaliou) passa a distinguir a nota marcada, que hoje quase não se vê.

## O que fica de fora

- Recomendação automática de conteúdo.
- Sugerir ao squad, ou de IC para IC.
- Convite a partir da autoavaliação: o gesto parte da nota do manager.
- Mostrar a resposta "Agora não" em Skills: continua só no Brain gym, para quem sugeriu.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| O manager dar a nota e não descobrir a ação | Poucas sugestões ligadas a skill | Rever o momento da nota (opção D de `opcoes-2.html`) |
| A pessoa receber várias sugestões de uma vez | Muitas à espera na mesma pessoa | A carta mostra o que já está à espera; as Novidades já se juntam em uma |

## Critérios de aceite

1. Manager, em Skills de outra pessoa: nenhuma carta da lista traz botão ou convite para sugerir, com nenhuma nota. Com sugestão à espera, traz a etiqueta com a contagem, que não é um botão.
2. Dar, trocar ou tirar uma nota não muda a altura nem o lugar das cartas. A etiqueta, ao entrar ou sair, também não, salvo com categoria e nome de skill longos ao mesmo tempo: aí a carta cresce até 8 px, em vez de sobrepor.
3. Na skill aberta, o manager sempre pode sugerir: junto do nível que ele marcou ou, sem nota dele, depois dos níveis.
4. Pela skill aberta: escolher o tipo, responder e enviar cria uma sugestão ligada àquela skill. O deck mostra a skill e não a pergunta.
5. Depois de enviar, ele continua em Skills, com a confirmação e o foco em um lugar útil. A skill mostra a sugestão à espera sem recarregar e também depois de recarregar. Com sugestão à espera, ainda dá para sugerir outra, pela skill aberta.
6. Para a pessoa, a sugestão chega como as outras: Novidade, tag "Sugestão" e a skill. "Pôr na fila" cria o conteúdo ligado à skill, e a contagem de estudos dela sobe.
7. Sugestão sem resposta nunca conta como estudo ligado. Aceita, recusada ou retirada deixa de aparecer como à espera.
8. Fechar e reabrir recupera o rascunho **daquela skill**. Ele não se mistura com o de outra skill, de outra pessoa, nem com o rascunho de sugestão do Brain gym. Enviar apaga só o rascunho enviado.
9. Título vazio, link inválido, falha do servidor, falta de conexão e clique duplo se comportam como no Brain gym.
10. IC não vê convite nem ação de sugerir, na própria página ou em outra. Manager não vê na própria página. Um IC que abre a página de outra pessoa não recebe nada das sugestões, nem nos dados da página.
11. Nada abre em dropdown nem empurra a página: a skill abre na carta em foco, e as perguntas, na folha de sempre.
12. Funciona em 1280 px e 390 px, sem rolagem lateral, com toque de 44 px e texto de 11 px no mínimo, por teclado, leitor de tela e `prefers-reduced-motion`.
13. "Baixar meus dados" e a exclusão de conta continuam alcançando o rascunho de sugestão.

## Design

Protótipo navegável: [prototipo.html](prototipo.html). A faixa clara no topo só troca a visão, o caso e as falhas.

**O que muda e onde**

| Onde | Decisão |
|---|---|
| Carta da lista, para o manager | Sem botão. Com sugestão à espera, a etiqueta tracejada "1 SUGESTÃO" abaixo da categoria. |
| Carta escura, régua do manager | Nota marcada: fundo e borda `--deck-skills`, número `--ink-900`. Vazia: como era. |
| Skill aberta, nível marcado pelo manager | A ação é uma linha dentro da caixa do nível, abaixo de um fio: livro do Brain gym, "Sugerir conteúdo" e seta. Vale de 1 a 5, também quando a nota é igual à da pessoa. |
| Skill aberta, sem nota do manager | Nenhum nível traz a ação. Ela é o `Button` depois dos níveis e, se houver, da lista. |
| Skill aberta, lista do que está à espera | Sempre logo depois dos níveis e antes de "Evidências no ciclo", com todos os títulos inteiros. Nada expande: a carta em foco rola. Sem sugestão, a lista não existe. |
| Folha do tipo e deck | Iguais aos do Brain gym, com a linha "Para a skill …". A pergunta 2 pede só o link, e o resumo mantém a linha SKILL. |
| A própria pessoa | A lista de cartas não muda. Na skill aberta, a lista do que está à espera e, abaixo, "Responder no Brain gym". Sem sugestão, nada novo. |

**Por que a lista não fica junto da ação:** quatro títulos longos entre o nível 2 e o 3 quebrariam a escala e, antes dos níveis, empurrariam a ação para fora da tela. Por isso a própria ação avisa: "Já há 4 sugestões à espera".

**Componentes**

- Existentes: `FocusCard`, `BottomSheet`, `Button` e `ButtonLink` (`dark`, `md`), `InlineNotice`, `Toast`, `CardTag` (`components/ds/`); `TypePicker` e `StudyDeck` com a skill definida (`components/person/StudyDecks.tsx`); `.sk-espera` (`styles/card.css`).
- Novo, `.sk-acao` em `styles/card.css`: botão de largura inteira, `min-height` de 48 px, dentro da caixa do nível. Um `Button` ali viraria caixa dentro de caixa. O respiro de 12 px por 14 px passa da caixa para a linha do nível. O desenho do livro (22 px) está no protótipo; é o do Brain gym, com traço para tamanho pequeno.
- Sai: `.sk-pill`, `.sk-linha`, `.sk-carta` e a consulta de contêiner em `styles/card.css`; `isLow`; a abertura pela pílula e a rolagem até a primeira sugestão em `SkillsClient`. A linha "Manager: 2" volta a ser só nota e diferença.

**Textos**

| Lugar | Texto |
|---|---|
| Etiqueta na carta | "1 SUGESTÃO", "4 SUGESTÕES" |
| Nome acessível do botão da skill, com sugestão | "{skill}. 1 sugestão à espera", "{skill}. 4 sugestões à espera" |
| Ação na skill aberta | "Sugerir conteúdo". Com sugestão: "Sugerir outro conteúdo" e, no nível, a segunda linha "Já há 1 sugestão à espera" |
| Lista na skill aberta | Rótulo "1 SUGESTÃO À ESPERA"; em cada item, o título e "Sugerido por você" ou "Sugerido por {nome}" |
| Própria pessoa | "Responder no Brain gym" |
| Folha do tipo, apoio | "Para a skill {skill}." |
| Deck, apoio | "Para a skill {skill}. Uma pergunta por carta." |
| Pergunta 2 | "Tem um link?" e "É opcional. Dá para pular." |
| Confirmação | "Sugestão enviada. “{título}” espera a resposta de {nome}." Título cortado em 60 caracteres |

Os demais textos e erros do deck são os do Brain gym.

**O que a imagem não mostra**

- **Etiqueta:** é um `CardTag` com `aria-hidden`, porque o botão da skill já diz o mesmo; o toque nela não faz nada. Mede 22 px e ocupa o vão que já existe antes do nome (`margin-bottom: -20px`). A carta só cresce, até 8 px, com categoria e nome longos ao mesmo tempo. O bloco "3 / NOTA DE ANA" segue a mesma regra no manager, para uma quebra de linha não empurrar as cartas.
- **Carta de 250 px:** "12 SUGESTÕES" cabe ao lado da nota. A categoria longa quebra dentro da própria pílula, e a etiqueta desce junto.
- **Ação à vista:** com nota 1 ou 2, aparece sem rolar em 390 px, mesmo com nome de skill em seis linhas (termina a 492 px do topo).
- **Uma camada por vez:** a ação fecha a carta em foco e abre a folha.
- **Depois de enviar, volta para a lista**, e não para a skill aberta: o manager costuma seguir para a próxima nota, a etiqueta que entra na carta confirma o envio, e reabrir pediria mais um toque para sair.
- **Foco:** ao enviar, ao fechar a folha ou ao fechar a skill, vai para o nome da skill na carta. Como a carta em foco já saiu da tela, a folha usa `returnFocus`. A etiqueta entra na hora, antes de o servidor responder.
- **Confirmação:** o `Toast` fica 6 s e some antes se outra camada abrir. Quem perde o aviso ainda vê a etiqueta.
- **`prefers-reduced-motion`:** aviso, folha, cartas e carta em foco aparecem sem movimento.

## Contrato

Sem mudança no banco.

- `SkillsClient`: cada skill ganha `pending: { id, title, authorName, isMine }[]`, as sugestões `PENDENTE` daquela skill para a pessoa, da mais nova para a mais antiga. O servidor só preenche para a própria pessoa e para manager; para os demais, `[]`. Reaproveita `loadSuggestions`.
- `SkillsClient` recebe `drafts: Record<skillId, StudyDraft>`, só quando `canGrade`.
- Rascunho: escopo `study-suggestion:<skillId>`, `entityId` da pessoa. O do Brain gym segue `study-suggestion`.
- `POST /api/people/[personId]/suggestions` aceita `fromSkill?: boolean`. Com ele, `skillId` é obrigatório (400 sem) e a rota apaga o rascunho `study-suggestion:<skillId>` em vez de `study-suggestion`. O resto não muda.
- `lib/privacy`: o escopo com sufixo tem o mesmo tratamento e o mesmo nome do `study-suggestion`.

## Decisões

- 01/01/2027: nota baixa é 1 ou 2 do manager ("Ainda não pratica" e "Pratica com apoio"), porque a partir de 3 a pessoa já pratica sozinha (PM; o Gabriel pode mudar).
- 01/01/2027: na skill aberta a ação vale para qualquer nota, porque quem está em 4 também pode querer chegar a 5 (PM).
- 01/01/2027: a sugestão à espera aparece na skill, para dois managers não indicarem o mesmo (PM).
- 01/01/2027: um rascunho por skill, para abrir outra skill não trocar a ligação do que já foi escrito (PM).
- 01/01/2027: sem discovery, porque a lacuna e a resposta são conhecidas; o designer explora o lugar (PM).
- 01/01/2027: venceu o convite na linha da nota do manager, entre quatro soluções ([opcoes.html](opcoes.html)): nasce ao lado do botão tocado e não aumenta a carta (designer e PM).
- 01/01/2027: com sugestão à espera, a carta mostra só ela, e não também o convite; sugerir outra fica na skill aberta (PM, da proposta do designer).
- 01/01/2027: a skill aberta mostra título e quem sugeriu, porque só o número não diz se é o mesmo material (PM, da proposta do designer).
- 01/01/2027: a própria pessoa ganha "Responder no Brain gym" na skill aberta, só quando há sugestão à espera, porque a lista sem caminho para responder seria um beco (PM, da proposta do designer).
- 01/01/2027: o aviso verde vira peça compartilhada (`Toast`), porque o atual some em 2 s e pode não ser lido por leitor de tela (PM, da proposta do designer).
- 02/01/2027: o convite na linha da nota foi recusado: "O sugerir ficou estranho ali, quero ver.mais opçoes" (Gabriel). Nova rodada de exploração. Leitura do PM: uma ação em outra cor, espremida em uma linha que só tinha dados.
- 02/01/2027: a ação mora só na skill aberta. Entre cinco opções ([opcoes-2.html](opcoes-2.html)), o Gabriel escolheu a B (a recomendada era a E). Isso substitui o convite na lista e o corte "nota 1 ou 2", que deixa de existir na tela.
