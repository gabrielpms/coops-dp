# Senhas, sessões e sigilo da saúde

Status: pronto para merge
Pedido em: 26/12/2026 · Branch: claude/project-thread-180ijs · PR: https://github.com/gabrielpms/coops-dp/pull/169

## Pedido

O Gabriel pediu para seguir com senhas, sessões e saúde depois dos convites por link. Junta três atividades da fila: "Sigilo e senhas", "Proteger a conta" e "Parar o deploy quando o banco não atualizar".

## Problema e objetivo

A senha de cada pessoa deve ser só dela, sair deve encerrar o acesso de verdade, e a saúde deve ficar entre a pessoa e a liderança direta, como a tela promete.

## O que entra

- **Senha provisória.** A liderança cria uma senha provisória, que aparece só no cadastro. No primeiro acesso, a pessoa cria a dela em `/nova-senha` antes de ver qualquer projeto. Se esquecer, a liderança cria outra provisória.
- **Troca de senha em Meus dados** pede a senha atual e encerra as outras sessões e as conexões do Claude.
- **Sair** encerra a sessão no servidor. As sessões de outros aparelhos continuam.
- **Limite de tentativas** no login, no cadastro, na lista de espera e na confirmação da senha atual.
- **Saúde:** só a pessoa e a liderança direta veem as respostas. A tela diz o nome de quem vê.
- **Publicação:** se o banco não atualizar, a versão nova não sobe e a anterior continua no ar.

## O que fica de fora

- Recuperar a senha por e-mail: espera a escolha do serviço.
- Aplicar a mesma regra a registros e notas de skill: espera a decisão do Gabriel.
- Papel por projeto: iniciativa própria.

## Critérios de aceite

1. Dada uma pessoa cadastrada com senha provisória, quando entra, então cai em `/nova-senha`; páginas e API não atendem até ela criar a sua, que precisa ser diferente.
2. Dada a senha criada, então a pessoa segue para onde ia, a provisória deixa de valer e as sessões abertas com ela caem.
3. Nenhuma senha aparece em Usuários, na tela ou na resposta do servidor. A tela diz se a provisória já foi trocada.
4. Dada uma conta criada pela liderança e só deste projeto, quando a liderança cria outra provisória, então as sessões da pessoa caem e ela cria a dela de novo.
5. Dada uma troca de senha em Meus dados, sem a senha atual ou com ela errada, então nada muda e a tela explica.
6. Dada uma troca com a senha atual certa, então a sessão atual continua, e as outras e as conexões do Claude caem.
7. Dado "Sair", então aquela sessão não vale mais, e a de outro aparelho continua.
8. Dadas 10 tentativas erradas em 15 minutos para a mesma conta no mesmo endereço de rede, então a próxima espera, com o tempo na mensagem. De outro endereço, a pessoa entra.
9. Dada a saúde de uma pessoa, então só ela e a liderança direta veem o deck, o resumo no perfil e o histórico de ciclos. Outros managers veem "Respostas reservadas" e continuam abrindo o resto do perfil.
10. A liderança direta é a que a pessoa está ligada; sem ela, a do squad; sem nenhuma, quem criou o projeto.
11. A média do squad não muda: aparece com 3 ou mais respostas.
12. As telas funcionam em 390 px e por teclado.

## Design

Sem área nova: `/nova-senha` repete a composição de `/entrar`, e o deck reservado usa o banner e o quadro tracejado de Saúde do time.

## Contrato

- `POST /api/me/password` `{ newPassword }`: 200; 400 igual à provisória; 401 sem sessão; 409 se a senha já é da pessoa.
- `PATCH /api/me`: `currentPassword` obrigatória para trocar e-mail ou senha (403).
- `POST /api/auth/login`: `{ next: '/nova-senha', provisional: true }` com senha provisória; 429 com `Retry-After` acima do limite.
- Banco: `User.managedLogin`, `User.passwordProvisional`, `User.passwordChangedAt`, tabelas `RevokedSession` e `Throttle`. Nada é removido.
- Publicação: `scripts/senhas-provisorias.mjs` roda uma vez depois do `prisma db push`. Esvazia `User.accessPassword` e marca como provisória a senha de quem ainda usa a recebida.

## Decisões

- 26/12/2026: só a pessoa e a liderança direta veem a saúde (Gabriel).
- 26/12/2026: sem liderança definida, vê quem criou o projeto (PM, a confirmar no PR).
- 26/12/2026: limite por conta e endereço juntos para o caso comum, com limites maiores só por endereço e só por conta (PM).
