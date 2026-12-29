# Testes a cada pull request

Status: teste
Pedido em: 29/12/2026 (fila de atividades) · Branch: claude/project-thread-flxdi4 · PR: a abrir

## Pedido

Primeira atividade da fila em `docs/ATIVIDADES.md`, "Rodar os testes a cada pull request". O Gabriel liberou a fila em 26/12/2026.

## Problema e objetivo

O merge na `main` publica a plataforma. Hoje os testes só rodam se quem fez a mudança lembrar, e o Gabriel aprova sem ter como ver se rodaram.

- **Necessidade:** aprovar uma mudança sabendo que ela não quebrou o que já funcionava.
- **Objetivo:** todo pull request para a `main` mostra, sem ninguém pedir, se passou.
- **Como saber que deu certo:** nenhum pull request chega à aprovação sem o resultado, e uma quebra aparece antes do merge.
- **Estratégia:** usar no GitHub os mesmos comandos de quem desenvolve, sem serviço novo nem segredo.

## O que entra

- `.github/workflows/testes.yml`, em todo pull request para a `main`: tipos, testes de unidade e build em um quadro; os roteiros de `e2e/`, divididos em três máquinas, em outros três.
- `node e2e/rodar.mjs` aceita `PARTE=1/3` e, no GitHub, mostra o fim da saída do roteiro que falhou.

## O que fica de fora

- **Impedir o merge quando algo falha.** É uma regra nas configurações do repositório, que muda como o Gabriel faz o merge. Por enquanto o GitHub avisa e não bloqueia.
- **Rodar de novo depois do merge.** O pull request já é testado junto com a `main` do momento da rodada.

## Riscos e próximos passos

| O que pode dar errado | Sinal que avisa cedo | O que faríamos |
|---|---|---|
| Um roteiro oscila e o vermelho passa a ser ignorado | A mesma mudança falha e passa ao repetir | Corrigir a espera do roteiro, nunca repetir até passar |
| A espera fica longa com mais roteiros | Rodada acima de 10 minutos | Aumentar o número de partes |
| Vazamento, porque o repositório é público | Alguém incluir um segredo no fluxo | O fluxo só lê o código e usa valores de teste; manter `pull_request`, nunca `pull_request_target` |

## Critérios de aceite

1. Um pull request para a `main` inicia o fluxo sozinho, e com a plataforma sã os quatro quadros passam.
2. Um erro de tipo, um teste de unidade quebrado e um roteiro quebrado deixam, cada um, o quadro correspondente vermelho e dizem o que falhou.
3. O fluxo não usa segredos, só tem permissão de leitura do código, e o único banco que toca é o criado na própria máquina.
4. As três partes, somadas, rodam todos os roteiros de `e2e/`, cada um uma vez.
5. Nada muda na plataforma (`app/`, `components/`, `lib/`, `prisma/`, `styles/`).

## Decisões

- 29/12/2026 (PM): sem designer nem devs, porque nada muda na plataforma. O PM escreve o fluxo e o QA confere.
