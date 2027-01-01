# Contar os sinais de uso

Status: pronto para merge
Pedido em: 01/01/2027 · Branch: claude/project-thread-2wzi4i · PR: https://github.com/gabrielpms/coops-dp/pull/199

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
12. Cada carta compara com o mês anterior em texto, logo abaixo do título: "Em abril: 18 de 22" (ou "Em abril: sem registro"). No dia 1º, o último mês completo se lê sem procurar na barra.
13. Registrar um check-in às 22h do último dia do mês, em Brasília, grava esse dia, e não o seguinte.
14. Nenhum nome de pessoa e nada de saúde chega ao navegador.
15. 1280 px e 390 px sem rolagem lateral, alvos de 44 px, textos com 11 px ou mais, teclado, foco visível. Cada gráfico tem os valores em texto para leitor de tela.

## Design

Protótipo: [prototipo.html](prototipo.html). Abre na Administração; a faixa do topo troca o cenário (beta, um mês com dado, sem registros, sem projeto) e liga a conta da equipe Coops.

**Componentes existentes**

- **Entrada:** `AdminCard` na aba Projetos de `app/admin/AdminClient.tsx`, depois dos projetos e antes de "Novo projeto". Fundo `--paper`, `IconBars`, "3 SINAIS". Aparece para quem tem projeto ou é da equipe. Não entra na conta de "Projetos · N".
- **Topo:** `AppHeader` e `AdminBanner` com uma `view` nova, `uso`: fundo `--paper`, o desenho de `IconBars` em 84 px no `BannerIcon`, sem ação, volta para Administração.
- **Recorte:** `FilterPill` com `href`, em um `tablist`. Ordem: "Todos os seus projetos", cada projeto, "Toda a Coops". Com uma opção só, o filtro não aparece. Quem tem um projeto vê só "Todos os seus projetos", sem repetir o projeto em outra pílula. Nomes longos quebram linha.
- **Sinais:** `Card` com `as="article"` e `size="grow"`, `CardTop`, `CardKicker`, `CardTitle` e `CardFoot` com `lines={0}`. As três em `--lilac-300`, a cor de check-in e de iniciativa. Ícones: `EventTypeIcon` (CHECKIN), `DeliveryCardIcon` e `InitiativeIcon`. A carta só informa: não é botão nem inclina; o ícone anima ao passar o mouse.
- **Vazios:** `EmptyBox card` no lugar do sinal; `EmptyPanel` sem projeto, com o botão para `/admin`. Sem projeto, o painel "Como cada número é contado" não aparece.

**Componentes novos**

- **`UsageBars`** (`components/admin/UsageBars.tsx`, `styles/usage.css`): não há gráfico de série no design system, e `SegBar` mostra atividades, não meses. Recebe rótulo, parte e total de cada coluna, então serve a outra série curta. A altura toda é 100% do total do mês.
- **Painel "Como cada número é contado":** sempre aberto, abaixo das cartas, com um `dl`. Não é balão porque o texto precisa ser relido ao comparar.

**O que a imagem não mostra**

| Mês | Barra | Texto |
|---|---|---|
| Com valor | contorno contínuo, preenchida | "9" e "de 19" |
| Zero | contorno contínuo, sem preenchimento | "0" e "de 2" |
| Sem total | sem barra, só a base tracejada | "–" |
| Em andamento | contorno tracejado, preenchimento em listras | valor e "até hoje" |

- O número grande é o do mês atual. Sem total, vira "–" com "NADA RETOMADO", "NENHUMA ENCERRADA" ou "NINGUÉM NO PROJETO".
- Um sinal fica vazio quando os seis meses não têm total. Check-in também fica vazio com pessoas no projeto e nenhum check-in nos seis meses; o texto muda se não há ninguém no time. Nos outros dois, zero com total é zero e aparece.
- "2 continuam" é `total − n − dropped`, igual a `open`. Singular e plural seguem o número. Valor acima de zero tem ao menos 4 px de barra.
- Em "Toda a Coops", a carta de check-in ganha uma linha: "Houve check-in em 16 de 26 projetos neste mês".
- O ano aparece sob janeiro. As barras das três cartas ficam na mesma linha em telas largas.
- **Leitor de tela:** as barras são uma lista ordenada, com uma frase por mês ("março de 2027: 0 de 2 encerradas com mais de uma pessoa e resultado"); o desenho fica oculto. O título de cada sinal é `h2` e nomeia a carta.
- **Movimento:** entrada das cartas (`coopsRise`), gesto dos ícones e cortina entre páginas, todos já existentes e desligados com `prefers-reduced-motion`. As barras não animam.

Nenhum token novo.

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

`usageFor` não confere permissão: a página passa só os projetos com `ownerId` da conta, e `all` só depois de `isCoopsTeam`. `app/admin/page.tsx` passa a `AdminClient` o campo `coopsTeam: boolean`, para a carta de entrada.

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
- 01/01/2027 (PM): a comparação com o mês anterior entrou depois do protótipo, porque nos primeiros dias o número grande é quase sempre zero.
- 01/01/2027 (PM): um item que continua em vários check-ins conta uma vez em cada um. Assim o número responde "do que voltou à conversa, quanto andou?". A tela explica isso.
- 01/01/2027 (PM): a data padrão de um registro era calculada em UTC e, depois das 21h, já era o dia seguinte. Corrigido aqui em `EventDeck.tsx`, porque mudava o mês do check-in.
- 01/01/2027 (PM): passar o projeto a outro dono ou excluir uma conta muda os meses passados, porque a Coops não guarda quem era o dono antes. Aceito.
- 01/01/2027 (PM): depois do parecer, entraram os dois ajustes do designer (comparação junto do título e duas frases do painel) e a variável no ambiente de teste. O roteiro passou de novo, com "Toda a Coops".
