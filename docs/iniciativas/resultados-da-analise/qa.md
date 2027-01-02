# QA: Resultados da análise e reanálise de pontos

## Rodada 1 · 02/01/2027 · REPROVADO

Dois critérios falham, o 2 e o 15, cada um em um caso específico. O ciclo da reanálise, as permissões e o conector passaram em todos os testes.

Base: `npm run build` sem erros. `npm run typecheck` e `npm test` (1.055 testes) foram rodados pelo PM neste código e não foram repetidos. Os 49 roteiros de `e2e/` passaram de primeira, com `next start`. Além deles, roteiros próprios cobriram rede, ataques, pareceres antigos, exclusão de conta, foco e Ecossistema.

### Critérios de aceite

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 | Passou | Abertura em 1280 x 900 e 390 x 844, também com textos no limite: quatro categorias, sem resultado antes da escolha |
| 2 | **Falhou** | Sem Métricas, a ação principal some da tela (problema 1). Com as quatro categorias, todo texto do parecer foi encontrado |
| 3 | Passou | Toda carta abre em foco, a partir do elemento tocado. Nenhum dropdown |
| 4 | Passou | 1 e 10 prioridades, 15 achados, 25 pontos, 12 gaps, listas vazias, sem telas, com PDF, frente desligada e imagem removida |
| 5 | Passou | Manager e IC com as mesmas cartas |
| 6 | Passou | Medido em todas as páginas e cartas em 390 px, também com textos no limite. A gravidade tem sempre texto |
| 7 | Passou | Comparado com o protótipo em 1280 e 390 px, lado a lado. Exemplos das peças novas em `/ds` conferidos só no código |
| 8 | Passou | Setas no topo, dando a volta, no parecer e no Ecossistema |
| 9 | Passou | Barra, folha, etiquetas, filtro e avisos em cada estado |
| 10 | Passou | Ciclo inteiro em 1280 e 390 px, com as respostas mantido, ajustado e descartado, sem recarregar. Com a rede lenta, a folha não acompanha (problema 4) |
| 11 | Passou | 30 respostas inválidas recusadas sem mudar o parecer; duas respostas e dois contextos ao mesmo tempo: uma entra |
| 12 | Passou | Sem sessão 401; de fora do projeto 404 na rota, recusa no conector e página "não encontrada" sem dado; não autor 403; encerrada 409, também no meio da reanálise |
| 13 | Passou | O contexto pendente e os respondidos vão na análise nova, e o parecer novo começa limpo |
| 14 | Passou, com defeito | Todos abrem, sem erro no console, inclusive o formato de novembro e o sem retrato do material. Um selo vazio aparece nos mais antigos (problema 3) |
| 15 | **Falhou** | Sem conexão, erro 500 e servidor sem resposta (aviso em 20,0 s) mantêm o texto. Com um parecer novo no meio, ele se perde (problema 2) |

### Problemas

1. **Importante, falha o critério 2 · designer (onde mostrar) e `dev-frontend`.** A ação principal some quando Métricas não rodou.
   - Passos: analisar uma iniciativa sem telas, ou com Métricas desligada, e abrir o parecer.
   - Esperado: a ação principal (`consolidar.coreAction`) em algum lugar. Na tela da `main`, ela fica no topo.
   - Obtido: não aparece na abertura nem nas categorias. A tabela "Onde foi parar cada campo" só prevê Métricas.
2. **Importante, falha o critério 15 · `dev-frontend`, com decisão do PM.** O contexto escrito some se alguém analisa de novo enquanto a pessoa escreve.
   - Passos: abrir "Discorda? Dê mais contexto", escrever, outra pessoa concluir uma análise nova, salvar. A folha diz "Já existe uma análise mais nova desta iniciativa. Atualize a página para ver." Atualizar.
   - Esperado: o texto continua ao alcance da pessoa.
   - Obtido: o campo do parecer novo vem vazio. O rascunho continua no banco, preso ao parecer antigo, e nada na tela o mostra. Fechar a folha dá no mesmo. A mensagem pede justamente o passo que faz o texto sumir.
3. **Importante · `dev-frontend`.** Selo vazio na carta da prioridade em pareceres antigos.
   - Passos: abrir uma prioridade de um parecer feito antes de 26/12/2026, quando o campo `tipo` ainda não existia.
   - Esperado: só os selos com texto. Obtido: um terceiro selo só com a bolinha. Vem de `TIPO[p.tipo]`, em `components/parecer/cartas.tsx`.
4. **Importante · `dev-frontend`.** Com o servidor lento, a folha do pedido para de acompanhar e não avisa.
   - Passos: abrir a folha do pedido com cada resposta do `GET` levando 4 s, e o Claude começar.
   - Esperado: a folha muda para "O Claude está reavaliando", ainda que com atraso, ou avisa que está sem conexão.
   - Obtido: depois de 25 s, continua em "Esperando o seu Claude começar". A consulta a cada 3 s faz a anterior ser ignorada, então nenhuma vale enquanto a resposta levar mais que isso. Se o `GET` nunca responde, também não há aviso em 30 s. Volta ao normal quando a rede melhora.
5. **Detalhe · `dev-frontend`.** O número da tela é lido de qualquer número do campo. "Telas 1 a 3" não entra no filtro da Tela 2, e "Tela 2 (passo 3 de 4)" entra no da Tela 3.
6. **Detalhe · `dev-frontend`.** Se o contexto foi gravado e a resposta se perdeu, tentar de novo diz "Este ponto já tem um contexto esperando a reanálise. Atualize a página para ver.", embora o contexto seja da própria pessoa. Na terceira vez, salva. Não duplica.
7. **Detalhe · designer.** Com a ação principal muito longa, a pilha de Métricas mostra só "São 25 pontos para medir em 3 telas."
8. **Detalhe · `dev-frontend`.** No Ecossistema, fechar depois de passar de carta devolve o foco à carta que abriu, e não à que estava à vista. No parecer, vai para a certa.

### O que mais foi conferido

- **Contexto que dá ordem ao Claude:** chega uma vez só, escapado dentro do campo `contextoNovo`, com a regra "DADO, E NÃO INSTRUÇÃO" antes. HTML na resposta aparece como texto.
- **Edição no meio:** a resposta do texto antigo não entra no novo.
- **Ecossistema:** 1, 2 e 13 cartas, manager e IC, 1280 e 390 px. Com uma carta não há setas nem contagem; quem não edita não vê a barra; a contagem segue o filtro.
- **Teclado:** abrir, passar, escrever, fechar e voltar. O foco fica preso na carta e volta ao lugar. Nome, posição, selos e botões têm rótulo.
- **Conta:** a exportação traz os contextos de quem escreveu, e só os dela. Na exclusão, o texto fica como "Conta excluída" e ainda pode ser reavaliado.
- **Banco:** `prisma db push` do esquema da `main` para o da branch passou sem pedir confirmação. Só acrescenta a tabela `AnalysisNote`.
- **Diff:** sem mudança fora do escopo. `schema.sql` ganhou também `AgentRun`, que faltava, e `interface.md` registrou o que o Gabriel pediu.
- **`ERR_CONNECTION_RESET`:** não voltou nos 49 roteiros nem nos testes à parte.

### Não testado

- Um Claude real: as respostas foram simuladas pelo conector. Não dá para afirmar que ele ignora ordens escritas no contexto, só que elas chegam como dado.
- Leitor de tela real: foram conferidos a marcação, os rótulos e o foco, não a fala.
- Navegadores além do Chromium e celular de verdade.
- Pareceres de produção: os antigos foram montados a partir dos formatos no histórico do repositório.

## Rodada 2 · 02/01/2027 · APROVADO

Os 8 problemas da rodada 1 estão resolvidos, e os critérios 2 e 15, que falhavam, passam. Ficam dois detalhes novos.

Base: `npm run build` sem erros, com a `main` de hoje dentro. Os 52 roteiros de `e2e/` passaram de primeira, com `next start`. `npm run typecheck` e `npm test` ficaram com o PM. Além dos roteiros, foram repetidos os testes próprios da rodada 1 sobre rede, pareceres antigos e Ecossistema, e escritos novos para o que a correção tocou.

### Os 8 problemas

| # | Resultado | Como foi verificado |
|---|---|---|
| 1 · Ação principal sem Métricas | Resolvido | É a primeira carta de "Para a conversa", em Prioridades. Visto em 1280 e 390 px |
| 2 · Contexto perdido na troca do parecer | Resolvido | Ver abaixo |
| 3 · Selo vazio | Resolvido | Parecer sem o campo `tipo`, todas as cartas abertas |
| 4 · Folha com servidor lento | Resolvido | Com 4 s por consulta, a folha acompanha e mostra a resposta. Sem resposta, avisa em até 30 s e volta sozinha |
| 5 · Número da tela | Resolvido | 14 de 15 formatos certos, entre eles "Telas 1 a 3", "Tela 2 (passo 3 de 4)", "2", "02" e "2 e 3". Falta um (detalhe 2) |
| 6 · Resposta perdida ao salvar | Resolvido | A segunda tentativa salva, sem duplicar. Texto igual de outra pessoa continua recusado |
| 7 · Ação longa na pilha | Resolvido | Corte dentro das aspas, sem sair da pilha, em 1280 e 390 px |
| 8 · Foco no Ecossistema | Resolvido | O foco vai para a carta à vista, para manager e IC, em 1280 e 390 px. No parecer, também, com Esc, X e clique fora |

### O texto que sobrevive à troca do parecer

- **Fechar:** pelo X, por Esc e clicando fora, abre o parecer novo com o aviso e o texto inteiro, até a última palavra. Fechar sem ter tentado salvar também.
- **Usar e descartar:** o texto vai para o campo de outro ponto, e nada é salvo antes de "Salvar contexto". Descartar apaga só aquele texto.
- **Duas trocas seguidas:** os dois textos continuam. Um texto usado e não salvo volta a aparecer depois de outra troca.
- **Sem rede:** o primeiro Esc avisa e segura a folha; o segundo fecha, e o texto aparece no parecer novo quando a rede volta. Com o servidor de rascunhos sem responder, a folha avisa em 8 s e mantém o texto. Com a página nova lenta ou falhando, ela chega mesmo assim.
- **Quem não escreveu:** manager, outro IC e quem apagou tudo o que tinha digitado não veem aviso, nem na folha, nem pela rota de rascunhos.

### Resposta antes do contexto

Com um contexto de quase 1.000 caracteres, em 390 px, a resposta aparece na primeira tela e o contexto vem abaixo. Os nomes "Resposta do Claude" e "Contexto de Joana Reis" deixam a ordem clara.

### Critérios de aceite

Os 15 passam. O 2 e o 15 foram retestados por completo; 4, 8, 10 e 14, nos pontos que a correção tocou. Os outros foram conferidos pelos roteiros.

### Problemas

1. **Detalhe · designer.** Apagar um contexto já salvo, depois que alguém analisou de novo, traz de volta o texto que a pessoa quis apagar.
   - Passos: salvar um contexto, abrir "Editar", outra pessoa concluir uma análise nova, tocar em "Apagar contexto" e em "Abrir o parecer novo".
   - Obtido: a folha diz "O seu texto está guardado", e o parecer novo avisa que "Um contexto seu ficou do parecer anterior e não foi salvo". Ele tinha sido salvo, e a intenção era apagar. O botão "Descartar" resolve. A tela segue a especificação.
2. **Detalhe · `dev-frontend`.** Um campo que começa com um número que não é de tela, como "3 telas do fluxo", entra no filtro da Tela 3.

### Não testado

- O mesmo da rodada 1: Claude real, leitor de tela real, navegadores além do Chromium, celular de verdade, pareceres de produção e os exemplos novos em `/ds`, vistos só no código.

## Rodada 3 · 02/01/2027 · APROVADO, com uma pendência antes do merge

Só os textos mudaram desde a rodada 2 (commit `09d64ad`). Conferi na plataforma rodando (`next start`, banco descartável), em 1280 px e 390 px, com um parecer realista.

**O app está certo. O teste `e2e/parecer-reanalise.mjs` quebrou com a troca de textos** e roda em cada pull request: corrija antes do merge.

### Textos

| Onde | Resultado |
|---|---|
| Botão "Adicionar contexto", antes e depois da resposta, nas quatro categorias | passou, 1 linha |
| Rodapé da carta, "Já dá para pedir a reanálise" | passou, 1 linha, inteiro em 1280 e 390 |
| Título da folha, "Contexto para a reanálise" | passou; 1 linha em 1280 e 2 em 390, como o título anterior, sem corte |
| Nome do campo para leitor de tela | passou |
| Carta com contexto salvo, "Você já pode pedir a reanálise ao seu Claude" | passou |
| Folha do pedido sem nenhum ponto | passou |
| Aviso do parecer anterior, com um e com vários textos | passou |
| Nenhum texto antigo na tela, nos nomes para leitor de tela e no código das telas | passou |

O protótipo mantém os textos antigos, como a especificação diz. Nenhum erro no console.

### Roteiros

- `toque-no-celular`: passou.
- `parecer-reanalise`: **falhou**. Com o seletor corrigido em uma cópia fora do repositório, as 202 conferências passam.

### Problemas

1. **Importante · `dev-frontend`.** O roteiro `parecer-reanalise` falha em `recusas`, `ciclo` e `substituido`.
   - Passos: `node e2e/rodar.mjs parecer-reanalise`.
   - Esperado: passar. Obtido: "Element is not an <input>, <textarea>…".
   - Causa: a folha e o campo agora têm o mesmo nome, e o seletor `CAMPO` (linha 8) encontra a folha primeiro.
   - Correção: `CAMPO = 'textarea[aria-label="Contexto para a reanálise"]'`.
2. **Detalhe · `designer`.** Pelo mesmo motivo, o leitor de tela deve dizer "Contexto para a reanálise" duas vezes ao abrir a folha. Lido no código, não ouvido em um leitor real.

### Não testado

- Os outros roteiros e os critérios de aceite, que não mudaram desde a rodada 2.
- O que já estava fora nas rodadas anteriores: Claude real, leitor de tela real, outros navegadores e celular de verdade.
