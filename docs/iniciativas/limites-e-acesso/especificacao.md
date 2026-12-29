# Limites de uso e avisos de acesso

Status: pronto para merge
Pedido em: 29/12/2026 · Branch: claude/project-thread-rxdfhu · PR: https://github.com/gabrielpms/coops-dp/pull/191

Primeira parte de "Segurança e privacidade antes do beta", da fila do PM. A segunda, com termos e dados da pessoa, tem especificação própria.

## Problema e objetivo

Com gente de fora no beta, a plataforma precisa de limites claros para o que custa dinheiro ou espaço, e a pessoa precisa saber quando mexem no acesso dela.

- **Como saber que deu certo:** nenhum uso normal esbarra nos limites. O sinal é alguém contar que recebeu a mensagem de espera.

## O que entra

| Onde | Regra |
|---|---|
| Análise pela chave de quem é dono do projeto | Uma aberta por iniciativa; 20 novas e 200 passos por projeto em 24 h. A análise no Claude de cada pessoa não muda. |
| Importação do Figma | 60 por projeto em 24 h. O deck do token orienta qual conta usar. |
| Arquivos da mesa | 200 pedidos de envio por pessoa em 24 h. Envio não concluído some depois de 24 h. |
| Registro de aplicativo do MCP | 100 por endereço de rede por hora. |
| Convites | A lista de convidados chega só a managers. |
| Feedback | Quando a própria pessoa registra, a carta diz "Registrado por…" antes do autor. |
| Senha provisória nova | A pessoa recebe uma novidade, com o nome de quem criou. |
| Toda resposta do site | Cabeçalhos de proteção: a Coops não abre dentro de outro site. |
| Dependências | Next, Vite e PostCSS atualizados. |

Acima do limite, a mensagem diz o motivo e quanto falta esperar.

## O que fica de fora

- Prisma 8: é uma troca de versão maior, com teste próprio.
- Papel por projeto: espera o discovery da mentoria.

## Critérios de aceite

1. Pedidos ao mesmo tempo não passam dos limites nem criam duas análises na mesma iniciativa.
2. Uma análise que falhou não é retomada com outra aberta.
3. O IC não recebe a lista de convidados em página nem na API; o total de pessoas não muda.
4. Com autor longo, a carta do feedback ainda mostra quem registrou, em 1280 px e 390 px.
5. A novidade da senha não traz a senha, e uma falha nela não impede a troca.
6. Com o armazenamento fora do ar, a limpeza não impede o envio novo.
7. Login, conexão do Claude, landing e anexos funcionam com os cabeçalhos.

## Contrato

- 429 com `Retry-After`; no registro de aplicativo, no formato de erro do OAuth (`temporarily_unavailable`).
- `POST /api/initiatives/[id]/analysis`: 201 nova, 200 a que já está aberta.
- Tipo novo `ACESSO` em `Notification.type`. Não muda o banco.

## Decisões

- 29/12/2026: os números dos limites são do PM, folgados para o uso normal, e ficam em `lib/throttle.ts`.
