/*Regra Prazo de atendimento (SLA). Ao abrir o chamado, calcule prazo_sla = data de
abertura + horas do tipo, em horas corridas: sem conexão 8 h, lentidão 24 h, financeiro
48 h, mudança de endereço 72 h. Clientes de plano empresarial têm metade desse
prazo.
*/

const HORAS_POR_TIPO = {
  sem_conexao: 8,
  lentidao: 24,
  financeiro: 48,
  mudanca_endereco: 72,
};

const TIPOS_CHAMADO = Object.keys(HORAS_POR_TIPO);

// tipo: é um dos TIPOS_CHAMADO
// tipoPlano: 'residencial' ou 'empresarial' 
// abertoEm:  Date de abertura do chamado
function calcularPrazo(tipo, tipoPlano, abertoEm) {
  const horasBase = HORAS_POR_TIPO[tipo];
  if (horasBase === undefined) {
    throw new Error(`Tipo de chamado inválido: ${tipo}`);
  }

  const horas = tipoPlano === 'empresarial' ? horasBase / 2 : horasBase;

  // Soma em milissegundos e devolve uma data nova (não altera a abertoEm).
  return new Date(abertoEm.getTime() + horas * 60 * 60 * 1000);
}

module.exports = { calcularPrazo, TIPOS_CHAMADO };