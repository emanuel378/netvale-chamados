import type {
  ApiError,
  Chamado,
  Cliente,
  CriarChamadoPayload,
  ListarChamadosFiltros,
  StatusChamado,
} from './types';

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

function montarUrl(caminho: string, parametros?: URLSearchParams): string {
  const url = `${API_URL}${caminho}`;
  return parametros ? `${url}?${parametros.toString()}` : url;
}

function extrairErro(valor: unknown): ApiError | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const possible = valor as { erro?: unknown; detalhes?: unknown };
  if (typeof possible.erro !== 'string') return null;
  const detalhes = Array.isArray(possible.detalhes)
    ? possible.detalhes.filter((item): item is string => typeof item === 'string')
    : [];
  return detalhes.length ? { erro: possible.erro, detalhes } : { erro: possible.erro };
}

async function lerResposta<T>(resposta: Response): Promise<ApiResult<T>> {
  let corpo: unknown = null;

  try {
    corpo = await resposta.json();
  } catch {
    corpo = null;
  }

  if (resposta.ok) {
    return { ok: true, data: corpo as T };
  }

  const erro = extrairErro(corpo);
  if (erro) {
    return { ok: false, error: erro };
  }

  return {
    ok: false,
    error: { erro: `Não foi possível concluir a solicitação (HTTP ${resposta.status}).` },
  };
}

function erroDeRede(erro: unknown): ApiResult<never> {
  const mensagem =
    erro instanceof Error && erro.name === 'AbortError'
      ? 'Busca cancelada.'
      : `Não foi possível conectar à API em ${API_URL}.`;
  return { ok: false, error: { erro: mensagem } };
}

export async function listarChamados(
  filtros: ListarChamadosFiltros = {},
): Promise<ApiResult<Chamado[]>> {
  const parametros = new URLSearchParams();
  if (filtros.status) parametros.set('status', filtros.status);
  if (filtros.atrasado) parametros.set('atrasado', 'true');

  try {
    const resposta = await fetch(montarUrl('/chamados', parametros));
    return await lerResposta<Chamado[]>(resposta);
  } catch (erro) {
    return erroDeRede(erro);
  }
}

export async function buscarClientes(
  busca: string,
  signal?: AbortSignal,
): Promise<ApiResult<Cliente[]>> {
  const parametros = new URLSearchParams();
  parametros.set('busca', busca);

  try {
    const resposta = await fetch(montarUrl('/clientes', parametros), { signal });
    return await lerResposta<Cliente[]>(resposta);
  } catch (erro) {
    return erroDeRede(erro);
  }
}

export async function criarChamado(
  dados: CriarChamadoPayload,
): Promise<ApiResult<Chamado>> {
  try {
    const resposta = await fetch(montarUrl('/chamados'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    });
    return await lerResposta<Chamado>(resposta);
  } catch (erro) {
    return erroDeRede(erro);
  }
}

export async function atualizarStatusChamado(
  id: number,
  status: StatusChamado,
): Promise<ApiResult<Chamado>> {
  try {
    const resposta = await fetch(montarUrl(`/chamados/${id}/status`), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    return await lerResposta<Chamado>(resposta);
  } catch (erro) {
    return erroDeRede(erro);
  }
}
