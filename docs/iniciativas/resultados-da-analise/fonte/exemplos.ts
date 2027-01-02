// Pareceres de exemplo do protótipo, no formato de `Resultados` (lib/agent/schemas.ts). Textos e números fictícios.
// As telas são desenhos em SVG no lugar das imagens do material.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck: dados de exemplo, sem uso no app
import type { Resultados } from '@/lib/agent/schemas';
import type { TelaDoMaterial } from './AnaliseClient';
import type { Reanalise } from './reanalise';

/* ============================================================
   PARECERES DE EXEMPLO, no formato de `Resultados` (lib/agent/schemas.ts).
   O protótipo pode copiar este bloco inteiro. Textos e números são fictícios.
   ============================================================ */
const CHEIO = {
  rotear: {
    tipoMaterial: 'Fluxo de abertura de conta, 4 telas de celular em alta fidelidade',
    frentes: ['heuristica', 'metricas', 'estrategia'],
    coreAction: 'Enviar o pedido de abertura de conta completo, com dados, documento e selfie.',
    suposicoes: [
      'O fluxo é para pessoa física. Não há menção a conta PJ nem a menores de idade no material.',
      'As quatro telas seguem a ordem dos arquivos, e não existe etapa entre o documento e a análise.',
      'A análise do cadastro acontece fora do aplicativo e pode levar mais de um dia.',
      'Quem chega à Tela 1 já baixou o aplicativo e ainda não é cliente.',
    ],
    justificativa: 'Há telas suficientes para as três frentes.',
  },
  heuristica: {
    score: 54,
    resumo: 'O fluxo tem boa hierarquia visual e uma ação principal clara em cada tela, mas concentra o esforço em um único ponto. A Tela 2 pede 14 informações de uma vez, sem dizer por que cada uma é necessária nem quanto falta. Quem passa por ela encontra orientação insuficiente na hora da foto e, no fim, uma espera sem prazo. Os três problemas estão no caminho da core action.',
    achados: [
      { tela: 'Tela 2', titulo: 'Catorze campos obrigatórios em uma tela só', severidade: 'CRITICO', principio: 'Design estético e minimalista', descricao: 'A tela reúne dados pessoais, endereço, renda e profissão em uma única rolagem. Não há divisão por assunto nem indicação de progresso, e o botão “Continuar” só aparece no fim. A pessoa descobre o tamanho da tarefa depois de começar, e quem para no meio não sabe se o que digitou foi guardado.', recomendacao: 'Dividir em três etapas curtas: quem é você, onde mora e trabalho e renda. Mostrar o progresso (“Etapa 1 de 3”) e salvar a cada etapa. Preencher rua, bairro e cidade a partir do CEP.' },
      { tela: 'Tela 2', titulo: 'O erro só aparece depois de tocar em “Continuar”', severidade: 'ALTO', principio: 'Prevenção de erros', descricao: 'CPF, data de nascimento e CEP são validados todos juntos no envio. A mensagem fica no topo da tela, longe do campo errado, e a pessoa precisa rolar para descobrir o que corrigir.', recomendacao: 'Validar cada campo quando a pessoa sai dele, com a mensagem logo abaixo e em linguagem simples: “Confira o CPF: faltam 2 números”.' },
      { tela: 'Tela 3', titulo: 'A câmera abre sem dizer como tirar uma boa foto', severidade: 'ALTO', principio: 'Ajuda e documentação', descricao: 'O quadro da câmera não explica se o documento deve estar fora da capa, qual lado vem primeiro ou o que fazer com reflexo. Uma foto ruim só é recusada depois, na análise, quando a pessoa já saiu do aplicativo.', recomendacao: 'Mostrar três orientações curtas antes de abrir a câmera e avisar na hora quando a foto ficar escura, cortada ou com reflexo.' },
      { tela: 'Tela 4', titulo: 'A espera não tem prazo nem próximo passo', severidade: 'ALTO', principio: 'Visibilidade do status do sistema', descricao: 'A tela diz “Estamos analisando seus dados” e oferece só o botão “Entendi”. Não informa quanto demora, por onde a resposta chega nem o que fazer se faltar alguma coisa. Quem fecha o aplicativo aqui não tem motivo para voltar.', recomendacao: 'Informar o prazo combinado com a operação, o canal da resposta e uma ação possível durante a espera, como escolher o apelido da conta ou ativar os avisos.' },
      { tela: 'Tela 2', titulo: 'Renda e profissão são pedidas sem explicar o motivo', severidade: 'MEDIO', principio: 'Correspondência com o mundo real', descricao: 'São os campos mais sensíveis da tela e aparecem com o mesmo peso de “Nome completo”. Sem uma explicação, parecem uma avaliação de crédito que a pessoa não pediu.', recomendacao: 'Incluir uma linha de apoio com o motivo do pedido e mover os dois campos para a última etapa.' },
      { tela: 'Tela 3', titulo: 'Documento e selfie parecem uma única tarefa', severidade: 'MEDIO', principio: 'Reconhecimento em vez de memorização', descricao: 'Os dois pedidos dividem a mesma tela, e a selfie só se revela quando a foto do documento termina. Quem achou que tinha acabado volta a encontrar mais um passo.', recomendacao: 'Mostrar desde o início as duas tarefas, com o estado de cada uma: a fazer, feita ou refazer.' },
      { tela: 'Tela 1', titulo: 'A entrada não avisa o que será preciso ter em mãos', severidade: 'MEDIO', principio: 'Visibilidade do status do sistema', descricao: 'A Tela 1 promete uma conta “em poucos minutos”, mas não menciona documento, selfie nem comprovante de renda. A surpresa aparece duas telas depois.', recomendacao: 'Listar antes do botão o que a pessoa vai precisar e uma estimativa honesta de tempo.' },
      { tela: 'Tela 1', titulo: 'O link “Já tenho conta” tem contraste baixo', severidade: 'BAIXO', principio: 'Acessibilidade', descricao: 'O texto cinza sobre fundo claro fica difícil de ler sob luz forte, e a área de toque é menor que 44 px.', recomendacao: 'Escurecer o texto e aumentar a área de toque.' },
      { tela: 'Telas 2 e 3', titulo: 'O botão principal muda de nome entre as etapas', severidade: 'BAIXO', principio: 'Consistência e padrões', descricao: 'A mesma ação aparece como “Continuar” na Tela 2 e “Avançar” na Tela 3.', recomendacao: 'Usar “Continuar” em todo o fluxo e reservar “Enviar” para o último passo.' },
    ],
    funciona: ['Cada tela tem uma única ação principal, sempre no mesmo lugar.', 'O teclado certo abre para cada campo: números em CPF e CEP, texto em nome.', 'A linguagem da Tela 1 é direta e sem termos de banco.'],
    perguntas: ['Quais dos 14 campos são exigidos por regra e quais podem ser pedidos depois?', 'Qual é o prazo real da análise do cadastro hoje?', 'O que acontece com quem tem a foto recusada? Recomeça do zero?', 'Existe alguma forma de retomar um cadastro parado?'],
  },
  metricas: {
    coreAction: 'Enviar o pedido de abertura de conta completo, com dados, documento e selfie.', confirmada: false,
    pontos: [
      { tela: 'Tela 1', camada: 'NEGOCIO', evento: 'abertura_iniciada', porque: 'É a base de toda a conversão do fluxo. Sem ela não dá para saber quantas pessoas tentaram.', pergunta: 'Quantas pessoas que abrem o aplicativo decidem começar?', gatilho: 'Toque em “Abrir minha conta”', atributos: 'origem, versao_app, sistema', metrica: 'Início da abertura: inícios divididos por pessoas que viram a Tela 1' },
      { tela: 'Tela 3', camada: 'NEGOCIO', evento: 'abertura_enviada', porque: 'É a core action. Mostra quantas pessoas chegam ao fim do que depende delas.', pergunta: 'Quantas pessoas terminam o pedido?', gatilho: 'Selfie aceita e pedido enviado', atributos: 'duracao_total, tentativas_foto', metrica: 'Conclusão da abertura: envios divididos por inícios' },
      { tela: 'Tela 4', camada: 'NEGOCIO', evento: 'conta_aprovada', porque: 'Separa o que o fluxo perde do que a análise recusa. Hoje os dois viram o mesmo número.', pergunta: 'Dos pedidos enviados, quantos viram conta?', gatilho: 'Resposta da análise do cadastro', atributos: 'motivo_recusa, tempo_analise', metrica: 'Aprovação: contas aprovadas divididas por pedidos enviados' },
      { tela: 'Tela 2', camada: 'PRODUTO', evento: 'dados_visualizados', porque: 'Marca a entrada na tela de maior esforço.', pergunta: 'Quantas pessoas chegam ao formulário?', gatilho: 'Tela 2 visível', atributos: 'origem', metrica: 'Chegada ao formulário' },
      { tela: 'Tela 2', camada: 'PRODUTO', evento: 'campo_preenchido', porque: 'Mostra em que campo as pessoas param, e não só que pararam.', pergunta: 'Qual é o último campo preenchido por quem desiste?', gatilho: 'Saída de um campo válido', atributos: 'nome_campo, ordem, tempo_no_campo', metrica: 'Abandono por campo' },
      { tela: 'Tela 2', camada: 'PRODUTO', evento: 'dados_concluidos', porque: 'Permite comparar o formulário atual com a versão dividida em etapas.', pergunta: 'Quantas pessoas passam do formulário?', gatilho: 'Avanço para a Tela 3', atributos: 'duracao, erros', metrica: 'Conclusão do formulário' },
      { tela: 'Tela 3', camada: 'PRODUTO', evento: 'documento_capturado', porque: 'Separa a foto do documento da selfie.', pergunta: 'Em qual das duas fotos as pessoas param?', gatilho: 'Foto do documento confirmada', atributos: 'tipo_documento, tentativa', metrica: 'Conclusão da captura' },
      { tela: 'Tela 4', camada: 'PRODUTO', evento: 'retorno_apos_analise', porque: 'Diz se a espera afasta as pessoas.', pergunta: 'Quantas pessoas voltam depois da resposta?', gatilho: 'Abertura do aplicativo depois da resposta', atributos: 'canal_aviso, horas_desde_envio', metrica: 'Retorno em 7 dias' },
      { tela: 'Tela 2', camada: 'EXPERIENCIA', evento: 'erro_campo', porque: 'Revela quais regras de preenchimento não estão claras.', pergunta: 'Que campos mais geram erro?', gatilho: 'Mensagem de erro exibida', atributos: 'nome_campo, tipo_erro', metrica: 'Erros por cadastro' },
      { tela: 'Tela 2', camada: 'EXPERIENCIA', evento: 'apoio_consultado', porque: 'Indica dúvida sobre por que um dado é pedido.', pergunta: 'Que dado gera mais desconfiança?', gatilho: 'Toque na explicação de um campo', atributos: 'nome_campo', metrica: 'Consultas por campo' },
      { tela: 'Tela 3', camada: 'EXPERIENCIA', evento: 'foto_refeita', porque: 'Mede o esforço da captura antes da recusa.', pergunta: 'Quantas tentativas são necessárias?', gatilho: 'Toque em “Tirar outra”', atributos: 'motivo, tentativa', metrica: 'Tentativas por foto' },
      { tela: 'Tela 4', camada: 'EXPERIENCIA', evento: 'ajuda_na_espera', porque: 'Mostra a ansiedade que a falta de prazo gera.', pergunta: 'Quantas pessoas procuram ajuda enquanto esperam?', gatilho: 'Abertura do atendimento com pedido em análise', atributos: 'horas_desde_envio', metrica: 'Contatos por 100 pedidos' },
    ],
    lacunas: ['Não há tela para cadastro recusado, então o motivo da recusa não pode ser medido.', 'Não há tela de retomada para quem parou no meio.', 'Falta o estado de foto recusada na Tela 3.'],
  },
  estrategia: {
    score: 61,
    problema: { veredito: 'PARCIAL', justificativa: 'O material descreve o sintoma, “muita gente abandona”, e propõe um visual novo para o mesmo caminho. Falta dizer quem abandona, em que ponto e por quê. Sem isso, a equipe corre o risco de melhorar a aparência de um fluxo cuja dificuldade está na quantidade de pedidos, e não na forma deles.' },
    gaps: [
      { tela: '', titulo: 'O abandono não tem número nem ponto de queda', severidade: 'ALTO', descricao: 'A iniciativa quer reduzir o abandono, mas não informa quanto é hoje nem em que etapa acontece. Qualquer resultado depois do lançamento poderá ser lido como sucesso.', recomendacao: 'Levantar a conclusão atual por etapa antes de fechar o escopo e escolher uma meta com o time de dados: [CONFIRMAR conclusão atual].', fonte: 'Interpretação, sem trecho' },
      { tela: 'Tela 2', titulo: 'Tudo é pedido antes de a pessoa receber algum valor', severidade: 'ALTO', descricao: 'A conta só passa a servir para alguma coisa depois de 14 campos, duas fotos e uma espera. A proposta não considera abrir uma conta com limite baixo e completar o cadastro com o uso.', recomendacao: 'Decidir com Compliance o mínimo para abrir a conta e o que pode ficar para depois do primeiro uso.', fonte: 'Interpretação, sem trecho' },
      { tela: 'Tela 4', titulo: 'A recusa não foi desenhada', severidade: 'ALTO', descricao: 'O fluxo termina em “em análise”. Não há resposta para quem é recusado, nem para quem precisa reenviar um documento, e essas pessoas vão parar no atendimento.', recomendacao: 'Desenhar os três desfechos: aprovada, falta algo e recusada, com o que a pessoa pode fazer em cada um.', fonte: 'Interpretação, sem trecho' },
      { tela: 'Tela 1', titulo: 'A promessa não diferencia a Nimbo Pay', severidade: 'MEDIO', descricao: 'A entrada fala em conta “rápida e sem tarifa”, o que várias contas digitais também dizem. Nada ali explica por que escolher esta.', recomendacao: 'Testar uma promessa ligada ao que a Nimbo Pay faz de diferente para o público principal.', fonte: 'Interpretação, sem trecho' },
      { tela: '', titulo: 'Atendimento e Operações não aparecem no plano', severidade: 'MEDIO', descricao: 'O prazo da análise e as respostas de recusa dependem de áreas que não foram envolvidas.', recomendacao: 'Trazer as duas áreas para a próxima conversa, com uma pergunta só: que prazo conseguimos prometer?', fonte: 'Interpretação, sem trecho' },
      { tela: '', titulo: 'Não há plano para quem já parou no meio', severidade: 'BAIXO', descricao: 'A iniciativa olha só para os novos cadastros. Quem desistiu nas últimas semanas já demonstrou interesse e fica sem nenhum convite para voltar.', recomendacao: 'Avaliar um convite de retomada depois que a divisão em etapas estiver no ar.', fonte: 'Interpretação, sem trecho' },
    ],
    cenarios: [
      { titulo: 'O formulário fica mais bonito e o abandono não muda', plausibilidade: 'PROVAVEL', sinalAlerta: 'A conclusão do formulário continua igual duas semanas depois do lançamento.', mitigacao: 'Testar a divisão em etapas com poucas pessoas antes de refazer o visual.' },
      { titulo: 'Menos campos aumentam as recusas na análise', plausibilidade: 'PLAUSIVEL', sinalAlerta: 'A aprovação cai enquanto os envios sobem.', mitigacao: 'Acompanhar envio e aprovação juntos e combinar com Compliance um limite para voltar atrás.' },
      { titulo: 'O prazo prometido não é cumprido', plausibilidade: 'PLAUSIVEL', sinalAlerta: 'Aumentam os contatos com pedido em análise.', mitigacao: 'Prometer o prazo que a operação cumpre hoje, e não o desejado.' },
      { titulo: 'Uma mudança de regra pede novos dados no meio do projeto', plausibilidade: 'POSSIVEL', sinalAlerta: 'Compliance adia a validação da lista de campos.', mitigacao: 'Tratar cada etapa como uma peça que pode receber campos sem redesenhar o fluxo.' },
    ],
    horizontes: { h1: 'Dividir o formulário em etapas, orientar a foto e informar o prazo da análise.', h2: 'Abrir a conta com o mínimo de dados e completar o cadastro conforme o uso.', h3: 'Reaproveitar dados que a pessoa já autorizou a compartilhar, para quase eliminar o preenchimento.' },
    dicas: { quick: ['Escrever o motivo do pedido ao lado de renda e profissão.', 'Trocar “Estamos analisando” por uma frase com prazo.', 'Listar na Tela 1 o que é preciso ter em mãos.'], estruturantes: ['Combinar com Compliance a lista mínima de campos.', 'Criar uma visão única da conversão, do início à conta aprovada.'] },
    provocacoes: ['Se a pessoa só pudesse responder a três perguntas, quais seriam?', 'Estamos reduzindo o abandono ou só mudando o lugar onde ele acontece?', 'O que a pessoa consegue fazer com a conta no primeiro minuto?', 'Quem ganha com cada campo: a pessoa, a Nimbo Pay ou ninguém?', 'E se a espera fosse a melhor parte do fluxo?'],
    funciona: ['O problema importa para o negócio e para quem abre a conta.', 'O fluxo é curto em número de telas, o que facilita testar mudanças.'],
    leituras: 'A análise partiu do contexto da mesa e das quatro telas. O material de apoio do método foi consultado para os gaps de problema e de evolução, e os trechos não foram copiados neste exemplo.',
  },
  consolidar: {
    resumo: 'A abertura de conta tem boa base visual, mas pede demais de uma só vez. O maior obstáculo está na Tela 2, com 14 campos obrigatórios e erros que só aparecem no fim. Depois dela, a foto do documento não tem orientação e a espera não tem prazo. Como o abandono ainda não é medido por etapa, a equipe não conseguirá provar o efeito das mudanças. A prioridade é aliviar a Tela 2 e, ao mesmo tempo, começar a medir.',
    scoreUsabilidade: 54, scoreEstrategico: 61,
    coreAction: 'Enviar o pedido de abertura de conta completo, com dados, documento e selfie.',
    maiorRisco: 'Refazer o visual e manter o esforço: se os 14 campos continuarem em uma tela só, o abandono tende a ficar igual, e a falta de medição vai esconder isso.',
    recomendacao: 'Dividir a Tela 2 em três etapas curtas, com progresso e salvamento, e colocar no ar a medição por etapa antes do lançamento, para comparar o antes e o depois.',
    prioridades: [
      { item: 'Dividir o formulário da Tela 2 em três etapas curtas, com progresso visível, salvamento automático e endereço preenchido pelo CEP.', tipo: 'CORRECAO', frentes: ['heuristica', 'metricas', 'estrategia'], impacto: 'ALTO', esforco: 'MEDIO', tela: 'Tela 2' },
      { item: 'Medir a conclusão por etapa antes de lançar, para saber onde as pessoas param hoje e comparar com a nova versão.', tipo: 'LACUNA', frentes: ['metricas', 'estrategia'], impacto: 'ALTO', esforco: 'BAIXO', tela: '' },
      { item: 'Decidir com Compliance quais dados são obrigatórios para abrir a conta e quais podem ser pedidos depois do primeiro uso.', tipo: 'DECISAO', frentes: ['heuristica', 'estrategia'], impacto: 'ALTO', esforco: 'MEDIO', tela: 'Tela 2' },
      { item: 'Informar o prazo da análise, o canal da resposta e o que a pessoa pode fazer enquanto espera.', tipo: 'CORRECAO', frentes: ['heuristica', 'metricas'], impacto: 'ALTO', esforco: 'BAIXO', tela: 'Tela 4' },
      { item: 'Orientar a foto do documento antes de abrir a câmera e avisar na hora quando ela não servir.', tipo: 'CORRECAO', frentes: ['heuristica', 'metricas'], impacto: 'MEDIO', esforco: 'MEDIO', tela: 'Tela 3' },
      { item: 'Desenhar os desfechos que faltam: pedido recusado, documento para reenviar e cadastro retomado.', tipo: 'LACUNA', frentes: ['metricas', 'estrategia'], impacto: 'MEDIO', esforco: 'ALTO', tela: 'Tela 4' },
      { item: 'Avisar na Tela 1 o que é preciso ter em mãos e quanto tempo leva.', tipo: 'CORRECAO', frentes: ['heuristica'], impacto: 'MEDIO', esforco: 'BAIXO', tela: 'Tela 1' },
    ],
    proximosPassos: [
      { acao: 'Desenhar a Tela 2 em três etapas e testar com 5 pessoas.', dono: 'DESIGN' },
      { acao: 'Levantar a conclusão atual por etapa: [CONFIRMAR com Dados].', dono: 'DADOS' },
      { acao: 'Validar a lista mínima de campos para abrir a conta.', dono: 'COMPLIANCE' },
      { acao: 'Combinar o prazo da análise que pode ser prometido na Tela 4.', dono: 'ATENDIMENTO' },
      { acao: 'Incluir os eventos do formulário na próxima versão do aplicativo.', dono: 'ENGENHARIA' },
    ],
    momento: 2, motivoMomento: 'O problema está descrito, mas falta entender onde as pessoas param.', ferramentas: ['pesquisa', 'jornada', 'metricas', 'mercado'],
  },
};
const SEM_TELAS = {
  rotear: { tipoMaterial: 'Contexto escrito, sem telas', frentes: ['estrategia'], coreAction: 'Enviar o pedido de abertura de conta completo.', suposicoes: ['A iniciativa ainda está na fase de proposta e não tem telas desenhadas.', 'O público principal é a pessoa física que ainda não é cliente.'], justificativa: 'Sem telas, só a leitura estratégica se aplica.' },
  estrategia: {
    score: 48,
    problema: { veredito: 'PARCIAL', justificativa: 'A proposta parte de uma percepção, “o cadastro é longo”, e vai direto para a solução. Falta mostrar quem desiste, em que momento e o que já foi tentado. O problema é plausível, mas ainda não foi comprovado.' },
    gaps: [
      { tela: '', titulo: 'O problema ainda é uma percepção, e não um dado', severidade: 'CRITICO', descricao: 'O contexto cita reclamações, mas não diz quantas pessoas começam, quantas terminam nem onde param. Sem isso, a equipe pode resolver a etapa errada.', recomendacao: 'Levantar a conclusão por etapa do fluxo atual e ouvir pessoas que desistiram antes de desenhar: [CONFIRMAR conclusão atual].', fonte: 'Interpretação, sem trecho' },
      { tela: '', titulo: 'O mínimo para abrir a conta não foi definido', severidade: 'ALTO', descricao: 'A proposta quer “menos campos”, mas não separa o que a regra exige do que é costume da empresa.', recomendacao: 'Classificar cada dado em obrigatório, adiável ou dispensável, com Compliance na mesma conversa.', fonte: 'Interpretação, sem trecho' },
      { tela: '', titulo: 'Nada é dito sobre quem for recusado', severidade: 'ALTO', descricao: 'O contexto descreve só o caminho em que tudo dá certo. Recusa e reenvio de documento ficam para o atendimento resolver.', recomendacao: 'Incluir os três desfechos no escopo: aprovada, falta algo e recusada.', fonte: 'Interpretação, sem trecho' },
      { tela: '', titulo: 'A meta não permite saber se funcionou', severidade: 'MEDIO', descricao: '“Melhorar a abertura de conta” não tem número, prazo nem ponto de partida.', recomendacao: 'Escolher uma métrica principal e uma de proteção, como conclusão e aprovação.', fonte: 'Interpretação, sem trecho' },
    ],
    cenarios: [
      { titulo: 'A equipe desenha rápido e descobre tarde que um dado era obrigatório', plausibilidade: 'PROVAVEL', sinalAlerta: 'Compliance só vê o fluxo na revisão final.', mitigacao: 'Validar a lista de dados antes da primeira tela.' },
      { titulo: 'O abandono está na análise, e não no cadastro', plausibilidade: 'PLAUSIVEL', sinalAlerta: 'Muitos pedidos enviados e poucas contas ativas.', mitigacao: 'Medir envio e aprovação em separado.' },
    ],
    horizontes: { h1: 'Medir o fluxo atual e fechar a lista mínima de dados.', h2: 'Abrir a conta com menos dados e completar com o uso.', h3: 'Reaproveitar dados que a pessoa já autorizou a compartilhar.' },
    dicas: { quick: ['Conversar com 5 pessoas que desistiram nesta semana.', 'Fazer o cadastro atual do início ao fim, cronometrando.'], estruturantes: ['Criar uma visão única da conversão, do início à conta aprovada.'] },
    provocacoes: ['O que nos faz acreditar que o problema é o tamanho do cadastro?', 'Se a pessoa só pudesse responder a três perguntas, quais seriam?', 'Quem já tentou resolver isso aqui dentro, e o que aprendeu?'],
    funciona: ['O problema importa para o negócio e para quem abre a conta.'],
    leituras: 'A análise partiu só do contexto escrito na mesa.',
  },
  consolidar: {
    resumo: 'A proposta aponta um problema real, mas ainda sem prova. Antes de desenhar, a equipe precisa saber onde as pessoas param e quais dados são mesmo obrigatórios. Não havia telas para avaliar, então usabilidade e métricas ficaram de fora deste parecer.',
    scoreUsabilidade: null, scoreEstrategico: 48, coreAction: 'Enviar o pedido de abertura de conta completo.',
    maiorRisco: 'Desenhar a solução da etapa errada: hoje ninguém sabe se as pessoas desistem no cadastro, na foto ou na espera.',
    recomendacao: 'Medir o fluxo atual e ouvir quem desistiu antes de abrir o arquivo de design. Com isso em mãos, fechar com Compliance o mínimo para abrir a conta.',
    prioridades: [
      { item: 'Descobrir em que etapa as pessoas desistem hoje, com os dados do fluxo atual e 5 conversas com quem não terminou.', tipo: 'LACUNA', frentes: ['estrategia'], impacto: 'ALTO', esforco: 'BAIXO', tela: '' },
      { item: 'Decidir com Compliance quais dados são obrigatórios, quais podem esperar e quais podem sair.', tipo: 'DECISAO', frentes: ['estrategia'], impacto: 'ALTO', esforco: 'MEDIO', tela: '' },
      { item: 'Incluir no escopo a recusa, o reenvio de documento e a retomada do cadastro.', tipo: 'LACUNA', frentes: ['estrategia'], impacto: 'MEDIO', esforco: 'MEDIO', tela: '' },
      { item: 'Escolher uma métrica principal e uma de proteção, com o valor de hoje.', tipo: 'DECISAO', frentes: ['estrategia'], impacto: 'MEDIO', esforco: 'BAIXO', tela: 'Sem tela' },
    ],
    proximosPassos: [
      { acao: 'Pedir a Dados a conclusão por etapa do fluxo atual.', dono: 'DADOS' },
      { acao: 'Marcar 5 conversas com pessoas que desistiram.', dono: 'DESIGN' },
      { acao: 'Listar os dados pedidos hoje e revisar com Compliance.', dono: 'PRODUTO' },
    ],
    momento: 1, motivoMomento: 'Ainda falta entender o desafio.', ferramentas: ['jtbd', 'dados', 'stakeholders', 'provocacao'],
  },
  skipped: { heuristica: 'SEM_TELAS', metricas: 'SEM_TELAS' },
};
/* O limite do critério 4: 10 prioridades (quatro delas perto de 400 caracteres), 15 achados, métricas desligadas
   e a imagem da Tela 3 removida da mesa. */
const LIMITE = (() => {
  const r = structuredClone(CHEIO), c = r.consolidar, h = r.heuristica;
  const mais = [
    'Vale para o aplicativo e para o site, e precisa considerar quem usa leitor de tela, quem está com conexão instável e quem volta depois de alguns dias. Combine antes com Engenharia o que dá para entregar em partes.',
    'Hoje ninguém sabe dizer se as pessoas desistem no formulário, na foto ou na espera, e cada área trabalha com um número diferente. Escolher uma única fonte evita discutir o dado no lugar do problema, e permite mostrar o resultado ao fim do ciclo.',
    'Leve exemplos dos três casos mais comuns de recusa e o texto que o Atendimento usa hoje. A conversa fica mais curta quando todos olham para o mesmo caso, e a decisão pode ser registrada na mesa no mesmo dia.',
    'O prazo precisa ser o que a operação cumpre hoje, e não o desejado. Se ele variar muito, informe uma faixa e avise quando o pedido passar do combinado, para a pessoa não precisar procurar ajuda.',
  ];
  c.prioridades = [
    ...c.prioridades.map((p, i) => ({ ...p, item: mais[i] ? `${p.item} ${mais[i]}` : p.item })),
    { item: 'Mostrar a mensagem de erro logo abaixo do campo, assim que a pessoa sair dele.', tipo: 'CORRECAO', frentes: ['heuristica'], impacto: 'ALTO', esforco: 'BAIXO', tela: 'Tela 2' },
    { item: 'Escolher uma promessa que diferencie a Nimbo Pay já na entrada.', tipo: 'DECISAO', frentes: ['estrategia'], impacto: 'BAIXO', esforco: 'MEDIO', tela: 'Tela 1' },
    { item: 'Usar o mesmo nome para o botão principal em todo o fluxo.', tipo: 'CORRECAO', frentes: ['heuristica'], impacto: 'BAIXO', esforco: 'BAIXO', tela: 'Telas 2 e 3' },
  ].map((p) => ({ ...p, frentes: p.frentes.filter((f) => f !== 'metricas') }));
  c.proximosPassos.push({ acao: 'Registrar na mesa a decisão sobre os dados obrigatórios.', dono: 'PRODUTO' });
  c.maiorRisco += ' ' + r.estrategia.problema.justificativa;
  const a = (tela, titulo, severidade, principio, descricao, recomendacao) => ({ tela, titulo, severidade, principio, descricao, recomendacao });
  h.achados = [...h.achados,
    a('Tela 2', 'O leitor de tela não anuncia quais campos são obrigatórios', 'ALTO', 'Acessibilidade', 'A obrigatoriedade aparece só como um asterisco colorido, que o leitor de tela não lê. Quem navega por voz descobre o que faltou apenas no erro.', 'Informar no nome de cada campo que ele é obrigatório, ou marcar só os opcionais.'),
    a('Tela 3', 'Não há saída para quem está sem o documento', 'ALTO', 'Controle e liberdade do usuário', 'A única ação é avançar. Quem não está com o documento em mãos precisa fechar o aplicativo e não sabe se volta ao mesmo ponto.', 'Oferecer “Continuar depois” e explicar que os dados já preenchidos ficam guardados.'),
    a('Tela 4', 'O botão “Entendi” não diz o que acontece depois', 'MEDIO', 'Correspondência com o mundo real', 'A pessoa toca sem saber se o aplicativo fecha, se volta ao início ou se algo continua.', 'Trocar por uma ação clara, como “Ativar avisos” ou “Ir para o início”.'),
    a('Tela 2', 'A data de nascimento abre o calendário no mês atual', 'MEDIO', 'Flexibilidade e eficiência de uso', 'Para chegar ao ano certo, a pessoa precisa voltar dezenas de meses.', 'Permitir digitar a data, com as barras preenchidas automaticamente.'),
    a('Tela 1', 'Não há contato de ajuda antes de começar', 'MEDIO', 'Ajuda e documentação', 'Quem tem uma dúvida sobre segurança ou tarifa não encontra a quem perguntar.', 'Incluir um acesso discreto à ajuda.'),
    a('Tela 4', 'A ilustração ocupa mais espaço que a informação', 'BAIXO', 'Design estético e minimalista', 'Em celulares pequenos, o texto principal fica perto do fim da tela.', 'Reduzir a ilustração e subir o texto.'),
  ].sort((x, y) => 'CAMB'.indexOf(x.severidade[0]) - 'CAMB'.indexOf(y.severidade[0]));
  delete r.metricas; r.skipped = { metricas: 'DESLIGADA' };
  return r;
})();
/* Só 1 prioridade (#b-minimo em opcoes.html). */
const MINIMO = (() => { const r = structuredClone(CHEIO); r.consolidar.prioridades = r.consolidar.prioridades.slice(0, 1); r.consolidar.proximosPassos = r.consolidar.proximosPassos.slice(0, 1); r.heuristica.achados = r.heuristica.achados.slice(0, 1); return r; })();
/* Os anexos na ordem em que foram numerados (hoje em AgentRun.input). Aqui, desenhados em SVG. */
const MATERIAL = [
  { arquivo: '01-boas-vindas.png', nome: 'Boas-vindas' }, { arquivo: '02-seus-dados.png', nome: 'Seus dados' },
  { arquivo: '03-documento.png', nome: 'Documento e selfie' }, { arquivo: '04-em-analise.png', nome: 'Em análise' },
];

/* ---------- telas do material ---------- */
const L = (x, y, w, h, f, r = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const T = (x, y, s, t, f = '#1b2330', w = 600) => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" font-weight="${w}" font-family="Schibsted Grotesk,sans-serif">${t}</text>`;
const BT = (t, y = 318) => L(14, y, 152, 26, '#1F5EFF', 13) + `<text x="90" y="${y + 17}" font-size="10" text-anchor="middle" fill="#fff" font-weight="700" font-family="Schibsted Grotesk,sans-serif">${t}</text>`;
const campo = (y, t, w = 152, x = 14) => T(x, y, 6.5, t, '#5b6675', 500) + `<rect x="${x}" y="${y + 3}" width="${w}" height="13" rx="3" fill="#F4F6FA" stroke="#C6CEDB" stroke-width=".8"/>`;
const SVG = [
  `<rect width="180" height="360" fill="#EAF0FF"/>${T(14, 30, 11, 'nimbo pay', '#1F5EFF', 800)}<circle cx="90" cy="118" r="52" fill="#CFDDFF"/><rect x="52" y="92" width="76" height="48" rx="7" fill="#1F5EFF"/><rect x="60" y="104" width="16" height="11" rx="2" fill="#FFD66B"/>${L(60, 124, 40, 4, '#fff')}${T(14, 206, 17, 'Sua conta em', '#1b2330', 800)}${T(14, 226, 17, 'poucos minutos', '#1b2330', 800)}${T(14, 246, 9, 'Rápida, digital e sem tarifa.', '#5b6675', 400)}${BT('Abrir minha conta', 292)}<text x="90" y="338" font-size="8.5" text-anchor="middle" fill="#A9B4C6" font-family="Schibsted Grotesk,sans-serif">Já tenho conta</text>`,
  `<rect width="180" height="360" fill="#fff"/>${T(14, 26, 14, 'Seus dados', '#1b2330', 800)}${['Nome completo', 'CPF'].map((t, i) => campo(42 + i * 24, t)).join('')}${campo(90, 'Nascimento', 72)}${campo(90, 'Celular', 72, 94)}${campo(114, 'E-mail')}${campo(138, 'Nome da mãe')}${campo(162, 'CEP', 60)}${campo(162, 'Cidade', 84, 82)}${campo(186, 'Rua')}${campo(210, 'Número', 60)}${campo(210, 'Complemento', 84, 82)}${campo(234, 'Bairro')}${campo(258, 'Profissão')}${campo(282, 'Renda mensal')}${BT('Continuar')}`,
  `<rect width="180" height="360" fill="#121826"/>${T(14, 28, 14, 'Foto do documento', '#fff', 800)}${T(14, 43, 8.5, 'Depois, tire uma selfie.', '#A9B4C6', 400)}<rect x="22" y="92" width="136" height="92" rx="8" fill="#263149" stroke="#fff" stroke-width="2" stroke-dasharray="16 8"/><circle cx="52" cy="130" r="14" fill="#475676"/>${L(76, 116, 66, 6, '#475676')}${L(76, 130, 48, 6, '#475676')}${L(76, 144, 58, 6, '#475676')}<circle cx="90" cy="262" r="22" fill="none" stroke="#fff" stroke-width="3"/><circle cx="90" cy="262" r="16" fill="#fff"/>${BT('Avançar')}`,
  `<rect width="180" height="360" fill="#fff"/><circle cx="90" cy="120" r="44" fill="#EAF0FF"/><path d="M74 94h32M74 146h32M78 94c0 16 24 18 24 26s-24 10-24 26M102 94c0 16-24 18-24 26s24 10 24 26" stroke="#1F5EFF" stroke-width="4" fill="none" stroke-linecap="round"/><g text-anchor="middle">${T(90, 202, 14, 'Estamos analisando', '#1b2330', 800)}${T(90, 219, 14, 'seus dados', '#1b2330', 800)}${T(90, 242, 9, 'Avisaremos quando terminar.', '#5b6675', 400)}</g>${BT('Entendi')}`,
];

const telas = (sumiu?: number): TelaDoMaterial[] => MATERIAL.map((m, i) => ({ nome: m.nome, arquivo: m.arquivo, src: i === sumiu ? null : `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 360" width="360" height="720">${SVG[i]}</svg>`)}` }));

/* ============================================================
   REANÁLISE: pontos em todos os estados. Textos fictícios.
   ============================================================ */
const J = { autor: 'Joana Reis', meu: true }, M = { autor: 'Marina Gestora', meu: false }, d = (n) => `2026-12-${n}T15:00:00.000Z`;
const AJUSTE_H0 = {
  texto: 'A exigência dos 14 dados explica por que eles estão ali, mas não muda o esforço de preencher tudo em uma tela só. O problema continua, com gravidade menor, e a recomendação deixa de sugerir que algum campo saia.',
  antes: CHEIO.heuristica.achados[0].recomendacao,
  agora: 'Manter os 14 dados e dividir em três etapas curtas: quem é você, onde mora e trabalho e renda. Dizer no começo de cada etapa que o dado é uma exigência do regulador, mostrar o progresso e salvar a cada etapa.',
};
const AJUSTE_P2 = { antes: CHEIO.consolidar.prioridades[2].item, agora: 'Explicar em cada etapa por que os dados são obrigatórios, com o texto validado por Compliance.' };
/** O que muda no parecer quando a resposta do achado 1 chega. Serve ao protótipo e ao exemplo pronto. */
export const aplicarH0 = (r, rean, quando) => {
  const x = structuredClone(r), y = structuredClone(rean);
  Object.assign(x.heuristica.achados[0], { severidade: 'ALTO', recomendacao: AJUSTE_H0.agora });
  x.heuristica.score = 58; y.notas = { ...y.notas, usabilidade: 54 };
  x.consolidar.prioridades[2].item = AJUSTE_P2.agora; x.consolidar.prioridades[2].tipo = 'CORRECAO';
  Object.assign(y.pontos.h0.rodadas.at(-1), { estado: 'AJUSTADO', resposta: { quando, texto: AJUSTE_H0.texto, mudou: [['Gravidade', 'crítica', 'alta'], ['Recomendação', AJUSTE_H0.antes]] } });
  y.pontos.p2 = { rodadas: y.pontos.p2?.rodadas ?? [], origem: { de: 'Achado 1', texto: 'A lista de dados obrigatórios já está definida. A decisão com Compliance sai, e o que resta é explicar o motivo para quem preenche.', mudou: [['Prioridade', AJUSTE_P2.antes], ['Tipo', 'decisão do time', 'correção']] } };
  return { results: x, rean: y };
};
const REANALISE = (() => {
  const base: Reanalise = { pontos: {
    h0: { rodadas: [{ ...J, quando: d(29), estado: 'SALVO', contexto: 'Os 14 campos são exigidos pelo regulador para abrir conta de pagamento. Compliance já confirmou que nenhum pode sair.' }] },
    h1: { rodadas: [{ ...J, quando: d(29), estado: 'DESCARTADO', contexto: 'A validação por campo já existe no aplicativo. O material enviado era de uma versão antiga.', resposta: { quando: d(30), texto: 'Com a validação por campo já no ar, o erro não aparece mais só no fim. O achado descrevia a versão antiga e deixa de valer.' } }] },
    h2: { rodadas: [
      { ...J, quando: d(28), estado: 'MANTIDO', contexto: 'O fornecedor da câmera já mostra um contorno para encaixar o documento.', resposta: { quando: d(28), texto: 'O contorno ajuda no enquadramento, mas não fala de reflexo, de capa nem de qual lado vem primeiro. O achado continua.' } },
      { ...M, quando: d(30), estado: 'MANTIDO', contexto: 'O fornecedor também recusa a foto escura na hora.', resposta: { quando: d(30), texto: 'A recusa na hora evita parte das fotos ruins, mas a pessoa só descobre o que fazer depois de errar. A recomendação de orientar antes de abrir a câmera continua igual.' } } ] },
    h3: { rodadas: [{ ...J, quando: d(30), estado: 'SALVO', contexto: 'A operação se comprometeu com resposta em até 1 dia útil, por push e por e-mail.' }] },
    h4: { rodadas: [{ ...M, quando: d(30), estado: 'REAVALIANDO', contexto: 'Renda e profissão definem o limite inicial da conta. Não é avaliação de crédito.' }] },
    h5: { rodadas: [{ ...J, quando: d(29), estado: 'FALHOU', contexto: 'A selfie só é pedida quando o documento é antigo. Para a maioria das pessoas, ela não aparece.' }] },
    p3: { rodadas: [{ ...M, quando: d(30), estado: 'SALVO', contexto: 'O prazo de 1 dia útil já foi aprovado pela operação.' }] },
  } };
  const r = aplicarH0(CHEIO, base, d(30));
  r.results.heuristica.score = 62; // o achado 2 descartado também pesa na nota
  const antes = r.results.heuristica.resumo;
  r.results.heuristica.resumo = 'O fluxo tem boa hierarquia visual e uma ação principal clara em cada tela, mas concentra o esforço em um único ponto. A Tela 2 pede 14 informações de uma vez. Todas são exigidas pelo regulador, então o caminho é dividir e explicar, e não cortar. Quem passa por ela encontra orientação insuficiente na hora da foto e, no fim, uma espera sem prazo.';
  r.rean.conclusoes = { usabilidade: { antes, de: 'Achado 1' } };
  return r;
})();
const SEM: Reanalise = { pontos: {} };
export const EXEMPLOS: Record<string, { results: Resultados; telas: TelaDoMaterial[]; rean: Reanalise }> = {
  cheio: { results: CHEIO, telas: telas(), rean: SEM },
  'sem-telas': { results: SEM_TELAS, telas: [], rean: SEM },
  limite: { results: LIMITE, telas: telas(2), rean: SEM },
  minimo: { results: MINIMO, telas: telas(), rean: SEM },
  reanalise: { ...REANALISE, telas: telas() },
  encerrada: { results: REANALISE.results, rean: { ...REANALISE.rean, pontos: { ...REANALISE.rean.pontos, h4: { rodadas: [{ ...REANALISE.rean.pontos.h4.rodadas[0], estado: 'SALVO' }] } }, encerrada: true }, telas: telas() },
};
