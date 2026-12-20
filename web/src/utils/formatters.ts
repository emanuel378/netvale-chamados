import type { StatusChamado, TipoChamado } from '../types';

export const TIPO_LABELS: Record<TipoChamado, string> = {
  sem_conexao: 'Sem conexão',
  lentidao: 'Lentidão',
  financeiro: 'Financeiro',
  mudanca_endereco: 'Mudança de endereço',
};

export const STATUS_LABELS: Record<StatusChamado, string> = {
  aberto: 'Aberto',
  em_atendimento: 'Em atendimento',
  resolvido: 'Resolvido',
};

export function formatarTipo(tipo: TipoChamado): string {
  return TIPO_LABELS[tipo] ?? tipo;
}

export function formatarStatus(status: StatusChamado): string {
  return STATUS_LABELS[status] ?? status;
}

export function formatarDataPtBr(valor: string | null | undefined): string {
  if (!valor) return '—';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(data)
    .replace(', ', ' ');
}

export function mensagemErro(erro: { erro: string; detalhes?: string[] }): string {
  return erro.detalhes?.length
    ? `${erro.erro} ${erro.detalhes.join('; ')}`
    : erro.erro;
}
