# Mostrar na lista quais iniciativas têm conversa

Status: no ar
Pedido em: 29/12/2026 (fila), antecipado pelo Gabriel em 01/01/2027 · Branch: claude/project-thread-29rmmo · PR: [201](https://github.com/gabrielpms/coops-dp/pull/201)

## Pedido

"Implemente os pontos 1 e 2 e já antecipe todos os pontos que estão como durante beta." Esta é a atividade "Mostrar na lista quais iniciativas têm conversa".

## Problema e objetivo

A carta da lista diz quem está na mesa, mas não onde o time está conversando. Quem não recebeu a Novidade, ou já a abriu, só descobre abrindo mesa por mesa.

- **Necessidade:** saber, sem abrir, em quais iniciativas o time já está discutindo.
- **Objetivo:** a carta diz quantos comentários a iniciativa tem.
- **Como saber que deu certo:** mais iniciativas com comentários de duas pessoas ou mais. Os dados já são gravados; nada novo a medir aqui.
- **Estratégia:** um fato na carta, igual para todo o time, em vez de um aviso pessoal de "não lido", que é papel das Novidades.

## O que entra

- Na carta de cada iniciativa com comentários, em andamento ou encerrada, o total: "1 comentário" ou "N comentários". Soma todas as conversas: a geral, as das cartas de contexto e as dos caminhos.

## O que fica de fora

- **Marcar o que é novo para cada pessoa:** exigiria gravar o que cada uma leu, e a caixa de Novidades já avisa.
- **Trecho, autor ou data do último comentário:** a lista não deve expor a conversa fora de contexto.
- **Filtrar ou ordenar por conversa:** só se houver listas longas em uso.
- **Abrir a conversa direto da lista:** a carta inteira já é um link para a iniciativa, e o total soma várias conversas.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| A carta fica carregada, e ninguém nota o sinal | A linha se perde entre "Na mesa" e "Aberta por" | O designer define lugar e peso |
| O total é lido como "não lidos" | Alguém pergunta por que o número não zera | O texto é "comentários", sem cor de alerta nem bolinha |

## Critérios de aceite

1. Dada uma iniciativa com um comentário, a carta mostra "1 comentário"; com mais, "N comentários". O número é a soma de todas as conversas dela, inclusive a de carta tirada da mesa e a de caminho pendente ou descartado.
2. Sem comentários, nada aparece, nem espaço vazio.
3. Vale em "Em andamento" e em "Encerradas".
4. Ao comentar ou apagar e voltar para a lista, pelo botão de voltar da tela ou do navegador, o número está certo.
5. IC e manager do projeto veem o mesmo número. Comentários de outra iniciativa ou de outro projeto não contam.
6. O sinal não depende só de ícone ou cor, entra no nome lido da carta e não cria um segundo alvo de toque. A carta continua abrindo a iniciativa.
7. Em 1280 px e em 390 px, com título e problema longos, 30 participantes, "RESULTADO A CONFIRMAR" e 1.234 comentários, tudo se lê sem corte do número nem rolagem lateral. O contraste segue a regra do design system.

## Design

O total entra na última linha do pé da carta, à direita de "Aberta por". Essa linha já existe, então a carta não cresce.

**Marcação.** A última linha do `CardFoot` passa a ser esta:

```tsx
{(i.createdBy || i.comments > 0) && (
  <span className="in-last">
    {i.createdBy && <span className="in-by" title={`Aberta por ${i.createdBy}`}>Aberta por {i.createdBy}</span>}
    {i.comments > 0 && <span className="in-talk">{i.comments.toLocaleString('pt-BR')} {plural(i.comments, 'comentário', 'comentários')}</span>}
  </span>
)}
```

**CSS**, em `styles/novidades.css`, junto de `.in-by`:

```css
.in-by,.in-team{font-size:var(--fs-12);font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} /* substitui as duas regras atuais */
.in-last{display:flex;justify-content:space-between;gap:var(--sp-8);min-width:0}
.in-last .in-by{min-width:0}
.in-talk{flex:none;font-size:var(--fs-12);font-weight:700;white-space:nowrap}
```

- **Ordem do pé:** problema (até 2 linhas), "Na mesa", "Aberta por" com o total à direita.
- **Peso:** o total é o único negrito do pé. Por isso "Aberta por" passa de 600 para 400 em todas as cartas, com ou sem comentários.
- **Tamanho:** 12 px, o das linhas vizinhas. O PRD 4.1 pede 11–12 px em rótulo e 14 px no mínimo em corpo; o total conta como rótulo. Os testes de tokens não fixam um mínimo, só barram valores soltos.
- **Cor:** herda `--ink-900` da carta, sem cor nova: 9,1:1 sobre `--lilac-300` e 7,6:1 sobre `--ink-300`. `--lilac-700` não serve: dá 4,0:1 e 3,4:1.
- **Ícone:** nenhum. O texto já diz tudo, o PRD pede uma ilustração por tipo de carta, e o balão pequeno que existe (`SIGNAL_ICONS.CHECKIN`) significa check-in em Time.
- **Textos longos:** o total nunca encolhe nem quebra; quem encurta com reticências é o nome de quem abriu, que segue inteiro no `title`. Na carta mais estreita (260 px), com "1.234 comentários", sobram 101 px para "Aberta por…".
- **Sem autor:** o total fica sozinho na linha, à esquerda. **Sem comentários:** nada no lugar. **Sem os dois:** a linha não existe.
- **Nome acessível:** vem do próprio texto do link, que termina em "Aberta por Ana Ribeiro 1 comentário". Não use `aria-label` na carta nem botão, link ou `title` no total.
- **Movimento:** nenhum além do que a carta já faz.

Opções descartadas: uma linha própria no pé e uma linha sob "CARTAS", no topo. As duas empurram o pé para fora da carta de 340 px com textos longos e "RESULTADO A CONFIRMAR" (30 e 23 px além do espaço interno).

## Contrato

Sem campo novo no banco. `page.tsx` da lista passa o total em `InitiativeItem.comments: number`, com `_count` de `comments` na mesma busca. O texto dos comentários não vai para o navegador.

**`GET /api/projects/[id]/initiatives/comments`**, para quando o voltar do navegador traz a lista guardada: 200 `{ counts: { [initiativeId]: number } }`, só com as iniciativas que têm comentários. Ausente quer dizer zero. 401 sem sessão; 404 para quem não é do projeto. A tela troca só os totais. Se a busca falhar, por qualquer motivo, a lista guardada fica como está, sem aviso e sem recarregar.

## Decisões

- 01/01/2027: total igual para todos, sem "não lido" (PM).
- 01/01/2027: `docs/ATIVIDADES.md` não muda neste PR. Sete atividades andam em paralelo, e a lista é atualizada à parte, depois de cada merge (PM).
- 01/01/2027: a volta pelo navegador busca só os totais, em uma rota própria, e não a página inteira. O QA viu que a busca da página, quando falha, recarrega tudo: sem conexão, a pessoa perdia a lista (PM).
