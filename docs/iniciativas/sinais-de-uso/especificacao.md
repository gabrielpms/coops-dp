# Contar os sinais de uso

Status: design
Pedido em: 01/01/2027 · Branch: claude/project-thread-2wzi4i · PR: 

## Pedido

Da fila do PM, adiantado pelo Gabriel em 01/01/2027: "Implemente os pontos 1 e 2". Quantas pessoas tiveram check-in no mês, quantos combinados foram retomados e quantas iniciativas têm mais de uma pessoa e resultado registrado. Sem esse ponto de partida, o beta não mostra se algo melhorou.

## Problema e objetivo

Os registros existem, mas nada os soma. Hoje ninguém sabe dizer se as conversas acontecem, se o combinado volta ou se as iniciativas terminam com resultado. Três entregas (Fechar o ciclo, Sinais no Time, Decidir em conjunto) definiram sinais que ninguém consegue ler.

- **Necessidade:** saber se o que a Coops promete está acontecendo nos times.
- **Objetivo:** abrir uma tela e comparar mês a mês, antes e durante o beta.
- **Como saber que deu certo:** o Gabriel responde "melhorou?" com um número, sem pedir consulta ao banco.
- **Estratégia:** somar o que já está gravado, inclusive o passado. Não passamos a registrar cliques nem visitas, e a tela não mostra pessoas.
- **Troca entre produtos:** junta Pessoas e Iniciativas em uma leitura só.

Base: *Estratégia Jungle* e artigos 19 a 22 (poucas medidas, ligadas ao objetivo).

## O que entra

1. **Tela "Sinais de uso"** em `/admin/uso`, aberta por uma carta na aba Projetos da Administração, só para manager.
2. **Três sinais**, cada um com o número do mês, o total de onde ele sai e os últimos seis meses:
   - **Check-in no mês:** pessoas com ao menos um check-in, de quantas estavam no projeto. Embaixo, quantas estão hoje há 30 dias ou mais sem check-in.
   - **Combinados retomados:** dos pedidos e combinados que voltaram em um check-in do mês, quantos foram feitos. Embaixo, quantos continuam e quantos não valem mais.
   - **Iniciativas em conjunto e com resultado:** das encerradas no mês, quantas têm mais de uma pessoa e resultado registrado. Embaixo, quantas cumprem cada parte.
3. **Recorte:** "Todos os seus projetos" ou um projeto por vez.
4. **Toda a Coops**, só para a equipe da Coops: a soma de todos os projetos da plataforma, sem nome de projeto nem de pessoa, e em quantos projetos houve check-in no mês.
5. **Como cada número é contado**, em linguagem simples, na própria tela.

## O que fica de fora

- Registrar visitas e cliques: pede acordo de privacidade e não responde à pergunta.
- Ranking ou nome de pessoas: o sinal mede o hábito do time, não quem falhou. Quem precisa de conversa já aparece em Time.
- Saúde: nada dela entra, nem em média.
- Metas, alertas, exportar e relatório por e-mail: antes, ver se os números ajudam.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| Check-in vira número a bater | Check-ins curtos no fim do mês | Destacar os combinados feitos, não a quantidade |
| Mês em andamento parece queda | Alguém estranha o número no dia 2 | O mês atual vem marcado como "até hoje" |
| Projetos de teste distorcem "Toda a Coops" | Soma alta com poucos projetos ativos | Olhar projeto a projeto; depois, marcar projetos de teste |

Abre a avaliação do beta: o retrato de antes fica guardado nos próprios dados.

## Critérios de aceite

1. Dada uma pessoa com dois check-ins no mês, então ela conta uma vez. Check-in arquivado não conta.
2. O total de pessoas de um mês inclui quem estava no projeto em algum momento dele, mesmo que já tenha saído, e quem teve check-in nele. O dono do projeto não entra, nem no número nem no total: ninguém faz check-in com ele.
3. "30 dias ou mais sem check-in" segue a regra de Sinais no Time e conta só quem está no projeto hoje.
4. Dado um check-in que retomou 5 itens, 2 feitos, 1 que não vale mais e 2 que continuam, então o sinal mostra 2 de 5, e o detalhe mostra 2 e 1. Check-in arquivado não conta.
5. Dada uma iniciativa encerrada com duas pessoas e resultado Veio, Veio em parte ou Não veio, então conta. Com uma pessoa, "Ainda é cedo" ou sem resposta, só entra no total e na parte que cumpre. Cancelada e aberta não entram.
6. Ao contar depois o resultado de uma iniciativa, o número do mês em que ela foi encerrada muda.
7. Os meses são os do calendário de Brasília. O mês atual aparece como "até hoje".
8. O manager vê só os projetos dele, os mesmos da Administração. Um projeto de outro dono no endereço não aparece nem vaza número. IC vai para a Administração dele; sem sessão, para o cadastro.
9. "Toda a Coops" só aparece, e só é calculado, para conta cujo e-mail está em `COOPS_EQUIPE`. Com a variável vazia, ninguém vê. A carta aparece para a equipe mesmo sem projeto próprio.
10. Projeto excluído não entra em nada.
11. Sem dados, cada sinal diz o que falta para ele existir, sem "0%" nem barra quebrada. Sem nenhum projeto, a tela leva a criar um. Mês sem total aparece como vazio, diferente de zero.
12. Nenhum nome de pessoa e nada de saúde chega ao navegador.
13. 1280 px e 390 px sem rolagem lateral, alvos de 44 px, textos com 11 px ou mais, teclado, foco visível. Cada gráfico tem os valores em texto para leitor de tela.

## Design

Tela nova, com protótipo. Irmã da Administração: mesmo cabeçalho, banner e filtros; cada sinal é uma carta. O protótipo mostra a carta de entrada, os três sinais com seis meses, o recorte, "Toda a Coops", vazio, só um mês com dado e a explicação da contagem.

## Contrato

Sem mudança no banco e sem rota de API: a página calcula no servidor.

`lib/usage.ts`:

```ts
export type Part = { n: number; total: number };
export type UsageMonth = {
  month: string;                       // AAAA-MM
  checkins: Part;                      // pessoas
  items: Part & { dropped: number; open: number };            // n: feitos
  initiatives: Part & { shared: number; withResult: number }; // n: as duas coisas
  activeProjects: number;              // projetos com check-in no mês
};
export type Usage = { months: UsageMonth[] /* 6, do mais antigo ao atual */; stale: number; projects: number };
export type UsageScope = { kind: 'projects'; ids: string[] } | { kind: 'all' };
export async function usageFor(scope: UsageScope, now?: Date): Promise<Usage>;
export function isCoopsTeam(user: { email: string; managedLogin: boolean }): boolean; // COOPS_EQUIPE, e-mails separados por vírgula
```

`/admin/uso?projeto=<id>` mostra um projeto; `?projeto=coops`, toda a Coops; sem nada ou com valor inválido, todos os seus projetos. A página passa ao cliente:

```ts
{ user; projects: { id: string; name: string }[]; coopsTeam: boolean; selected: string /* '' | 'coops' | id */; usage: Usage | null /* nulo: sem projeto no recorte */ }
```

`.env.example` ganha `COOPS_EQUIPE=`.

## Decisões

- 01/01/2027 (PM): vira tela, e não consulta ao banco, porque o número precisa estar à mão durante o beta. É a menor forma que o Gabriel usa sozinho.
- 01/01/2027 (PM): o manager também vê os sinais dos projetos dele. São somas do que ele já pode abrir.
- 01/01/2027 (PM): "Toda a Coops" depende de uma variável no servidor, porque não existe papel de administrador da plataforma e o repositório é público. Conta com login criado pela liderança nunca vale. Só listar e-mail que já tem conta, já que o cadastro não confirma o e-mail.
- 01/01/2027 (PM): pedidos entram com combinados, como em Fechar o ciclo. A retomada só existe desde 29/12/2026; antes disso o mês aparece vazio.
- 01/01/2027 (PM): iniciativas contam no mês do encerramento, porque só ali o resultado é perguntado.
