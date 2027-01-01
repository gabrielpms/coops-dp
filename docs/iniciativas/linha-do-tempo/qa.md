# QA: linha do tempo

## Rodada 1 · 01/01/2027 · APROVADO

Commit 9702eed, no servidor de produção já no ar (porta 3000) e no banco descartável.

**Base:** tipos sem erro; 899 testes passaram; `e2e/linha-do-tempo.mjs` passou inteiro. Regressão, 17 de 17: acertos-perfil, dados-da-pessoa, eventos-flow, fechar-o-ciclo, jornada-saude, jornada-vazia, limites-e-acesso, marco1-flow, person-flow, renomear-skill, senhas-e-saude, senhas-e-saude-telas, sinais-no-time, squad-flow, sugerir-conteudo, time-flow, virada-ciclo.

"Roteiro" é o `e2e/linha-do-tempo.mjs`; "à parte" são checagens próprias desta rodada, com outros dados, que não ficaram no repositório.

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1. Doze meses, pontos, abre no atual | Passou | Roteiro; à parte, navegador nos fusos de Tóquio e Honolulu |
| 2. Mais recente até o mês, destaque, "Nada registrado" | Passou | Roteiro e imagens |
| 3. Vários fatos no mês | Passou | À parte: 12 estudos no mesmo mês, todos lidos e em ordem, em 1280 e 390 px |
| 4. Sigilo da saúde | Passou | À parte: HTML e quatro formas de pedido RSC, procurando a observação, o id da resposta, a média e o assunto. Nada para quem criou o projeto (havendo liderança), manager que não lidera, IC, manager de outro projeto e sem sessão. Troca de liderança, liderança removida e liderança pelo squad valem no pedido seguinte |
| 5. Sem o acordo | Passou | À parte: acordo vazio com respostas no banco, a liderança não recebe saúde na linha e a pessoa sim. Retirar o acordo pela API apaga as respostas |
| 6. Conclusão | Passou | À parte: concluir, voltar e concluir de novo; anotar, repetir 100% e passar do total não mudam a data; pedidos simultâneos; concluído antes da entrega só tem entrada; marcar pela tela do Brain gym |
| 7. Curso uma vez só | Passou | À parte: estudo e power up concluem, voltam e concluem juntos, com a mesma data |
| 8. Removido, arquivado e futuro | Passou | À parte: remoção pelos dois lados do curso; arquivar e desarquivar; promoção de amanhã não aparece |
| 9. Última conversa | Passou | À parte: no primeiro dia da janela aparece; um dia antes ou com data futura, não. Roteiro: arquivada |
| 10. Sem fatos | Passou | Roteiro; à parte, nome de 75 letras sem espaço |
| 11. IC | Passou | Roteiro; à parte, a resposta não traz o nome nem a linha de outra pessoa |
| 12. Teclado, leitor, larguras, toque, textos longos | Passou | Roteiro (toque e movimento reduzido simulados); à parte, setas, Home, End, arraste solto fora, botão direito, clique duplo, palavras de 138 letras. A altura não muda entre os meses. Leitor de tela: só nomes e textos expostos |
| 13. Dados baixados | Passou | À parte: JSON e arquivo de leitura, em estudo e power up; vazio no que não foi concluído |

**Bordas do mês:** o último milissegundo antes da janela fica fora e o primeiro entra; 23h59 de 30/09 fica em setembro e 0h de 01/10 em outubro, no horário de Brasília.

**Permissões na API:** manager, outra pessoa e sem sessão não alteram estudo; manager e outro IC não retiram o acordo da saúde.

**Console:** sem erros nem avisos no perfil e no Brain gym.

**Erro de hidratação em `/ds`:** sem relação com esta mudança. Aparece igual na `main`, em desenvolvimento, em 3 de 3 aberturas. Um script da página marca o `aria-current` do menu antes de o React assumir. Não aparece na produção.

**Diff:** dentro do escopo; no banco, só duas colunas opcionais.

### Problemas

Nenhum que bloqueie. Detalhes, todos anteriores a esta entrega:

1. **Detalhe · PM:** se o acordo estiver vazio e ainda houver respostas, a linha esconde a saúde, mas a carta Saúde do mesmo perfil ainda a mostra à liderança. Passo a passo: esvaziar `healthConsentAt` direto no banco e abrir o perfil como liderança. Esperado: nada da saúde. Obtido: "Saúde em baixa" na carta. Pela plataforma não acontece, porque retirar o acordo apaga as respostas; só atingiria respostas antigas, de antes do acordo, se existirem em produção.
2. **Detalhe · dev-backend:** `prisma/schema.sql` não tem a tabela `PowerUp`, então a coluna nova dela não entrou ali. O deploy usa o `schema.prisma` e não é afetado.
3. **Detalhe · dev-frontend:** o aviso de hidratação em `/ds`, descrito acima.

### Não testado

- Leitor de tela de verdade (VoiceOver, NVDA) e celular físico.
- Safari e Firefox: só Chromium.
- Virada real do mês com a página aberta; as bordas foram testadas com datas gravadas.
- `npm run build` não foi repetido, para não derrubar o servidor em uso.
- `aviso-saude` e `novidades`, a pedido, e os roteiros de áreas não tocadas.

## Depois da rodada 1

O PM aplicou os ajustes da revisão do designer: o contorno de foco não aparece mais no clique, só no teclado, e há uma divisória entre as duas fileiras na largura média. Conferido pelo roteiro, com a `main` atual na branch.

## Rodada 2 · 01/01/2027 · APROVADO

Commit 41c3ef7, tela nova: etiqueta da conversa no hero e carta em foco. Servidor de produção na porta 3000 e banco descartável.

**O que vale da rodada 1:** as regras da data de conclusão (pedidos simultâneos, repetir 100%), a retirada do acordo, as bordas de quem é a liderança (pelo squad) e as permissões dos estudos. O que era da seção antiga (12 pontos, setas, fileiras, altura entre meses) e os critérios dela não valem mais.

**Base:** não repeti; resultados recebidos do PM neste commit: tipos, 935 testes, build, `linha-do-tempo` e `fechar-o-ciclo`. **Regressão, 11 de 11:** person-flow, eventos-flow, acertos-perfil, toque-no-celular, sinais-no-time, sugerir-conteudo, dados-da-pessoa, jornada-saude, senhas-e-saude-telas, time-flow, virada-ciclo.

"Roteiro" é o `e2e/linha-do-tempo.mjs`, que passou inteiro na execução do PM; "à parte" são checagens desta rodada, com outros dados, fora do repositório. As de horário usaram uma segunda cópia do servidor, sobre a mesma build, com o relógio adiantado.

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1. Dias desde a conversa | Passou | À parte: check-in feito pela tela às 22h de Brasília. Hoje até 23h59, ontem a partir de 0h01, 2 dias no seguinte; 365 e 366 dias às 22h30; data futura só conta quando o dia chega |
| 2. Sem check-in | Passou | À parte e roteiro; o pé abre as perguntas do check-in |
| 3. "Meu ano" | Passou | Roteiro e imagens |
| 4. Ícones | Passou | À parte: fato às 23h do dia da conversa não é novo, às 0h10 é; promoção das 22h15 aparece na hora |
| 5. Lista | Passou | Roteiro; à parte, ordem na virada do dia e conversa de 400 dias fechando a lista |
| 6. Em aberto | Passou | À parte: três check-ins no mesmo dia, itens feitos e que não valem mais, singular e plural, arquivar o último (volta o anterior), check-in futuro não interfere |
| 7. Nada novo | Passou | À parte: a frase não fala de saúde |
| 8. Sigilo | Passou | À parte: HTML e quatro formas de pedido RSC, procurando observação, id, horário e assunto. Nada para quem criou o projeto havendo liderança, outro manager, IC, manager de outro projeto e sem sessão. Os dados e o texto são iguais antes e depois da resposta. Trocar e remover a liderança valem no pedido seguinte. Sem o acordo, só a pessoa vê |
| 9. Saúde não muda a etiqueta | Passou | À parte, só a saúde mudou: etiqueta, título e frase iguais para quem vê e para quem não vê. Nos dados da lista, só id e dia |
| 10. Conclusão | Passou | À parte: concluir às 22h, anotar e repetir dias depois, voltar, concluir de novo com a data nova. Concluído antes da entrega: testes de unidade |
| 11. Curso, removido, arquivado, futuro | Passou | Roteiro; à parte, curso concluído uma vez só e removido |
| 12. IC | Passou | Roteiro; à parte, a resposta não traz o nome nem os dados de outra pessoa |
| 13. Carta em foco | Passou | À parte: Esc, X, clique fora, três aberturas seguidas, duplo clique no X, carta e depois a folha de squad e de volta: o foco retorna e a rolagem é liberada. Nada se expande. Todo item focado por Tab fica à vista, com contorno |
| 14. Larguras e acesso | Passou | Roteiro; à parte, imagens em 1280 e 390 px, título de 140 letras sem espaço em 390 e 320 px |
| 15. Dados baixados | Passou | À parte: JSON e arquivo de leitura |

**`?novo=`:** manager com `1` e `checkin`; pessoa com `1` abre o feedback, com `checkin` não abre nada. Valor inválido não abre nada e sai do endereço. Atualizar, voltar e avançar não reabrem, pela carta ou com o endereço aberto direto.

**Power ups:** fecha a carta, rola até a seção e a foca, com e sem movimento reduzido, em 1280 e 390 px. Abrir e fechar a carta depois disso não faz a página saltar.

**Permissões na API:** só a pessoa conclui o estudo; check-in só por manager do projeto (403, 404 e 401 nos outros casos).

**Console:** sem erros nem avisos nas telas abertas, inclusive a do design system em produção.

**Diff:** dentro do escopo; no banco, só duas colunas opcionais.

### Problemas

Nenhum que bloqueie nem importante.

1. **Detalhe · dev-frontend:** clique duplo na etiqueta abre e fecha a carta, porque o segundo clique cai no fundo. Esperado: a carta continuar aberta. É do `FocusCard`: acontece igual nas cartas de Registros.
2. **Detalhe · dev-backend:** com um check-in de data futura, a carta ignora esse registro, como pede a especificação, mas a tela de Registros o usa na retomada. Os "em aberto" podem divergir. A tela não permite escolher a data, só a API. Anterior a esta entrega.
3. **Detalhe · dev-frontend:** `?novo=` sem valor continua no endereço. Não abre nada.
4. **Detalhe · dev-frontend:** nome de 75 letras sem espaço faz o título do perfil passar da tela em 390 px. Anterior a esta entrega; a carta quebra o nome certo.
5. **Detalhe · designer:** o pé mostra a sombra de "há mais acima" mesmo quando a lista cabe inteira. É o estilo comum das cartas em foco.

Da rodada 1 continuam o 1 (acordo vazio com respostas antigas) e o 2 (`schema.sql` sem `PowerUp`); o 3 não foi reconferido.

### Não testado

- Leitor de tela de verdade, celular físico, Safari e Firefox.
- A etiqueta ao lado da tag de nível do PR 200, que ainda não está neste código.
- A base, `linha-do-tempo` e `fechar-o-ciclo`, não repetidos a pedido.

## Depois da rodada 2

O PM aplicou o ajuste do designer (sombra que mostra que a etiqueta é tocável e altura igual à das vizinhas) e fez `?novo=` sem valor sair do endereço. Conferido com os roteiros `linha-do-tempo`, `toque-no-celular` e `eventos-flow`.
