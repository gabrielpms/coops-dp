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
6. Cada assunto leva ao deck de onde veio.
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
2. Ao escolher um mês, cada assunto mostra o fato mais recente até o fim dele, com a data. O que é daquele mês fica destacado também para quem não distingue cores. Antes do primeiro fato, o assunto diz que ainda não havia nada.
3. Com dois ou mais fatos do mesmo assunto no mês, todos podem ser lidos.
4. **Sigilo:** para quem não é a pessoa nem a liderança direta, nada da saúde aparece no texto, nos pontos, nos nomes lidos pelo leitor de tela nem nos dados enviados à página. Segue `lib/healthAccess.ts`, e trocar a liderança muda quem vê na hora.
5. Sem o acordo da saúde, a liderança não vê saúde na linha, mesmo com respostas antigas. A própria pessoa continua vendo as suas.
6. Concluir um estudo ou power up cria o fato no dia. Voltar o progresso tira o fato, e concluir de novo usa a data nova. Editar a anotação não muda a data. O que já estava concluído antes desta entrega aparece só na entrada, sem data inventada.
7. Um curso cadastrado como power up aparece uma vez.
8. O que foi removido ou arquivado, e a promoção com data futura, não aparecem.
9. A última conversa aparece no mês do último check-in não arquivado, se estiver nos 12 meses. Sem ela, nenhum marco nem espaço vazio.
10. Sem nenhum fato, a seção diz em uma frase o que vai aparecer ali, com texto próprio para a pessoa e para o manager.
11. IC vê a linha no próprio perfil e continua sem abrir o de outra pessoa.
12. Funciona por teclado (setas, Home, End), com leitor de tela, em 1280 px e 390 px, com movimento reduzido e com textos longos. Alvos de toque com 44 px e textos com 11 px ou mais.
13. A data de conclusão entra nos dados que a pessoa baixa.

## Design

Parte nova dentro de uma tela que já existe: precisa de protótipo. Mostrar: a seção no lugar dela no perfil (proposta do PM: entre Power ups e os decks; o designer pode indicar outro), mês atual, mês do meio, mês com vários fatos, pessoa sem fatos, manager sem acesso à saúde e pessoa com um fato só. A referência é `components/landing/Acompanhamento.tsx`, no visual escuro da plataforma.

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
  detail: string | null;  // saúde: a observação, ou o texto de lowHealth; power up: tipo e frequência; estudo: tipo e progresso de hoje; promoção: "De … para …"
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
