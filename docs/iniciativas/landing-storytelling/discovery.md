# Discovery: storytelling da landing page

> Depois deste discovery, o Gabriel decidiu mostrar o Ecossistema como já disponível. O roteiro que vale está em [especificacao.md](especificacao.md).

## Resposta curta

A página atual apresenta o vocabulário da Coops antes de dizer para que ela serve. Recomendo contar a história em **quatro perguntas que a pessoa já se faz no trabalho**, cada uma respondida por algo em que ela mexe na página. Confiança **alta** no diagnóstico e **média** no roteiro, que ninguém de fora leu ainda.

## O que pesa na decisão

- **Fato:** hoje só o manager cria e conduz iniciativas; o IC só acompanha (`lib/initiatives.ts`, `IniciativasClient.tsx`). Isso contradiz o PRD, seção 7, e o foco em ICs do pedido.
- **Fato:** as perguntas e respostas do agente seguem regras fixas (`lib/agentStub.ts`, `lib/tools.ts`). A análise de verdade usa o Claude conectado por um manager.
- **Fato:** o IC já cuida do próprio perfil: autoavaliação, estudos, objetivos, entregas e feedbacks recebidos.
- **Hipótese:** a dor comum é informação espalhada. Não há pesquisa com usuários.

## Referências

Li o texto extraído das páginas; não vi o visual delas.

- **NN/g:** [não supor que o visitante conhece a marca e mostrar exemplos concretos](https://nngroup.com/articles/homepage-design-principles/). E [as pessoas nem sempre sabem em que público se encaixam](https://www.nngroup.com/articles/audience-based-navigation/), por isso o menu vai por assunto, não por cargo.
- **Lattice,** para [gestores](https://lattice.com/fr/solutions/people-managers) e para [quem não lidera](https://lattice.com/de/solutions/individual-contributors): serve contar o mesmo produto por ganhos diferentes. Não servem as páginas separadas nem as provas com números, que não temos.
- **[Together](https://www.togetherplatform.com/page/mentorship-software-platform):** mentoria ali é formar pares, agendar e treinar mentores. Não fazemos isso; "plataforma de mentoria" criaria a expectativa errada.
- **[Productboard](https://productboard.com/):** serve mostrar as ligações entre as informações, no Ecossistema. Não serve o tom de "era da IA".

## Caminhos

**A. Mesmos blocos, outras palavras (menor ajuste).** Troca os textos e põe o Ecossistema no lugar dos dois cartões repetidos do fim.
- **"Acompanhe seu time e seus projetos de design."** Conversas, objetivos e contexto num lugar só, para quem gerencia, mentora ou faz design.
- "Seu time e seus projetos, lado a lado" → "Veja o quanto você já cresceu" → "Entenda o pedido antes de desenhar" → "O produto inteiro num mapa" (Em breve) → "Quer experimentar a Coops?"
- Risco: fica clara, mas ainda começa pela solução.

**B. Um ano com a Bia.** Uma designer fictícia atravessa a página.
- **"A Bia quer liderar um projeto. Quem vai lembrar disso?"** A Coops guarda as conversas, os objetivos e os projetos de quem faz design.
- "Em março, a Bia conta o que quer" → "Em maio, chega um feedback" → "Em agosto, ela entra num projeto difícil" → "Em breve, o projeto aparece no mapa do produto" → "Quem é a Bia do seu time?"
- Risco: emociona mais, mas demora a dizer o que é a Coops, só funciona lida em ordem e pode parecer depoimento.

**C. Quatro perguntas (recomendado).** Cada bloco abre com uma pergunta e responde mostrando.
- **"Cuide das pessoas e dos projetos de design no mesmo lugar."** Apoio e blocos no roteiro abaixo.
- "Onde foi parar aquela conversa?" → "Como essa pessoa está crescendo?" → "O que falta saber antes de desenhar?" → "Onde isso entra no produto?" (Em breve) → "Quer experimentar a Coops?"
- Risco: soar como questionário. Por isso a abertura afirma, e cada resposta vem logo abaixo da pergunta.

C põe a dor antes do recurso, como B, e funciona para quem só passa os olhos, como A. Com um pilar por bloco, Iniciativas ou Ecossistema podem mudar sem refazer a história.

## Roteiro recomendado

Menu: Pessoas · Iniciativas · Ecossistema · Entrar · **Quero entrar na lista**. Saem a faixa de termos e os cartões em inglês.

**1. Abertura: o que é e para quem. "Cuide das pessoas e dos projetos de design no mesmo lugar."**
"A Coops guarda as conversas, os objetivos e o contexto de cada projeto do time. Para quem gerencia, mentora ou faz design. Estamos abrindo aos poucos." Botões: "Quero entrar na lista" e "Ver como funciona".
- *Mostra:* cinco pessoas com seus registros ("Quer liderar um projeto", "Livro: 6 de 10").
- *Interação, escolher:* mouse por cima ou toque numa pessoa traz os registros dela; setas passam para a próxima.
- *Aproveita:* `HeroPerson` e `HERO`, com textos novos. O título maior pede letra menor que a atual.

**2. A dor, e a carta ganha nome. "Onde foi parar aquela conversa?"**
"O feedback ficou numa mensagem. O objetivo, numa planilha. O motivo da decisão, com alguém que mudou de time." Depois de virar os papéis: "Na Coops, cada informação vira uma carta. Cartas do mesmo assunto formam um deck."
- *Mostra:* mensagem, planilha e caderno virando feedback, objetivo e decisão.
- *Interação, virar:* clique, toque ou Enter vira um papel; "Virar todos" vira o resto.
- *Aproveita:* a mesa, `Card` e o movimento de `MESA_SETS`.

**3. Pessoas: um pilar, dois usos. "Como essa pessoa está crescendo?"**
**Gerencio um time:** "Registre check-ins e feedbacks, compare sua visão com a autoavaliação e acompanhe os objetivos do ciclo." **Faço mentoria:** "Combine um objetivo, registre cada conversa e veja o que a pessoa está estudando." Sempre visível: "E ela acompanha junto: avalia as próprias habilidades, guarda entregas e anota os feedbacks que recebe."
- *Mostra:* registros, habilidades, objetivos e estudos.
- *Interação, trocar o uso:* seletor por clique, toque ou setas. A pessoa fica; mudam as cartas em destaque.
- *Aproveita:* o palco do avatar de "Para ICs" e as minicartas do fim.

**4. Iniciativas: do pedido solto ao problema claro. "O que falta saber antes de desenhar?"**
"Um pedido chega em uma frase. A Coops pergunta o que falta e reúne respostas, referências e telas. Cada projeto desses é uma iniciativa." Hoje, completa com "Quem lidera conduz, e o time acompanha." Se o IC ganhar acesso: "Quem faz design conduz, e o time acompanha." Nota menor: "Quem lidera pode conectar o próprio Claude para analisar o material e receber um parecer."
- *Mostra:* "Pessoas desistem no envio do documento" e as perguntas "Quem é mais afetado?" e "Como saber que deu certo?", com a etiqueta "Exemplo".
- *Interação, responder:* a pessoa escolhe uma de duas respostas prontas, em botões comuns, e ela vira carta junto do pedido.
- *Aproveita:* estrela e balão do agente e o leque de `MOMENTS`, sem os nomes dos momentos.

**5. Ecossistema, com selo "Em breve". "Onde isso entra no produto?"**
"Estamos desenhando um mapa que junta produtos, jornadas e estratégia e mostra em que parte cada iniciativa mexe. Ainda não está na plataforma."
- *Mostra:* mapa ilustrativo que chega até a iniciativa do bloco 4.
- *Interação, seguir a ligação:* mouse por cima, toque ou foco num ponto acende o caminho.
- *Aproveita:* cores, ícones e cartas. O mapa é o único desenho novo; no celular, fica vertical.

**6. Convite. "Quer experimentar a Coops?"**
"Conte como você trabalha e entre na lista. Avisamos quando abrir a sua vez."
- *Interação, dizer quem é:* os botões "Gerencio um time", "Faço mentoria" e "Faço design" abrem o formulário com o papel marcado.
- *Aproveita:* `CROWD` e `WishlistSheet`. O formulário precisa ganhar o papel de mentoria.

**Em todos:** o texto essencial aparece sem interagir, o alvo de toque tem ao menos 44 px e, com `prefers-reduced-motion`, a troca é direta.

**Ficam fora:** saúde (dado sensível), promoção e mérito, coroa, brain gym, power up, nomes dos momentos e decks de squad.

## O que ainda não sabemos

Se a dor principal for outra, muda o bloco 2. Teste barato: mostrar o protótipo a cinco pessoas que não conhecem a Coops, entre gestores, mentores e designers. (1) Após cinco segundos na abertura: "O que é isso? Para quem?" (2) No fim: "O que você faria aqui? O que ficou confuso?" (3) "Quando você perdeu uma informação dessas pela última vez?"

## Perguntas para o Gabriel

1. **O IC vai conduzir iniciativas antes de a página ir ao ar?** Recomendo que sim, como diz o PRD. Senão, vale a frase de hoje no bloco 4.
2. **Mentoria inclui quem mentora por conta própria?** Hoje o projeto pede empresa, e quem mentora precisa de conta de manager. Recomendo mostrar o uso, sem vender um produto de mentoria.
3. **O Ecossistema está nos planos a ponto de anunciar "Em breve"?** Se sim, entra sem data. Se não, o bloco 5 sai inteiro.
4. **"Your design companion" pode virar assinatura no rodapé?** Recomendo que sim, para a abertura dizer em português o que é a Coops.
