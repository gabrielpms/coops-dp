import type { Cena } from '../video/tempo';

// O vídeo da faixa. Trocar o arquivo pede conferir os tempos daqui.
export const VIDEO = '/video/gestao-de-pessoas.mp4', CAPA = '/video/gestao-de-pessoas.jpg';
export const DURACAO = 93.92;
/** A faixa pula a abertura do vídeo, que repete a da página: começa quando "Seu time inteiro, em cartas." termina de entrar. */
export const CORTE = 15.9;
/** Daqui em diante, o vídeo mostra o convite, com um botão desenhado. */
export const CONVITE = 88;
export const CENAS: Cena[] = [
  { em: 0, diz: 'Cuidar de um time é lembrar de muita coisa.', mostra: 'As cinco pessoas do time, cada uma com uma carta: conversa, habilidade, estudo, objetivo.' },
  { em: 7.8, diz: 'Onde foi parar aquela conversa?', mostra: 'Uma mensagem, uma planilha e uma página de caderno viram três cartas do Davi e formam um deck.' },
  { em: CORTE, diz: 'Seu time inteiro, em cartas.', mostra: 'A tela Gestão de time mostra Nina, Davi, Lia, Theo e Bia. O filtro deixa só o squad Abertura de conta.' },
  { em: 22.3, diz: 'Tudo sobre o Davi em um lugar só.', mostra: 'A página do Davi reúne os decks dele: saúde, registros, habilidades e estudos.' },
  { em: 31.5, diz: 'A conversa vira um registro.', mostra: 'A gerente escolhe Check-in e responde a uma pergunta por carta.' },
  { em: 43.8, diz: 'E o combinado não se perde.', mostra: 'Ela escreve o que os dois combinaram, confere o resumo, e a nova carta entra no deck de registros.' },
  { em: 51.5, diz: 'Objetivos com sinais de avanço.', mostra: 'O objetivo “Conduzir 3 testes com usuários” tem etapas, e ela marca a que foi alcançada.' },
  { em: 60.3, diz: 'A visão dele e a sua, lado a lado.', mostra: 'Em cada habilidade, a nota que o Davi se deu aparece junto da nota da gerente.' },
  { em: 66.8, diz: 'O que a pessoa estuda também conta.', mostra: 'Um curso com 4 de 6 módulos e um livro com 8 de 10 capítulos.' },
  { em: 72.3, diz: 'Perceba cedo quem precisa de apoio.', mostra: 'As respostas do Davi sobre o trabalho, a média do ciclo e um botão para levar o assunto à próxima conversa.' },
  { em: 79.2, diz: 'E comemore cada conquista.', mostra: 'A promoção do Davi, de pleno a sênior, vira uma carta com parabéns.' },
  { em: 86.5, diz: 'Acompanhe de perto cada pessoa do time.', mostra: 'O convite para a lista de espera.' },
];
