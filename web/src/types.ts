export type TipoChamado =
  | 'sem_conexao'
  | 'lentidao'
  | 'financeiro'
  | 'mudanca_endereco';

export type StatusChamado = 'aberto' | 'em_atendimento' | 'resolvido';

export type SituacaoCliente = 'ativo' | 'suspenso';

export interface Cliente {
  id: number;
  nome: string;
  cpf: string;
  plano: string;
  situacao: SituacaoCliente;
  cidade: string;
}

export interface Chamado {
  id: number;
  tipo: TipoChamado;
  descricao: string;
  status: StatusChamado;
  aberto_em: string;
  prazo_sla: string;
  resolvido_em: string | null;
  atrasado: boolean;
  cliente_id: number;
  cliente_nome: string;
  cliente_situacao: SituacaoCliente;
}

export interface CriarChamadoPayload {
  cliente_id: number;
  tipo: TipoChamado;
  descricao: string;
}

export interface ApiError {
  erro: string;
  detalhes?: string[];
}

export type ListarChamadosFiltros = {
  status?: StatusChamado;
  atrasado?: boolean;
};
