/** Placar de um roteiro: confere cada resultado e termina com código 1 se algo falhou, para a falha não passar por sucesso. */
export function placar() {
  const falhas = [];
  /** `esperado` é um valor (===) ou uma expressão regular. Sem ele, o resultado precisa ser `true`. */
  const confere = (nome, obtido, esperado = true) => {
    const passou = esperado instanceof RegExp ? esperado.test(String(obtido)) : obtido === esperado;
    if (!passou) falhas.push(nome);
    console.log(`${passou ? 'ok   ' : 'FALHA'} ${nome}${passou ? '' : ` ← veio ${JSON.stringify(obtido)}, esperado ${esperado}`}`);
  };
  const fim = async (navegador, errosDaPagina = []) => {
    console.log('ERROS:', errosDaPagina.length ? errosDaPagina : 'nenhum'); console.log(falhas.length ? `FALHOU: ${falhas.join('; ')}` : 'TUDO CERTO');
    await navegador.close(); process.exit(falhas.length || errosDaPagina.length ? 1 : 0);
  };
  return { confere, fim };
}
