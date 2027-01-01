# O ano da pessoa em uma linha do tempo

Status: design
Pedido em: 01/01/2027 · Branch: claude/project-thread-ojl5yx · PR:

## Pedido

Da fila do PM, antecipada pelo Gabriel em 01/01/2027: saúde, power ups, estudos e promoções da pessoa em uma linha só, como a landing já mostra. Hoje é preciso abrir um deck por vez. A saúde só aparece para quem pode vê-la.

## Problema e objetivo

Antes de uma conversa, o manager quer lembrar o que mudou com a pessoa. A história existe, mas está repartida em quatro decks, cada um com a sua ordem. Quem não tem tempo de abrir todos conversa sobre a última semana. A pessoa tem o mesmo problema ao contar o próprio ano.

- **Necessidade:** enxergar o caminho da pessoa, e não só o momento dela.
- **Objetivo:** abrir o perfil e dizer, em segundos, o que mudou desde a última conversa.
- **Como saber que deu certo:** mais check-ins que citam power ups ou estudos. A plataforma não mede isso; no beta, o sinal mais simples é perguntar a dois ou três managers se abriram o perfil antes da conversa e o que usaram.
- **Estratégia:** juntar o que já é registrado, sem pedir registro novo a ninguém. Deixamos de fora comparar pessoas e tirar conclusões ("melhorou por causa do curso"): a linha mostra os fatos lado a lado.

## O que entra

1. **Seção no perfil**, para a própria pessoa e para os managers do projeto, com os **últimos 12 meses**, do mais antigo ao atual. Não é o ano do calendário: em janeiro ele estaria vazio.
2. **Uma linha com os 12 meses.** O mês em que algo aconteceu tem um ponto na cor do deck. A pessoa percorre os meses arrastando, tocando ou pelo teclado, como na landing.
3. **Quatro assuntos:** Saúde, Power ups, Brain gym e Promoções. Ao escolher um mês, cada um mostra o que havia de mais recente até ali, com a data, e destaca o que é daquele mês. Se houver mais de um fato do mesmo assunto no mês, todos podem ser lidos.
4. **O que conta como fato:**
   - Saúde: cada check-in de saúde, com a média e a observação da pessoa. Com mais de um no mês, vale o último.
   - Power ups e Brain gym: quando entrou e quando foi concluído. O curso que está nos dois aparece uma vez só, em Power ups.
   - Promoções: o registro de promoção, com o "de" e o "para".
5. **A última conversa** marcada na linha: o mês do último check-in 1:1. É o que responde "o que mudou desde a última conversa?".
6. Cada assunto leva ao deck de onde veio. Power ups, que não tem deck, leva à seção dele no perfil.
7. **Data de conclusão** de power ups e estudos passa a ser guardada. Hoje só existe a data de entrada.

## O que fica de fora

- Entregas, feedbacks, méritos e mudanças de time: já têm a sua ordem em Registros. Com tudo junto, a linha perderia a leitura rápida.
- Anos anteriores: os decks e o histórico de ciclos continuam mostrando.
- O avanço mês a mês de um estudo: a plataforma só guarda o progresso de hoje.
- Andar sozinha, como na landing: aqui a pessoa está trabalhando.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| O manager mostra o perfil em uma reunião e a saúde aparece para todos | Um manager relata, ou evita abrir a tela em reunião | Mostrar a saúde só depois de um toque |
| Perfis novos ficam com a linha quase vazia e ela parece quebrada | Gente do beta pergunta para que serve | Começar a linha no mês de entrada da pessoa |
| A linha empurra os decks para baixo e atrapalha quem ia direto a eles | Reclamação de quem usa todo dia | Recolher a seção, lembrando a escolha |

Abre caminho para levar a linha ao check-in, na hora em que a conversa acontece.

## Critérios de aceite

1. Dada uma pessoa com fatos nos quatro assuntos, então o perfil mostra 12 meses, terminando no atual, e um ponto em cada mês com fato. A linha abre no mês atual.
2. Ao escolher um mês, cada assunto mostra o fato mais recente até o fim dele, com a data. O que é daquele mês fica destacado também para quem não distingue cores. Antes do primeiro fato, o assunto diz "Nada registrado desde fevereiro" (o primeiro mês da linha), porque pode haver algo mais antigo.
3. Com dois ou mais fatos do mesmo assunto no mês, todos podem ser lidos.
4. **Sigilo:** para quem não é a pessoa nem a liderança direta, nada da saúde aparece no texto, nos pontos, nos nomes lidos pelo leitor de tela nem nos dados enviados à página. Segue `lib/healthAccess.ts`, e trocar a liderança muda quem vê na hora.
5. Sem o acordo da saúde, a liderança não vê saúde na linha, mesmo com respostas antigas. A própria pessoa continua vendo as suas.
6. Concluir um estudo ou power up cria o fato no dia. Voltar o progresso tira o fato, e concluir de novo usa a data nova. Editar a anotação não muda a data. O que já estava concluído antes desta entrega aparece só na entrada, sem data inventada.
7. Um curso cadastrado como power up aparece uma vez.
8. O que foi removido ou arquivado, e a promoção com data futura, não aparecem.
9. A última conversa aparece no mês do último check-in não arquivado, se estiver nos 12 meses. Sem ela, nenhum marco nem espaço vazio.
10. Sem nenhum fato, a seção diz em uma frase o que vai aparecer ali, com texto próprio para a pessoa e para o manager.
11. IC vê a linha no próprio perfil e continua sem abrir o de outra pessoa.
12. Funciona por teclado (setas, Home, End), com leitor de tela, em 1280 px e 390 px, com movimento reduzido e com textos longos. Alvos de toque com 44 px e textos com 11 px ou mais. Na faixa de meses, os 44 px valem para a altura dela, que é um controle só e aceita arraste.
13. A data de conclusão entra nos dados que a pessoa baixa.

## Design

Protótipo: [prototipo.html](prototipo.html). O seletor do topo troca o estado; o endereço também aceita `#estado=longo&mes=9`. Só a seção "Linha do tempo" é nova: banner, power ups e decks são contexto resumido, e não mudam.

**Lugar:** entre Power ups e os decks, como o PM propôs. Altura em 1280 px: 257 px. Em 390 px: 525 px, ou 434 px sem saúde. Trocar de mês não muda a altura, então os decks não saltam; só "Ver os 2" e "Ver tudo" aumentam a seção.

**Reaproveitar:** `InfoTip` no título; `EmptyBox line` (`components/ds/EmptyState.tsx`) sem fatos; `SIGNAL_ICONS.CHECKIN` (`components/ds/icons/SignalIcons.tsx`), a 14 px; `CoopsLink` nos links; `coopsFadeIn` de `styles/motion.css`. Todas as cores, letras e raios são tokens atuais.

**Novo:** `components/person/YearLine.tsx`, com o CSS em `styles/year-line.css` (classes `.yl-*` do protótipo). É novo porque nada no DS escolhe um ponto no tempo. A faixa de meses não conhece os assuntos e pode servir ao check-in depois.

### Medidas

- **Caixa:** `--ink-800`, borda de 1 px `--ink-600`, raio 22, recuo 8. Um painel só, com divisórias de 1 px, no lugar de quatro cartas.
- **Alinhamento:** 12 meses de largura igual, com ponto e nome à esquerda. Três meses somam uma coluna, então os textos dos assuntos começam na mesma vertical de fev, mai, ago e nov. Sem saúde são 3 colunas de 4 meses, e o alinhamento continua. Divisória em `box-shadow`, para não deslocar o texto em 1 px.
- **Faixa:** 64 px de altura, linha a 22 px do topo, pontos de 10 px, um por assunto no mês, na ordem de `kinds`. Dois fatos do mesmo assunto são um ponto só.
- **Mês escolhido:** janela `--ink-700`, borda de 1,5 px `--ink-300`, nome em negrito.
- **Última conversa:** balão no mês, data no cabeçalho e linha mais grossa (4 px, `--lilac-300`; o resto tem 2 px) daquele mês até hoje. É o trecho que mudou desde a conversa. Sem check-in, somem os três, e a frase do trecho lilás sai do `InfoTip`.
- **Assunto:** altura mínima de 118 px. Nome 14/600, título 15/500 em uma linha, detalhe 13 em duas.
- **Larguras**, medidas na caixa (`@container`): com quatro assuntos, até 1080 px, 2 colunas, porque abaixo disso "Concluiu em 27 nov" não cabe ao lado do nome (com três, até 900 px); até 720 px, faixa compacta, com pontos de 8 px em até 2 × 2 e nomes de 11 px; até 560 px, 1 coluna, mínimo de 91 px e detalhe em uma linha.

### Comportamento

- **Destaque do mês, sem depender de cor:** a data vira etiqueta preenchida e o título passa a 700. Fora do mês, a data é texto simples. O leitor de tela ouve "Neste mês:" antes da data.
- **Mouse:** apertar escolhe o mês; arrastar acompanha o cursor. **Toque:** escolhe ao soltar, ou ao arrastar mais de 6 px. `touch-action: pan-y`: se o dedo rola a página (`pointercancel`), o mês não muda. O ponteiro é tratado na faixa, e não no `input`, porque alguns celulares só arrastam o pegador.
- **Teclado:** um `input type="range"` invisível, de 0 a 11, com `pointer-events: none`. Setas andam um mês; Home e End vão às pontas. Depois do clique, o foco vai para ele (no `click`, e não no `pointerup`). O contorno de foco aparece na janela só quando se usa o teclado: depois de um clique ou toque ele fica oculto, e a primeira tecla o mostra.
- **Leitor de tela:** `aria-valuetext` diz mês, ano, última conversa se for daquele mês, e o fato de cada assunto; sem fato, "Nada novo neste mês." Nomes, pontos e balão da faixa têm `aria-hidden`. Não use `aria-live`.
- **Vários fatos no mês:** aparece o mais recente e "Ver os N", que abre todos no lugar, do mais novo ao mais antigo, com a data de cada um. **Texto cortado:** "Ver tudo", só quando não cabe; medir de novo ao mudar a largura e quando a fonte carregar. Abre um assunto por vez; trocar de mês fecha. O foco fica no botão, que passa a "Ver menos". `aria-expanded`, e nome com assunto e mês.
- **Links:** o nome do assunto leva ao deck; Promoções vai a Registros. Power ups não tem deck: a seta aponta para cima e leva à seção da própria página, que precisa de `id="power-ups"`, `tabindex="-1"` e `scroll-margin-top`. Nome e botões têm área de 44 px por pseudo-elemento.
- **Movimento:** a janela desliza em 350 ms, `cubic-bezier(.2,.8,.2,1)`, e em 120 ms ao arrastar. Só o assunto que mudou de fato entra com `coopsFadeIn`, 200 ms. Com movimento reduzido, nada anima. Sem confete e sem andar sozinha.
- **Carregando e erro:** os dados vêm com a página; valem os estados que ela já tem.

### Textos

- Data: "Entrou em 4 mai" na entrada ("Começou", no protótipo, não vale: um estudo pode entrar na fila sem começar), "Concluiu em 20 nov" na conclusão, só "16 nov" em saúde e promoção.
- Progresso do estudo ou power up: "Livro · 60% hoje", porque o número é de hoje mesmo num mês passado. Concluído: só o tipo.
- Antes do primeiro fato: "Nada registrado desde fevereiro" (o primeiro mês da linha); no próprio primeiro mês, "Nada registrado em fevereiro". Não diz "ainda não havia nada", porque pode haver fato anterior aos 12 meses.
- Sem fatos, a pessoa: "Seus check-ins de saúde, power ups, estudos e promoções aparecem aqui, mês a mês." Manager: "Os check-ins de saúde, os power ups, os estudos e as promoções de Davi aparecem aqui, mês a mês." Sem acesso à saúde, a frase começa em "Os power ups". A faixa e a última conversa não aparecem.

## Contrato

**Banco:** `StudyItem.completedAt DateTime?` e `PowerUp.completedAt DateTime?`. Só acrescentam. Preenchidos ao chegar a 100%, esvaziados se o progresso voltar, sem mudar se já estava concluído. Curso ligado a power up: os dois juntos. Mentoria não tem progresso, então não conclui.

**Funções puras, em `lib/yearLine.ts`:**

```ts
type YearKind = 'SAUDE' | 'POWERUP' | 'ESTUDO' | 'PROMOCAO';
type YearItem = {
  id: string; kind: YearKind;
  day: string;            // AAAA-MM-DD; o mês é day.slice(0, 7)
  step: 'ENTRADA' | 'CONCLUSAO' | null;  // só POWERUP e ESTUDO
  title: string;          // saúde: "Média 2,8 de 5"; nos outros, o nome
  detail: string | null;  // saúde: a observação, ou o texto de lowHealth; power up: "Mentoria · a cada 15 dias" ou "Projeto paralelo · 20% hoje"; estudo: "Livro · 60% hoje"; concluído: só o tipo; promoção: "De … para …"
};
type YearLine = {
  months: string[];           // 12 × AAAA-MM, do mais antigo ao atual
  kinds: YearKind[];          // assuntos que este usuário vê; sem 'SAUDE' quando não pode
  items: YearItem[];          // do mais antigo ao mais novo, só dentro de months
  lastCheckin: string | null; // AAAA-MM-DD, se dentro de months
};
```

Entrada e conclusão no mesmo mês: fica só a conclusão. Datas de registro (`PersonEvent.date`) são um dia, gravado à meia-noite UTC; `createdAt` e `completedAt` são instantes e viram dia no horário de Brasília, que também define o mês atual.

**Servidor, em `lib/yearLineData.ts`:** `personYear(personId, { isOwn, canSeeHealth }): Promise<YearLine>`. Só busca a saúde no banco se `canSeeHealth` e, quando não é a própria pessoa, com `healthConsentAt` preenchido. Sem rota nova: `app/p/[projectId]/pessoas/[personId]/page.tsx` chama a função e passa `year` ao `ProfileClient`.

**Tela:** componente novo em `components/person/`, para o `ProfileClient` ganhar só a linha que o usa. "Posição e nível" mexe no mesmo arquivo ao mesmo tempo.

## Decisões

- 26/12/2026: só a pessoa e a liderança direta veem a saúde (Gabriel).
- 01/01/2027: últimos 12 meses no lugar do ano do calendário (PM).
- 01/01/2027: seção no perfil, e não mais um deck, porque o problema é ter de abrir decks (PM).
- 01/01/2027: marcar a última conversa. Não estava no pedido; é pequeno, fácil de tirar e responde à pergunta da landing (PM).
- 01/01/2027: sem o acordo, a liderança não vê saúde na linha, como nos sinais de Time (PM).
- 01/01/2027: guardar a data de conclusão, porque sem ela a linha só mostraria começos (PM).
- 01/01/2027: "Entrou em" no lugar de "Começou em", porque a data guardada é a de cadastro (PM).
- 01/01/2027: o Gabriel pediu para explorar mais soluções antes de receber propostas de interface, e recusou uma seção nova no perfil para posição e nível. A seção construída aqui fica suspensa; as opções e a recomendada (etiqueta da conversa no hero) estão em [opcoes.md](opcoes.md). Falta a escolha dele, e depois esta especificação muda.
