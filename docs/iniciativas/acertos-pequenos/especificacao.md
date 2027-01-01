# Acertos pequenos

Status: pronto para merge
Pedido em: 01/01/2027 · Branch: claude/project-thread-9q1bbl · PR: https://github.com/gabrielpms/coops-dp/pull/215

## Pedido

"Pacote de acertos pequenos: textos, mensagens de erro e detalhes de tela, juntos em uma entrega." O Gabriel respondeu "Sim" à proposta de pôr na fila. São as linhas 9, 13, 16, 18, 26, 28, 29, 30, 31, 32 e 34 de `docs/SUGESTOES.md`, conferidas no código da `main` (bd65549).

## Problema e objetivo

Em onze pontos a plataforma diz algo que não é verdade, esconde a explicação ou mostra algo que não funciona. Cada um é pequeno; juntos, tiram a confiança.

- **Necessidade:** confiar no que a tela diz e entender o que fazer quando algo não dá certo.
- **Como saber que deu certo:** os critérios abaixo. A plataforma não mede isso.

| # | Item | Hoje, na `main` | Onde |
|---|---|---|---|
| A (9) | Foco na lista de espera da landing | Com a lista aberta, Tab sai dela. É um `dialog` nativo: reproduzir antes de corrigir | `components/landing/WishlistSheet.tsx`, `components/ds/trapTab.ts` |
| B (16) | Erro da lista junto do campo | O foco vai ao campo, mas a mensagem fica no fim do formulário, fora da tela em 390 px. Vale para e-mail, papel e aceite | `WishlistSheet.tsx`, `styles/landing.css`, `styles/landing-filtro.css` |
| C (13) | "Avisar o manager" diz quem recebe | A confirmação é "O manager foi avisado". O pedido vai a quem é dono do projeto, que pode não ser a liderança mostrada no cabeçalho | `components/alerts/AlertCenter.tsx`, `app/api/projects/[id]/alerts/notify/route.ts` |
| D (18) | Nova liderança sem convite | O botão diz "Adicionar e enviar convite" e a primeira carta diz "A pessoa recebe um convite". Nada é enviado: o manager passa o e-mail e a senha provisória. Ver também "Não precisa de convite." | `components/admin/LeadershipDeck.tsx` |
| E (26) | Limite de itens do check-in | A mensagem já sai em português ("São aceitos até 20 itens."), mas só ao enviar, no fim do deck, e sem dizer qual das quatro listas passou | `lib/validation.ts` (`items`), `components/person/EventDeck.tsx`, `ListEditor` |
| F (28) | Teclas ← e → na aba "Conversa" | As setas não decidem ali, mas os botões ainda mostram as teclas | `momento/MomentoClient.tsx`, `.s11-key` |
| G (29) | Agir no instante da exclusão | Abrir a mesa, reabrir dúvida, salvar carta de contexto e enviar arquivo às vezes dão erro 500 genérico. Um rascunho de iniciativa já excluída pode ficar no banco | rotas `table`, `doubts/[doubtId]/resolve`, `context/[kind]`, `attachments`, `drafts` |
| H (30) | Dúvida já respondida | Se alguém preenche o problema em "Editar" enquanto outra pessoa responde a essa dúvida, ela lê "Dúvida não encontrada" | rotas `doubts/[doubtId]/messages` e `resolve`, `ConfereClient.tsx` |
| I (31) | Registro aberto sem espaço vazio (**saiu**: vai no PR 209) | Para quem não pode arquivar, sobram uma sombra e um vão abaixo de Comentários | `eventos/EventosClient.tsx` |
| J (32) | "1 skill", no singular | "1 skills do projeto", nas duas versões do texto (manager e própria pessoa) | `components/ds/EmptyDeckCard.tsx` |
| K (34) | "Estudando" com o mesmo número | O perfil conta também o que está na fila (0%); o Brain gym separa os dois | `pessoas/[personId]/page.tsx`, `ProfileClient.tsx` |

## O que fica de fora

- Enviar e-mail de convite: depende da escolha do serviço de envio.
- Mudar quem recebe o pedido, o limite de 20 itens ou o que as setas fazem: são regras do produto.
- Como o registro abre: é da thread "Padronizar abertura de detalhes". Aqui só sai o vão.
- `docs/ATIVIDADES.md` e `docs/SUGESTOES.md`: outra thread cuida dos dois.

## Critérios de aceite

1. (A) Com a lista de espera aberta, Tab e Shift+Tab dão a volta dentro dela, nos três estados (formulário, inscrito, fora da lista). Esc fecha e o foco volta ao botão que a abriu.
2. (B) Em 390 e 1280 px, enviar sem e-mail, sem papel ou sem aceite mostra a mensagem junto do campo, visível na tela com o foco nele, e ligada a ele para leitor de tela. Corrigir o campo tira a mensagem. Erro do servidor ou de conexão aparece perto do botão de enviar. Vale também na versão escura.
3. (C) Ao avisar, a confirmação traz o nome de quem recebeu de fato (a pessoa dona do projeto), também quando a liderança do cabeçalho é outra. Se falhar, a mensagem de erro de hoje continua.
4. (D) Em nenhum passo de "Nova liderança" a tela diz que um convite é enviado. Fica claro que o manager passa o e-mail e a senha provisória. Editar liderança e "Eu serei a liderança" seguem corretos.
5. (E) Nas quatro listas do check-in, a pessoa descobre o limite de 20 na própria lista, antes de enviar, sem perder o que escreveu. A API continua recusando 21, com a mensagem em português e o nome da lista.
6. (F) Com a aba "Conversa" aberta, as teclas ← e → não aparecem nos botões "Descartar" e "Para a mesa"; nas outras abas, aparecem. Os botões não mudam de tamanho nem de lugar.
7. (G) Nas quatro rotas, com a exclusão acontecendo entre a leitura e a gravação, a resposta é 404 "Iniciativa não encontrada. Ela pode ter sido excluída.", nunca 500. Rascunho de iniciativa que não existe mais não é gravado, e excluir continua apagando os rascunhos dela. Os outros rascunhos seguem iguais.
8. (H) Responder, resolver ou reabrir uma dúvida que já saiu, com a iniciativa ainda aberta, explica o que aconteceu, e a pessoa consegue seguir. Nada do que ela escreveu some sem aviso.
9. (I, fora desta entrega: ver "Decisões") Quem não pode arquivar abre um registro e não vê sombra nem vão abaixo de Comentários. Com "Comentar" aberto, "Publicar" aparece como hoje. Quem pode arquivar não vê mudança.
10. (J) Com uma skill, os dois textos ficam no singular; com duas ou mais, no plural.
11. (K) O conteúdo mostrado na carta é do mesmo grupo do número. O número de "Estudando" no perfil é igual ao do filtro "Estudando" do Brain gym, com itens na fila, em andamento e concluídos. Com tudo na fila, a carta do perfil continua fazendo sentido.
12. Em 390 e 1280 px nada é cortado, não há rolagem lateral, e o que for tocável tem ao menos 44 px.

## Design

Ajustes em telas que já existem, sem protótipo. Vistos na plataforma rodando em 1280 e 390 px: A, B, C (só a pílula), E, I e K, com a versão nova simulada na própria tela. H só em 390 px e até o envio. D, F, G e J saem do código. Nenhum token e nenhum componente novo. Nada aqui abre em dropdown.

### A · Foco na lista de espera

- **Reproduzido** nas duas larguras e versões, no estado do formulário: uma vez por volta, o foco sai do `dialog` e vai para fora da página.
- **Muda:** só o teclado, com `trapTab` (`components/ds/trapTab.ts`). A volta inclui o X de "Fechar", nos três estados. Esc e o retorno do foco seguem o critério 1.

### B · Erro junto do campo

- **Peça:** o próprio `.erro` da landing (laranja, texto escuro), logo abaixo do campo, com `margin-top: var(--sp-8)` no lugar de `--sp-20`. Funciona igual na clara e na escura. Alternativa: só texto laranja, sem fundo. Recusada porque laranja sobre papel tem pouco contraste na clara.
- **Textos:** os de hoje. "Precisamos de um e-mail válido." · "Escolha o seu papel para entrar na lista." · "Marque o aceite de comunicações para entrar na lista."
- **Onde:** sempre **fora** do `.campo`, porque o filtro do Samsung (`landing-filtro.css`) pinta o fundo do campo a partir da base dele, e uma mensagem ali dentro deslocaria a pintura.
  - E-mail: um `div` envolve o `.campo` e a mensagem, na mesma coluna do `.par`.
  - Papel: dentro de `#wl-papeis`, depois das opções.
  - Aceite: depois do rótulo `.marca-ok`.
- **Ao enviar:** aparecem de uma vez todas as mensagens que faltam, e o foco vai ao primeiro campo com erro. Uma por vez obrigaria a subir e descer o formulário a cada tentativa no celular.
- **Posição:** depois de focar, `scrollIntoView({ block: 'center' })` no conjunto campo + mensagem, sem animação. Só o foco pode deixar a mensagem abaixo da borda.
- **Leitor de tela:** `aria-describedby` no e-mail, no aceite e na primeira opção de papel; `aria-invalid` no e-mail e no aceite. Só a mensagem do campo focado leva `role="alert"`.
- **Some** quando aquele campo é mexido; as outras ficam. Fechar e reabrir a lista limpa todas.
- **Servidor ou conexão:** continuam no `.erro` acima dos botões, com os textos de hoje.

### C · "Avisar o manager"

- **Texto:** "Aviso enviado para {nome completo}." O nome é o `to` da resposta. A frase não usa "avisado/avisada", para não supor o gênero. Alternativa: só o primeiro nome. Recusada porque duas pessoas do projeto podem ter o mesmo.
- **Nome longo:** hoje a pílula (`.coops-atoast`, `styles/avisos.css`) só usa metade da tela, e em 390 px o nome longo ocupa quatro linhas. Passa a ter `width: max-content`, `max-width: min(440px, calc(100vw - 32px))`, `box-sizing: border-box`, texto centralizado, `overflow-wrap: anywhere` e raio `var(--r-22)`. O nome quebra em linhas e nunca é cortado.
- **Tempo:** esta confirmação fica 4 s (as outras seguem com 2 s).
- **Erro:** "Não deu para avisar agora. Tente de novo.", como hoje.

### D · Nova liderança

| Onde (`LeadershipDeck.tsx`) | Texto |
|---|---|
| Primeira carta, outra pessoa | "A pessoa entra como manager deste projeto. Crie uma senha provisória e passe o e-mail e a senha para ela." |
| Primeira carta, "Eu serei a liderança" | "Você usa a sua própria carta do Time e continua entrando com a sua conta." |
| Resumo, outra pessoa | "Ao confirmar, a pessoa já pode entrar com {e-mail} e a senha provisória **{senha}**. Passe os dois para ela: a Coops não envia e-mail. Squads e pessoas escolhidos saem da liderança anterior." |
| Botão final, outra pessoa | "Adicionar liderança" |

- A senha à vista no resumo segue o deck de nova pessoa (`MemberDeck.tsx`): mesma fonte `JetBrains Mono`, com quebra em qualquer ponto. Senha vazia: "definida", como lá. É a última chance de copiá-la.
- Editar e "Salvar liderança" não mudam. Alternativa para o botão: "Criar e liberar acesso", do deck de nova pessoa. Recusada porque aqui a carta fala da liderança, e o acesso já está explicado no resumo.

### E · Limite de 20 itens

`ListEditor` mora em `components/person/EventDeck.tsx` (não em `wizard/parts.tsx`) e serve às quatro listas e aos anexos do feedback. Ganha um `max` opcional: as quatro listas passam 20; sem ele, nada muda.

- **Até 19 itens:** igual a hoje, sem contador. Mostrar "3 de 20" desde o início só faria barulho.
- **Ao adicionar o 20º:** o campo e o botão "+ Adicionar" dão lugar a uma caixa na mesma posição: borda tracejada `1.5px var(--ink-900)`, raio `var(--r-12)`, `padding: var(--sp-12)`, fundo transparente, `--fs-14`, peso 600.
  - Texto: "Esta lista chegou a 20 itens, o limite. Para incluir outro, remova um."
  - Com itens que continuam do último check-in acima: "Esta lista chegou a 20 itens novos, o limite. Para incluir outro, remova um." Os que continuam não contam, embora a numeração siga a partir deles.
- **Foco:** a caixa recebe o foco (`tabIndex={-1}`, `role="status"`), porque o campo saiu. Ao remover um item e voltar a 19, o campo reaparece com o foco nele.
- **Rascunho antigo com mais de 20:** todos os itens aparecem, e a caixa diz "Esta lista tem {n} itens, e o limite é 20. Remova {n − 20} para registrar." ("itens novos", no mesmo caso acima). "Registrar" volta à primeira lista acima do limite, com o foco na caixa, sem chamar a API.
- **Servidor:** "A lista “{nome}” aceita até 20 itens." Nomes: **Pedidos**, **Radar**, **Combinados**, **Próximo encontro**, os mesmos do resumo. Aparece onde o erro do deck já aparece.
- Alternativa: deixar o campo à vista e recusar o 21º. Recusada porque a pessoa escreveria um texto para só então saber.

### F · Teclas ← e → na aba "Conversa"

- Com `facet === 'talk'`, os dois `.s11-key` ficam com `visibility: hidden`: somem para todos e guardam o lugar, então os botões não mudam de tamanho.
- As setas dos rótulos "← Descartar" e "Para a mesa →" ficam: indicam a direção, não a tecla. Até 900 px as teclas já não aparecem.
- Alternativa: trocar a tecla por um aviso de que ela não funciona ali. Recusada porque explica algo que a pessoa não pediu.

### G · Agir no instante da exclusão

Sem mudança visual. "Iniciativa não encontrada. Ela pode ter sido excluída." aparece onde cada ação já mostra o erro. Rascunho recusado com 404 não mostra nada: o cliente só para de tentar.

### H · Dúvida já respondida

Hoje só a dúvida do problema pode sair, e só quando alguém preenche o problema em "Editar". Por isso a frase diz exatamente isso.

- **Frase do servidor** (`DOUBT_GONE`, em `messages` e `resolve`): **"Esta dúvida já foi respondida: alguém preencheu o problema em “Editar”."**
- **Ao enviar e receber `DOUBT_GONE`:** a página se atualiza e a folha **continua aberta**, com o que a pessoa escreveu. De cima para baixo:
  1. A pergunta, como hoje (a tela guarda uma cópia da dúvida aberta, porque ela sai da lista).
  2. `InlineNotice severity="info"` com a frase do servidor.
  3. Rótulo "PROBLEMA, COMO FICOU" e o texto novo do problema.
  4. Rótulo "O QUE VOCÊ ESCREVEU", o mesmo `TextArea` só leitura, e abaixo: "Copie se quiser aproveitar. Ao fechar, este texto é descartado."
  5. Botões: "Copiar texto" (`ghost`, vira "Copiado ✓", como em `AccessFields.tsx`; se o navegador negar a cópia, o texto fica selecionado) e "Fechar" (`primary`). "Enviar" e "Sim, resolver dúvida" saem.
- **Fechar** pelo botão, X, Esc ou fora apaga o rascunho daquela dúvida.
- **Resolver ou reabrir, sem texto escrito:** a folha fecha, a página se atualiza e a frase aparece onde a página já mostra erros.
- **Foco:** vai ao aviso quando ele aparece. Ao fechar, volta às cartas.

### I · Registro sem espaço vazio

- `.coops-fx-foot` só existe quando tem botão: `comOpen || isManager || cur.mine`. Sem ele, a carta termina em Comentários, com o respiro normal de 28 px embaixo.
- Com "Comentar" aberto, a faixa e "Publicar" aparecem como hoje. Alternativa: manter a faixa e tirar só a sombra. Recusada porque o vão continuaria.

### J · "1 skill"

| | Uma skill | Duas ou mais (como hoje) |
|---|---|---|
| Manager | "1 skill do projeto esperando sua avaliação." | "{n} skills do projeto esperando sua avaliação." |
| Própria pessoa | "Faça sua autoavaliação na skill do projeto." | "Faça sua autoavaliação nas {n} skills do projeto." |

"Na 1 skill" soa errado, por isso a versão da própria pessoa não traz o número. Usar `plural` de `lib/format`, que já está no arquivo.

### K · "Estudando" com o mesmo número

O número grande da carta do Brain gym no perfil:

| Situação | Número e rótulo |
|---|---|
| Há algo em andamento | `active` · ESTUDANDO |
| Nada em andamento, algo na fila | `queued` · **NA FILA** |
| Tudo concluído | 0 · ESTUDANDO, como hoje |

- Os dois primeiros batem com os filtros "Estudando" e "Na fila" do Brain gym. Precisa de `queued` em `studySummary` (`progress === 0`).
- O título, a barra e a porcentagem são do conteúdo mais recente **do grupo do número**: "2 NA FILA" nunca mostra embaixo um livro a 100%. O total do rodapé conta o deck inteiro, como hoje. Alternativa: mostrar "0 ESTUDANDO" com tudo na fila. É verdade, mas parece deck vazio e esconde o que a pessoa já separou.

## Contrato

- `POST /api/projects/[id]/alerts/notify` → `{ ok: true, to: string }`, `to` = nome de quem recebeu (dono do projeto). Erros como hoje.
- `table`, `doubts/[doubtId]/resolve` (POST e DELETE), `context/[kind]` (PUT) e `attachments` (POST): 404 `NAO_ENCONTRADA` quando a iniciativa some no meio. Dentro da transação usar `travar`, e devolver `closedFail()` se ela foi encerrada no meio, como em `messages`.
- Dúvida que não existe mais, em `messages` e `resolve`, com a iniciativa aberta: 404 com `code: 'DOUBT_GONE'` e a frase da seção "Design".
- `PUT /api/drafts`: nos escopos cujo `entityId` é uma iniciativa, se ela não existe (ou a pessoa não tem acesso), 404 `NAO_ENCONTRADA` e nada é gravado. O cliente para de tentar ao receber 404.
- `studySummary.active`: só `0 < progress < total`. Se o design precisar do total na fila, acrescentar `queued: number`.
- Banco: sem mudança.

## Decisões

- 01/01/2027 (PM): o item I saiu daqui. O PR 209 ("A novidade abre o registro certo") já traz a mesma correção, com a mesma condição.
- 01/01/2027 (PM): no item H, um rascunho guardado e nunca enviado, de uma dúvida que saiu enquanto a pessoa estava fora, continua sem aparecer, como hoje. Os critérios cobrem o momento do envio.
- 01/01/2027 (PM, com o dev): "Copiar texto" usa `ghost`, porque a folha é escura e `outline` é texto preto.
- 01/01/2027 (PM): o item H ficou menor do que a proposta do designer, que levava o texto para a conversa da iniciativa e criava uma carta para guardá-lo. É um caso raro, e uma carta nova na tela pesaria mais do que o problema. A folha mostra o texto, oferece copiar e avisa que ele sai ao fechar.
- 01/01/2027 (PM): `PATCH` e `DELETE` de `attachments/[id]` entram no item G: é o passo que confirma o envio do arquivo e tinha a mesma falha.
- 01/01/2027 (PM): correções com causa conhecida: sem discovery nem protótipo. O designer define textos e comportamento antes do desenvolvimento e revê o resultado.
- 01/01/2027 (PM): o item E mudou desde a sugestão: o inglês já foi corrigido. O que resta é avisar na própria lista e dizer qual passou.
