import Badge from './Badge';
import { formatarDataPtBr, formatarStatus, formatarTipo } from '../utils/formatters';
import type { Chamado, StatusChamado } from '../types';

interface ChamadoCardProps {
  chamado: Chamado;
  carregandoAcao: boolean;
  onAvancar: (chamado: Chamado, proximoStatus: StatusChamado) => void;
}

function obterProximoStatus(status: StatusChamado): StatusChamado {
  if (status === 'aberto') return 'em_atendimento';
  if (status === 'em_atendimento') return 'resolvido';
  return 'em_atendimento';
}

function obterTextoAcao(status: StatusChamado): string {
  if (status === 'aberto') return 'Iniciar atendimento';
  if (status === 'em_atendimento') return 'Resolver chamado';
  return 'Reabrir';
}

function IconeAcao({ status }: { status: StatusChamado }) {
  if (status === 'aberto') {
    return (
      <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M6.3 3.9a1 1 0 0 1 1.5-.87l8 6.1a1 1 0 0 1 0 1.74l-8 6.1a1 1 0 0 1-1.5-.87V3.9Z" />
      </svg>
    );
  }

  if (status === 'em_atendimento') {
    return (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <path d="m4 10.5 4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M7 5 3.5 8.5 7 12" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3.5 8.5H12a4.5 4.5 0 1 1 0 9H8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ChamadoCard({ chamado, carregandoAcao, onAvancar }: ChamadoCardProps) {
  const proximoStatus = obterProximoStatus(chamado.status);
  const inicial = chamado.cliente_nome.trim().charAt(0).toUpperCase() || '?';

  return (
    <article className={`chamado-card${chamado.atrasado ? ' chamado-card--atrasado' : ''}`}>
      <div className="chamado-card__head">
        <div className="chamado-card__identity">
          <div className="chamado-card__avatar" aria-hidden="true">{inicial}</div>
          <div className="chamado-card__identity-text">
            <div className="chamado-card__cliente">
              <strong>{chamado.cliente_nome}</strong>
              <span className="chamado-card__id">#{chamado.id}</span>
            </div>
            <div className="chamado-card__badges">
              <Badge variant={chamado.status}>{formatarStatus(chamado.status)}</Badge>
              {chamado.cliente_situacao === 'suspenso' && (
                <Badge variant="suspenso">Suspenso</Badge>
              )}
              {chamado.atrasado && <Badge variant="atrasado">Atrasado</Badge>}
            </div>
          </div>
        </div>
        <span className="chamado-card__tipo">{formatarTipo(chamado.tipo)}</span>
      </div>

      <p className="chamado-card__descricao">{chamado.descricao}</p>

      <div className="chamado-card__meta">
        <div className="chamado-card__meta-item">
          <span className="meta-label">Aberto em</span>
          <span className="meta-valor">{formatarDataPtBr(chamado.aberto_em)}</span>
        </div>
        <div className="chamado-card__meta-item">
          <span className="meta-label">Prazo SLA</span>
          <span className={`meta-valor${chamado.atrasado ? ' meta-valor--atrasado' : ''}`}>
            {formatarDataPtBr(chamado.prazo_sla)}
          </span>
        </div>
        {chamado.resolvido_em && (
          <div className="chamado-card__meta-item">
            <span className="meta-label">Resolvido em</span>
            <span className="meta-valor">{formatarDataPtBr(chamado.resolvido_em)}</span>
          </div>
        )}
      </div>

      <div className="chamado-card__footer">
        <span className={`chamado-card__hint${chamado.atrasado ? ' chamado-card__hint--atrasado' : ''}`}>
          {chamado.atrasado
            ? 'SLA vencido — atenda com prioridade'
            : chamado.status === 'resolvido'
              ? 'Chamado concluído'
              : 'Dentro do prazo'}
        </span>
        <button
          type="button"
          className={`btn-acao${chamado.status === 'resolvido' ? ' btn-acao--discreto' : ''}`}
          onClick={() => onAvancar(chamado, proximoStatus)}
          disabled={carregandoAcao}
          aria-busy={carregandoAcao}
        >
          {carregandoAcao ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Atualizando...
            </>
          ) : (
            <>
              <IconeAcao status={chamado.status} />
              {obterTextoAcao(chamado.status)}
            </>
          )}
        </button>
      </div>
    </article>
  );
}
