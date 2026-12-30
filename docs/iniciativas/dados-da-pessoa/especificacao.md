# Dados da pessoa: baixar, concordar e pedir exclusão

Status: pronto para merge
Pedido em: 29/12/2026 · Branch: claude/project-thread-rxdfhu · PR: https://github.com/gabrielpms/coops-dp/pull/192

Segunda parte de "Segurança e privacidade antes do beta", da fila do PM. A primeira é `docs/iniciativas/limites-e-acesso/`. Os termos de uso e a política de privacidade são a terceira: dependem do texto aprovado pelo Gabriel.

## Problema e objetivo

A pessoa coloca na Coops a própria trajetória e respostas de saúde, e hoje não consegue levar esses dados nem pedir que sejam apagados.

- **Necessidade:** confiar o suficiente para registrar com sinceridade.
- **Objetivo:** a pessoa baixa tudo o que é dela, concorda à parte com a saúde e pede a exclusão da conta.
- **Como saber que deu certo:** nenhum pedido passa de 15 dias sem resposta. A tela de quem aprova mostra há quantos dias ele espera.
- **Estratégia:** tudo em Meus dados, sem depender de e-mail. Deixamos de fora qualquer exclusão automática.

## O que entra

1. **Baixar meus dados.** Carta em Meus dados, com um arquivo para ler (HTML, em português, por projeto) e um para levar a outro sistema (JSON).
2. **Acordo da saúde.** Antes da primeira resposta em cada projeto, a tela diz o que é guardado e quem vê, pelo nome, e a pessoa concorda. Quem já respondeu também concorda antes da próxima resposta. "Retirar o acordo" apaga as respostas daquele projeto, com confirmação. Quem respondeu antes do acordo pode apagar as respostas sem concordar.
3. **Pedir a exclusão da conta.** Carta em Meus dados. A confirmação diz o que some e o que fica, e pede a senha.
   - Quem aprova é a liderança direta em cada projeto, pela mesma regra de quem vê a saúde. Depois de 15 dias sem resposta, quem criou o projeto também pode responder.
   - Até a última aprovação a conta funciona, a carta mostra a situação de cada projeto e a pessoa pode desistir.
   - Num projeto em que não há outra pessoa que possa aprovar, ou sem nenhum projeto, não há o que esperar: conta como aprovado, sem guardar nada. Se quem deveria responder não tem conta ou está bloqueado, quem criou o projeto responde desde o primeiro dia.
   - Se a pessoa sai de um projeto com o pedido aberto, nada é apagado por isso. Se não faltar outra resposta, ela mesma conclui em Meus dados, com a senha.
4. **Responder ao pedido.** A liderança recebe uma novidade que abre o pedido. Ela aprova e escolhe entre apagar tudo ou guardar registros e entregas, ou recusa com o motivo. Recusado em um projeto, o pedido termina, e a pessoa lê o motivo.
5. **Passar o projeto adiante.** Quem criou um projeto com mais contas escolhe outro manager do projeto como dono antes de pedir.
6. **Sair da lista de espera.** Quem se inscreveu apaga a inscrição pela própria lista, no navegador em que se inscreveu.

### Na exclusão

| Dado | O que acontece |
|---|---|
| Conta, chaves, conexões, rascunhos, novidades recebidas | Apagado |
| Saúde, jornada, notas de skill, estudos, power ups, participação em iniciativas | Apagado |
| Registros (check-in, feedback, promoção, mérito, mudança), os comentários neles e entregas | A liderança escolhe: apagar, ou guardar com o nome e o cargo, sem e-mail nem avatar |
| Iniciativas que abriu, decisões, arquivos da mesa | Fica com o time |
| Comentários em iniciativas e em registros de outras pessoas; novidades que outras pessoas receberam dela | Fica, como "Conta excluída" |
| Nome dela escrito à mão por outra pessoa, como em "Quem deu o feedback?" | Fica: é texto do registro de outra pessoa |
| Projeto em que só ela tem conta | Apagado, com os arquivos e o histórico de quem já saiu |
| Convite aceito dela | Apagado |

Vale também para os projetos de que ela já saiu: ali, tudo o que a tabela manda apagar é apagado, registros e entregas incluídos.

## O que fica de fora

- Termos, política e aceite no cadastro: terceira parte.
- Prazo para apagar dados de quem saiu de um projeto: espera a decisão do Gabriel.
- Ver, na plataforma, os registros guardados de quem excluiu a conta: ficam no banco, sem tela.
- Inscrição na lista de espera no arquivo e na exclusão da conta: o e-mail da conta não é confirmado, então uma pessoa poderia mexer na inscrição de outra.
- Aviso por e-mail: espera o serviço de e-mail.

## Riscos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| Pedido esquecido | Dias de espera na tela | Rever o prazo ou aprovar sozinho depois dele |
| Exclusão por engano | Pedido retirado logo depois | Já há a espera, a senha e a desistência |
| A pessoa deixa de responder à saúde por causa do acordo | Queda nas respostas do ciclo | Rever o texto do acordo |

## Critérios de aceite

1. O arquivo traz todos os dados da própria pessoa, em todos os projetos, inclusive os de que saiu, e nenhum dado de outra pessoa além do nome de quem registrou ou comentou. Nunca traz senha, chave nem token.
2. Ninguém baixa os dados de outra pessoa, manager incluído.
3. Sem o acordo, a API recusa a resposta de saúde. Com ele, tudo funciona como antes. Retirar apaga as respostas e o rascunho daquele projeto e muda a média do squad.
4. Pedir a exclusão exige a senha atual, com o limite de tentativas de Meus dados. Conta com senha provisória cria a sua antes.
5. Só quem pode aprovar vê e responde ao pedido; as demais pessoas recebem 403 ou 404. A pessoa não aprova o próprio pedido.
6. Se a liderança muda no meio do caminho, quem aprova passa a ser a nova.
7. Dada a última aprovação, a conta some e as sessões caem; a tabela "Na exclusão" vale linha por linha, conferida no banco.
8. Recusa sem motivo não passa. Com motivo, a pessoa lê e pode pedir de novo.
9. Duas aprovações ao mesmo tempo, ou aprovação e desistência juntas, terminam em um só resultado, sem conta pela metade.
10. Dona de projeto com outras contas só pede depois de passar o projeto. O novo dono precisa ser manager ativo do projeto.
11. Se um arquivo não sair do armazenamento, a exclusão termina e o caso fica no registro do servidor.
12. As telas funcionam em 1280 px e 390 px, por teclado, com erro e carregamento.

## Design

Sem área nova: cartas `AdminCard` em Meus dados, `BottomSheet` como em "Excluir iniciativa" e `QuestionDeck` onde há mais de uma pergunta. O acordo da saúde usa o quadro do próprio deck.

## Contrato

- Banco, só acréscimos: `Person.healthConsentAt DateTime?`; `DeletionRequest` (`id`, `userId` único com cascata, `createdAt`); `DeletionAnswer` (`requestId` com cascata, `projectId`, `approved Boolean`, `keepRecords Boolean`, `reason?`, `answeredById?`, `answeredAt`; único por `requestId` e `projectId`). Repetir em `prisma/schema.sql`.
- `GET /api/me/export?formato=html|json`: anexo, `Cache-Control: no-store`.
- `POST /api/people/[personId]/health/consent` e `DELETE`: só a própria pessoa. `POST .../health` sem acordo: 409 `{ code: 'NO_CONSENT' }`.
- `POST /api/me/deletion` `{ currentPassword }`: 201 com a situação, ou 200 `{ deleted: true }` quando não há o que esperar; 409 `{ code: 'OWNS_PROJECT', projects }`. `DELETE` desiste.
- `GET /api/deletions/[id]` e `POST` `{ projectId, approve, keepRecords?, reason? }`: quem aprova naquele projeto.
- `POST /api/projects/[id]/owner` `{ userId }`: só quem é dono; exige a senha atual em `currentPassword`.
- `DELETE /api/wishlist` com o token da inscrição.
- Novidade `CONTA`: pedido, desistência e recusa. Regra de quem aprova em `lib/healthAccess.ts`, sem duplicar. A troca de dono e a exclusão usam `watchHealthAccess`.

## Decisões

- 29/12/2026: a liderança aprova antes de a conta ser excluída (Gabriel).
- 29/12/2026: sair de um projeto não conclui uma exclusão pedida, porque não tem volta (PM).
- 29/12/2026: a liderança pode recusar, com motivo; depois de 15 dias, quem criou o projeto também responde. Proposta do PM, a confirmar.
- 29/12/2026: o acordo da saúde é por projeto, porque quem vê muda de um para outro (PM).
