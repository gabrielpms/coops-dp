# Convites por link e gestão de contas

Status: pronto para merge
Pedido em: 26/12/2026 · Branch: claude/project-thread-180ijs · PR: https://github.com/gabrielpms/coops-dp/pull/166

## Pedido

O Gabriel escolheu, na revisão do back-end, melhorar primeiro contas e convites.

## Problema e objetivo

Convites não chegam por e-mail (o envio ainda não existe), e quem já tem conta não consegue entrar em um projeto. O manager passa a ter um link para enviar por onde preferir. E, como uma conta pode servir a mais de um projeto, fica definido o que cada projeto pode mudar nela.

## O que entra

- Cada convite pendente tem um link, que o manager copia em Administração › Usuários.
- Quem abre o link cria a conta já no projeto, com o e-mail e o papel do convite.
- Quem já tem conta com aquele e-mail abre o link e confirma a entrada.
- O manager continua gerindo as contas que o projeto criou. Conta que a própria pessoa criou mantém e-mail e senha com ela. Conta usada em outro projeto só tem a carta editada (nome, cargo e squad).
- O destino depois do login é sempre uma página da Coops.

## O que fica de fora

- Envio por e-mail: espera a escolha do serviço.
- Papel por projeto: hoje o papel é da conta. Por isso, quem já está em um projeto só aceita convite com o mesmo papel.

## Critérios de aceite

1. Dado um projeto com convite pendente, quando o manager abre a pessoa em Usuários, então vê e copia o link.
2. Dado o link, quando a pessoa sem conta o abre, então vê o projeto, quem convidou e o papel; o e-mail vem preenchido e fixo; ao criar a conta, cai no hub com o projeto.
3. Dado um e-mail convidado, quando alguém se cadastra em `/cadastro` sem o link, então a conta é criada sem projeto, e o link continua valendo para ela.
4. Dada uma conta sem projeto e com o e-mail do convite, quando abre o link e confirma, então entra no projeto com o papel do convite. "Agora não" não muda nada.
5. Dada uma conta com outro e-mail, quando abre o link, então vê para quem é o convite e pode sair da conta.
6. Dado um link usado, cancelado, alterado ou de pessoa removida, quando é aberto, então aparece "Este convite não vale mais".
7. Dada uma conta que já está em um projeto, quando aceita convite com papel diferente, então recebe a explicação e nada muda.
8. Dada uma conta usada em outro projeto, quando o manager tenta mudar e-mail, senha, papel ou bloqueio, então a tela não oferece e a API responde 403; nome, cargo e squad mudam só neste projeto.
9. Dada uma conta criada pela própria pessoa e só deste projeto, então o manager muda papel e bloqueio, mas não e-mail e senha.
10. Dada uma pessoa cadastrada pelo manager com senha, então nada muda no que ele já fazia.
11. IC não recebe links de convite em nenhuma resposta da API.
12. As telas funcionam em 390 px e por teclado.

13. Dada uma conta cuja senha foi criada por um manager, quando a pessoa aceita convite de outro projeto, então cria uma senha nova antes de entrar.
14. Dada uma conta criada pela própria pessoa, quando o manager a exclui do projeto, então ela só sai do projeto e pode voltar por um link novo.
15. Dada uma troca de senha, então as outras sessões abertas daquela conta caem e a atual continua.

## Design

Sem área nova: o convite reaproveita o cadastro e a composição da tela de entrada; o link fica na primeira carta do deck de usuário.

## Contrato

- `POST /api/auth/signup`: campo opcional `invite` (código). 409 se não vale mais, 400 se o e-mail não é o do convite.
- `POST /api/invites/accept` `{ code, newPassword? }`: 200 `{ next }`; 401 sem sessão; 403 outro e-mail; 409 convite inválido, já no projeto ou papel diferente.
- `PATCH /api/projects/:id/users/:userId`: 403 com a explicação quando a conta não pode ser mudada por ali.
- Banco: nenhuma mudança. O código do convite é derivado do id com o segredo do servidor.

## Decisões

- 26/12/2026: link em vez de e-mail, porque não depende de serviço externo (Gabriel).
- 26/12/2026: sem coluna nova, para o deploy não depender do banco (PM).
