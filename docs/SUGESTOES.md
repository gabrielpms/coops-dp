# Sugestões

Ideias do PM para a Coops, à espera da decisão do Gabriel. O que ele aceita vira uma pasta em `docs/iniciativas/`; o que recusa vai para o fim, com o motivo.

## Em aberto

| # | Sugestão | Para quem | Problema | Tamanho | Evidência |
|---|---|---|---|---|---|
| 1 | **Recuperar senha** | Todos | Quem esquece a senha perde o acesso à conta. Depende do envio real de e-mails, que também destrava os convites. | Médio | README, "Decisões e pendências"; `lib/mail.ts` só escreve no log |
| 2 | **Comentário do manager e "Enviar autoavaliação" em Skills** | Manager e IC | A autoavaliação não tem um momento de entrega nem a devolutiva do manager, que é a conversa que ela deveria abrir. | Médio | `docs/DE-PARA.md`, tela 13 |
| 3 | **Atualizar os testes de fluxo** | Time | 7 dos 10 fluxos de `e2e/` param no começo, na `main`, porque ficaram para trás: 5 deles cadastram uma pessoa sem a senha, que hoje é obrigatória. O QA perde a rede de proteção contra regressão. | Pequeno | Execução de 26/12/2026: só `landing-flow`, `marco1-flow` e `segmento-livre` passam |

O PM começaria pela 3: é pequena e deixa todas as próximas entregas mais seguras.

## Recusadas

Nenhuma por enquanto.
