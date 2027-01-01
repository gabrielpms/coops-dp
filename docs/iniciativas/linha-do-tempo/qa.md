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
