# Sugerir conteúdo a partir da skill

Status: design
Pedido em: 01/01/2027 · Branch: claude/project-thread-pw4f2x · PR:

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

1. Em Skills de outra pessoa, a skill com nota **1 ou 2 do manager** traz o convite para sugerir conteúdo. Ele aparece assim que a nota é dada, sem abrir nada sozinho.
2. Na skill aberta (carta em foco), o manager pode sugerir para qualquer skill, com qualquer nota ou sem nota.
3. O caminho é o que já existe: escolher o tipo e responder ao deck. A skill já vem definida e aparece no deck; não é perguntada de novo.
4. Depois de enviar, o manager continua em Skills, com a confirmação. A skill passa a mostrar que há sugestão à espera, para ninguém indicar a mesma coisa duas vezes.
5. Na skill aberta, aparecem as sugestões daquela skill que esperam resposta, com título e quem sugeriu. Vale para o manager e para a própria pessoa.
6. A régua do manager na carta escura (pessoa que ainda não se avaliou) passa a distinguir a nota marcada, porque o convite nasce ali.

## O que fica de fora

- Recomendação automática de conteúdo.
- Sugerir ao squad, ou de IC para IC.
- Convite a partir da autoavaliação: o gesto parte da nota do manager.
- Mostrar a resposta "Agora não" em Skills: continua só no Brain gym, para quem sugeriu.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| O convite em muitas cartas pesar a tela | Pessoa com várias notas 1 e 2 | O designer testa o caso cheio (8 skills com nota baixa) |
| A pessoa receber várias sugestões de uma vez | Muitas à espera na mesma pessoa | A carta mostra o que já está à espera; as Novidades já se juntam em uma |
| A carta mudar de altura quando a nota muda | Cartas pulando ao dar nota | Critério 2 |

## Critérios de aceite

1. Manager, em Skills de outra pessoa: com nota 1 ou 2 do manager, a skill traz o convite. Com nota 3, 4, 5 ou sem nota do manager, a lista não traz. A nota que a pessoa se deu não interfere. Quando já há sugestão à espera naquela skill, o lugar do convite diz quantas são, com qualquer nota, e abre a skill.
2. O convite aparece e some na hora, junto com a nota, sem recarregar, sem abrir nada e sem tirar o foco do botão da nota. As cartas vizinhas não mudam de lugar. Se a nota não salvar e voltar, o convite acompanha.
3. Na skill aberta, o manager sempre pode sugerir, com qualquer nota.
4. Pelo convite ou pela skill aberta: escolher o tipo, responder e enviar cria uma sugestão ligada àquela skill. O deck mostra a skill e não a pergunta.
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

A preencher pelo designer. O que precisa ser resolvido: onde mora o convite na carta (que já tem duas réguas de nota), como a carta mostra a sugestão à espera, o lugar da ação na skill aberta, como o deck mostra a skill já definida, e os textos.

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
