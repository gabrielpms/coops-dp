# QA: avisar quando um cancelamento tira ou pausa a entrega

## Rodada 1 · 01/01/2027 · APROVADO

Base: `typecheck`, `npm test` (882 testes) e `build` passaram. No `next start`, com banco descartável, passaram os sete roteiros das áreas tocadas: iniciativa-como-entrega, iniciativa-como-entrega-telas, fechar-o-ciclo, editar-excluir-iniciativa, editar-excluir-bordas, decidir-em-conjunto e novidades. As conferências novas foram lidas: comparam o banco, a API e a tela, e não só a presença de um texto.

"Roteiro" é o que já está em `e2e/`. "À parte" é o que o QA conferiu por conta própria, com um roteiro temporário que não ficou no repositório.

| Critério | Resultado | Como foi verificado |
|---|---|---|
| 1. Quem perde a entrega recebe e vai à mesa | Passou | Roteiro: textos, endereço, mesa nunca aberta sem redirecionar. À parte: abre pelo teclado, mostra o que foi escrito no encerramento e continua lá ao recarregar |
| 2. Quem completou recebe "ficou pausada" e vai às Entregas | Passou | Roteiro: pela API e pela tela, com a entrega "PAUSADA" |
| 3. Quem não recebe | Passou | Roteiro: os casos do critério. À parte: quem abriu sem participar, manager que não participa e quem cancela com a própria entrega pausada |
| 4. Entregue ou em parte não avisa | Passou | Roteiro: inclusive para quem foi desmarcado |
| 5. Reabrir, contador e simultaneidade | Passou | Roteiro: 16 corridas e a reabertura forçada antes de o aviso ser gravado. À parte: 25 rajadas de cancelar e reabrir (4 terminaram abertas), sempre com a caixa igual ao estado final; 10 de ler e reabrir juntos; 10 de cancelar, reabrir e entregar; o sininho foi de 1 a nenhuma |
| 6. Excluir tira estas Novidades | Passou | Roteiro. À parte: 15 vezes cancelar e excluir juntos, sem sobrar aviso |
| 7. Dois cancelamentos juntos | Passou | Roteiro: um vale, o outro recebe 409, uma Novidade por pessoa |
| 8. Falha ao gravar a Novidade | Passou | Roteiro: erro provocado no banco, e o cancelamento vale |
| 9. Última carta e nomes no limite | Passou | Roteiro e à parte: nome com espaços e sem espaços, nas duas cartas, em 1280 e 390 px, medido e olhado nas imagens. O que houve com a entrega aparece inteiro |

**Permissões:** pessoa de outro projeto recebe 404 ao cancelar e não consegue reabrir nem marcar o aviso de outra pessoa como lido; sem sessão, 401. IC do projeto cancela, como antes.

**Diff:** dentro do escopo, sem mudança no banco e sem dado exposto. Sem erros no console. No registro do servidor, só as falhas que os roteiros provocam.

### Problemas

Nenhum.

### Não testado

- Os demais roteiros de `e2e/`: o GitHub roda todos no PR.
- Leitor de tela e navegadores além do Chromium.

### Atrito de uso

- Depois do cancelamento, a novidade "chamou você para uma iniciativa" ainda não lida continua na caixa, ao lado da que diz que a iniciativa foi cancelada. Já era assim antes desta mudança.
