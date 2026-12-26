# Introdução e boas práticas em UX Design (Fabricio Teixeira, Casa do Código)

Resumo de trabalho escrito para esta skill. Não é transcrição: as ideias do livro estão parafraseadas e organizadas pelas lentes da análise. Ao citar num achado, usar o formato "Teixeira, cap. 4.4" e parafrasear, sem copiar frases do livro.

Capítulos usados: 4 (usabilidade), 5 (pequenos detalhes), 6 (microtextos), 7 (biblioteca de padrões), 8 (testes com usuários), 9 (pecados de usabilidade), 10 (performance) e 13 (checklist). Os capítulos 1–3, 11, 12, 14 e 15 tratam de carreira, processo, entregáveis e negócio e não entram na análise de tela.

---

## Ideias centrais

- **O erro é da interface, não do usuário (cap. 9).** Quando alguém não consegue concluir a tarefa, o problema é de design. Escrever os achados assim: "a tela não deixa claro…", nunca "o usuário não percebe…".
- **Simplificar dá trabalho (cap. 4.1).** O livro adota as quatro estratégias de Giles Colborne (*Simple and Usable*) para lidar com excesso:
  - **Remover** o que não é essencial (conteúdo, opções, palavras nos rótulos).
  - **Organizar** em grupos lógicos, seguindo o modelo mental de quem usa ou padrões já conhecidos.
  - **Esconder** o secundário, deixando o principal óbvio e o resto alcançável pela navegação.
  - **Mover** funções para outro momento, lugar ou dispositivo, para a tela não ter que mostrar tudo de uma vez.
  Usar essas quatro como vocabulário nas recomendações de excesso de informação.
- **O produto é vivido em pequenas interações (cap. 5).** As pessoas conhecem o produto por fragmentos (uma notificação, um login, um like). Microinterações bem resolvidas diferenciam produtos parecidos e aumentam conversão ao tirar atrito. Detalhe não é supérfluo.
- **Contexto real de uso gera as melhores soluções (cap. 8).** Algumas ideias só aparecem observando a pessoa no ambiente dela (o exemplo do app que acende a lanterna para ler um medidor no escuro). Quando a análise depender do contexto físico ou do momento, virar pergunta para o time.

---

## Perguntas por lente

### A. Arquitetura da informação

**Informação em pequenas doses (cap. 4.2).** A pessoa ocupada numa tarefa digere pouco. Perguntas para cada tela:
- Qual é a única ação principal agora? Quais são as secundárias, e quais delas dá para tirar sem prejudicar a tarefa?
- Qual o mínimo de informação e de texto que a pessoa precisa para agir?
- As imagens ajudam a tarefa ou só decoram? Banners e caixas de destaque competem com a tarefa?
- Quantos elementos de navegação precisam estar visíveis agora? O menu precisa ficar exposto o tempo todo?
- O que a pessoa mais procura está na primeira tela, sem cliques extras? (Ex.: o extrato logo após o login no banco.)
- Dica de dados: links pouco clicados são candidatos a sair ou ir para um nível abaixo.

**Hierarquia (cap. 4.3).** Hierarquia é usar estilos diferentes para conduzir o olhar pelo caminho desejado. Quando tudo é destaque, nada é. Sinais de perda de hierarquia: várias chamadas com tamanhos e estilos diferentes disputando a mesma tela; banners conflitando com o conteúdo principal. Boas práticas:
- Itens semelhantes com visual semelhante; funções iguais com o mesmo estilo.
- Cor e contraste reservados para a ação principal.
- Links agrupados por tema em vez de listados soltos.
- Poucos tamanhos de fonte, usados para marcar níveis.
- Equilíbrio entre texto e imagem conforme a tarefa: num pagamento, imagem tira foco da ação.

**Revelação progressiva (cap. 5.2; checklist "Revelar").** Mostrar primeiro só o convite (ex.: um campo de comentário) e expor o resto (cadastro, campos extras) depois que a pessoa demonstra intenção.

**Excesso de elementos (cap. 5.1).** Antes de acrescentar um elemento para uma informação nova, ver se um elemento existente pode carregá-la (ex.: o ícone do cartão que mostra a bandeira e também aponta onde fica o CVC).

**Opções demais, opções de menos (cap. 9.2).** Nem tudo precisa estar visível; esconder ações ajuda a hierarquia. Mas o que está escondido precisa ser descobrível (dica contextual, tutorial, primeira ocorrência). A ausência também é problema: listagem sem filtro, resultados sem paginação, site sem busca.

**Linguagem do usuário nos rótulos (cap. 6.4).** O vocabulário do menu e dos rótulos deve vir do universo do público (personas ajudam). Rótulo com termo do negócio ou do sistema é achado de rotulagem.

### B. Usabilidade (complementa Nielsen)

**Diga o que fazer a seguir (cap. 4.4).** Erro comum: telas sem saída. Quatro perguntas para cada tela:
1. A pessoa sabe onde está (página, passo do fluxo)?
2. A ação principal está evidente?
3. O botão diz o que acontece depois do clique?
4. Numa tela de confirmação, há uma próxima ação sugerida para manter o engajamento?
Cada decisão que a tela impõe custa esforço. Alerta clássico: uma exigência (ex.: escolher voltagem) longe do botão que depende dela, descoberta só pela mensagem de erro → relação entre controle e ação não está clara.

**Feedback do estado do sistema (cap. 4.5).** Toda ação precisa de reação imediata. Sem resposta após "Enviar", a pessoa clica de novo, o que gera cadastro ou compra duplicada e custo para a empresa. Erro precisa dizer o que houve e como resolver.

**Prevenir antes de avisar (cap. 4.6; checklist "Prevenir" e "Tolerar").** Melhor que uma boa mensagem de erro é impedir o erro. Padrões:
- Esconder a opção que daria errado no contexto (compartilhar por e-mail some quando há fotos demais).
- Sinalizar o limite em tempo real e desabilitar a ação (contador de caracteres).
- Confirmar quando a entrada é ambígua ("amanhã" depois da meia-noite).
- Checar inconsistência antes de enviar ("anexo" citado sem arquivo).
- Permitir desfazer.
- Usar dados de erros mais frequentes para decidir onde prevenir.

**Formulários (cap. 4.7; checklist "Adiar").**
- Pedir só o mínimo para avançar; o resto pode vir depois.
- Deixar claro por que cada dado é pedido.
- Não colocar cadastro na frente da tarefa principal: o exemplo do checkout como convidado, com convite para criar conta depois da entrega e com um benefício.
- Escolher o campo certo para o dado (calendário para datas, em vez de texto com formato imposto).
- Botões perigosos ("Limpar") parecidos e próximos de "Enviar" causam perda de dados; questionar se o botão precisa existir (cap. 9).

**Gatilhos invisíveis (cap. 9.3).** Gestos, voz, sacudir, sensores: a regra precisa ser comunicada antes (rótulo que indica que há mais), durante (instrução no momento do gesto) ou depois (explicar o que aconteceu e oferecer desfazer). Sem isso, a pessoa não entende por que algo aconteceu.

**Performance faz parte da experiência (cap. 10).** Carregamento lento derruba conversão, principalmente no celular e em contexto de pressa. O livro reúne estudos de mercado (expectativa de cerca de 2 segundos, perdas de vendas por frações de segundo). Na análise de tela, olhar o que o design pode fazer:
- imagens grandes ou full screen sem necessidade;
- blocos de conteúdo dispensáveis;
- muitos tamanhos de fonte e elementos únicos em vez de reaproveitados;
- tela de "carregando" na entrada no lugar de conteúdo;
- o que pode carregar só ao rolar.
Como a análise vem de imagem, tratar performance como hipótese ou pergunta para o time, não como medição.

### C. Interação e percepção

**Cuidado com o tempo do usuário (cap. 5.3; checklist "Agilizar").** Processos demorados não devem prender a pessoa: mostrar progresso onde ela estiver e liberar o uso assim que o essencial estiver pronto (ex.: jogo que fica jogável antes de terminar de instalar, com mudança de cor na barra e botão habilitado).

**Personalizar e antecipar a intenção (cap. 5.4–5.6; checklist "Inteligente").**
- Atalho para a ação mais frequente da pessoa.
- Rótulo que muda conforme o histórico ("comprar de novo" em vez de "comprar").
- Oferecer a ação provável a partir do contexto (link copiado → oferecer salvar).
- Fazer o trabalho pesado pela pessoa: sugerir o dado em vez de pedir digitação (sensor, histórico, rede de contatos).
Achado típico: a tela pede ao usuário algo que o sistema já sabe ou poderia inferir.

**Honestidade nos pedidos (cap. 5.7; checklist "Explicar").** Ao pedir dados pessoais, explicar em uma linha como cada um será usado e o que a pessoa ganha. Sem isso, o formulário parece trabalho sem retorno.

**Personalidade da marca (cap. 5.8; checklist "Humanizar", "Mover", "Surpreender").** Detalhes de animação e texto expressam a marca e podem trocar uma mensagem fria por um feedback mais humano. Avaliar como polimento (severidade baixa), salvo quando o tom atrapalha a compreensão.

**Padrões e bibliotecas (cap. 7).** Consistência faz a pessoa saber o que esperar; inconsistência obriga a reaprender a cada tela. Reusar componentes reduz custo e facilita evolução. Mas copiar um padrão de outro produto sem entender o problema que ele resolvia pode piorar a usabilidade: perguntar se o contexto é o mesmo. Usar em achados de consistência e ao recomendar componente do design system.

### Microtextos (cap. 6), para rotulagem, CTA e mensagens

Microtexto é todo texto curto de interface: botão, erro, sucesso, instrução, tooltip. Tem valor funcional (explicar a ação, orientar, dar feedback, antecipar dúvidas) e emocional (encorajar em fluxos longos, expressar a marca).
- Verbo vago no botão ("Enviar", "OK") → dizer o que acontece depois.
- Instrução óbvia ("Faça login" acima do formulário de login) → cortar.
- Texto truncado → garantir acesso ao texto completo.
- Linguagem de sistema → linguagem humana (tempo relativo em vez de carimbo de data e hora).
- Antecipar a objeção no ponto de decisão (ex.: avisar que não é preciso ter conta no meio de pagamento exibido).
- Benefício antes de funcionalidade: dizer o que a pessoa consegue fazer, não o que o produto é.
- Textos curtos; quase sempre dá para cortar mais.
- Testar o microtexto pedindo à pessoa que diga o que espera que aconteça ao clicar.

---

## Checklist de UX (cap. 13) aplicado à análise

O livro fecha com um checklist em cinco qualidades. Usar como varredura final, depois das lentes, para ver se algo ficou de fora.

| Qualidade | Pontos de verificação | Dimensão do score |
|---|---|---|
| **Simples** | Reduzir · Revelar · Padronizar · Simplificar · Priorizar · Adiar · Testar · Analisar | Hierarquia e prioridade; Consistência e estética |
| **Acionável** | Direcionar (ação principal clara) · Explicar (rótulo diz a consequência) · Indicar (parece clicável) · Incentivar · Situar (onde estou, quantos passos faltam) · Informar · Ajudar (erro explica causa e correção) · Continuar (sem rua sem saída) | Navegação e orientação; Interação e feedback; Prevenção e tratamento de erros |
| **Inteligente** | Destacar a ação mais comum, com atalho · Prevenir · Tolerar e permitir desfazer · Personalizar · Automatizar · Usar outros sentidos (tato, som) | Prevenção e tratamento de erros; Interação e feedback |
| **Agradável** | Humanizar o tom · Alinhar imagens à marca · Facilitar (alvos e textos legíveis, contraste, hierarquia tipográfica) · Mover (animação como feedback) · Considerar (sem desvios de rota) · Explicar por que pede dados · Agilizar · Surpreender | Acessibilidade; Consistência e estética |
| **Relevante** | Entregar o que se espera · Por que usar isto e não o concorrente · Tecnologia acessível ao público · Acompanhar o que é pouco usado · Consultar e melhorar com dados | Vira pergunta para o time ou "Como validar" (fora do escopo de uma tela) |

---

## Validação (cap. 8), para "Como validar" e "Perguntas para o time"

- Teste de usabilidade é qualitativo: busca entendimento, não estatística. Com 3 a 5 pessoas já aparecem os principais problemas; testar com 1 é muito melhor que com nenhuma.
- Testar cedo: protótipo, wireframe ou rabisco. Depois de pronto, mudar custa mais.
- O maior ganho do teste é o time assistir às pessoas usando o produto, mais que o relatório final.
- Escolher as tarefas do teste a partir de dados de navegação, chamados de suporte e atendimento.
- Pesquisa não precisa ser uma etapa formal: conversas curtas e recorrentes com usuários já servem para validar decisões pequenas.
- Dados quantitativos que costumam estar disponíveis e pouco usados: termos mais buscados, links mais clicados, taxas de abandono por etapa.
- Teste A/B mede comportamento real (o que as pessoas fazem, não o que dizem) e serve para comparar versões de uma tela ou de um elemento.
