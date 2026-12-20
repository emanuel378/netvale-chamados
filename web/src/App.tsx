import { useCallback, useEffect, useMemo, useState } from 'react';
import ChamadoCard from './components/ChamadoCard';
import NovoChamadoModal from './components/NovoChamadoModal';
import { atualizarStatusChamado, listarChamados } from './api';
import { formatarStatus, mensagemErro } from './utils/formatters';
import type { ApiError, Chamado, StatusChamado } from './types';

type FiltroStatus = 'todos' | StatusChamado;

interface Toast {
  tipo: 'sucesso' | 'erro';
  mensagem: string;
}

const FILTROS: Array<{ valor: FiltroStatus; rotulo: string }> = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'aberto', rotulo: 'Abertos' },
  { valor: 'em_atendimento', rotulo: 'Em atendimento' },
  { valor: 'resolvido', rotulo: 'Resolvidos' },
];

function mensagemDeErro(erro: ApiError): string {
  return mensagemErro(erro);
}

export default function App() {
  const [chamados, setChamados] = useState<Chamado[]>([]);
  const [resumo, setResumo] = useState<Chamado[]>([]);
  const [carregandoLista, setCarregandoLista] = useState(true);
  const [erroLista, setErroLista] = useState<ApiError | null>(null);
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>('todos');
  const [somenteAtrasados, setSomenteAtrasados] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
  const [acaoEmAndamento, setAcaoEmAndamento] = useState<number | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const contadores = useMemo(
    () => ({
      total: resumo.length,
      abertos: resumo.filter((chamado) => chamado.status === 'aberto').length,
      atendimento: resumo.filter((chamado) => chamado.status === 'em_atendimento').length,
      atrasados: resumo.filter((chamado) => chamado.atrasado).length,
    }),
    [resumo],
  );

  const carregarResumo = useCallback(async () => {
    const resultado = await listarChamados();
    if (resultado.ok) setResumo(resultado.data);
  }, []);

  const carregarLista = useCallback(async () => {
    setCarregandoLista(true);

    const resultado = await listarChamados({
      status: filtroStatus === 'todos' ? undefined : filtroStatus,
      atrasado: somenteAtrasados || undefined,
    });

    if (resultado.ok) {
      setChamados(resultado.data);
      setErroLista(null);
    } else {
      setChamados([]);
      setErroLista(resultado.error);
    }

    setCarregandoLista(false);
  }, [filtroStatus, somenteAtrasados]);

  const recarregarTudo = useCallback(async () => {
    await Promise.all([carregarLista(), carregarResumo()]);
  }, [carregarLista, carregarResumo]);

  const fecharModal = useCallback(() => setModalAberto(false), []);

  useEffect(() => {
    void carregarLista();
  }, [carregarLista]);

  useEffect(() => {
    void carregarResumo();
  }, [carregarResumo]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function avancarStatus(chamado: Chamado, proximoStatus: StatusChamado) {
    setAcaoEmAndamento(chamado.id);

    const resultado = await atualizarStatusChamado(chamado.id, proximoStatus);

    if (resultado.ok) {
      setToast({
        tipo: 'sucesso',
        mensagem: `Chamado #${chamado.id} atualizado para ${formatarStatus(proximoStatus).toLowerCase()}.`,
      });
      await recarregarTudo();
    } else {
      setToast({ tipo: 'erro', mensagem: mensagemDeErro(resultado.error) });
    }

    setAcaoEmAndamento(null);
  }

  function aoCriar(chamado: Chamado) {
    setToast({ tipo: 'sucesso', mensagem: `Chamado #${chamado.id} criado com sucesso.` });
    void recarregarTudo();
  }

  const filtrosAtivos = filtroStatus !== 'todos' || somenteAtrasados;

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__inner">
          <div className="brand">
            <img src="/assets/logo-netvale.png" alt="NetVale Fibra" className="brand__logo" />
            <div className="brand__divider" aria-hidden="true" />
            <div className="brand__text">
              <h1>Painel de Chamados</h1>
              <p>Atendimento e SLA em um só lugar</p>
            </div>
          </div>

          <button type="button" className="btn-primary btn-primary--topo" onClick={() => setModalAberto(true)}>
            <span className="btn-primary__plus" aria-hidden="true">+</span>
            Novo Chamado
          </button>
        </div>

        <div className="summary-bar">
          <div className="summary-bar__inner">
            <div className="summary-item">
              <span className="summary-item__label">Total</span>
              <strong className="summary-item__valor">{contadores.total}</strong>
              <span className="summary-item__detalhe">chamados</span>
            </div>
            <div className="summary-item">
              <span className="summary-item__label">Abertos</span>
              <strong className="summary-item__valor summary-item__valor--aberto">{contadores.abertos}</strong>
              <span className="summary-item__detalhe">aguardando início</span>
            </div>
            <div className="summary-item">
              <span className="summary-item__label">Em atendimento</span>
              <strong className="summary-item__valor summary-item__valor--atendimento">{contadores.atendimento}</strong>
              <span className="summary-item__detalhe">em andamento</span>
            </div>
            <div className="summary-item summary-item--atrasados">
              <span className="summary-item__label">Atrasados</span>
              <strong className="summary-item__valor summary-item__valor--atrasados">{contadores.atrasados}</strong>
              <span className="summary-item__detalhe">SLA vencido</span>
            </div>
          </div>
        </div>
      </header>

      <main className="conteudo">
        <section className="painel" aria-labelledby="titulo-chamados">
          <div className="painel__cabecalho">
            <div>
              <span className="eyebrow">Acompanhamento</span>
              <h2 id="titulo-chamados">Chamados</h2>
              <p>Filtre por status e avance cada atendimento com um clique.</p>
            </div>
            <span className="contador-resultados">
              {carregandoLista ? 'Carregando...' : `${chamados.length} ${chamados.length === 1 ? 'chamado' : 'chamados'}`}
            </span>
          </div>

          <div className="filtros">
            <div className="tabs" role="group" aria-label="Filtrar chamados por status">
              {FILTROS.map((filtro) => (
                <button
                  key={filtro.valor}
                  type="button"
                  className={`tab${filtroStatus === filtro.valor ? ' tab--ativa' : ''}`}
                  onClick={() => setFiltroStatus(filtro.valor)}
                  aria-pressed={filtroStatus === filtro.valor}
                >
                  {filtro.rotulo}
                </button>
              ))}
            </div>

            <label className={`toggle-atrasados${somenteAtrasados ? ' toggle-atrasados--ativo' : ''}`}>
              <input
                type="checkbox"
                checked={somenteAtrasados}
                onChange={(evento) => setSomenteAtrasados(evento.target.checked)}
              />
              <span className="toggle-atrasados__indicador" aria-hidden="true" />
              Somente atrasados
            </label>
          </div>

          {carregandoLista && (
            <div className="lista-cards" aria-busy="true">
              {[0, 1, 2].map((item) => (
                <div className="skeleton-card" key={item} aria-hidden="true">
                  <span className="skeleton skeleton--titulo" />
                  <span className="skeleton skeleton--linha" />
                  <span className="skeleton skeleton--linha skeleton--curta" />
                  <span className="skeleton skeleton--botao" />
                </div>
              ))}
            </div>
          )}

          {!carregandoLista && erroLista && (
            <div className="estado-erro" role="alert">
              <strong>Não foi possível carregar os chamados</strong>
              <p>{mensagemDeErro(erroLista)}</p>
              <button type="button" className="btn-secundario" onClick={() => void carregarLista()}>
                Tentar novamente
              </button>
            </div>
          )}

          {!carregandoLista && !erroLista && chamados.length === 0 && (
            <div className="estado-vazio">
              <div className="estado-vazio__icone" aria-hidden="true">
                <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <rect x="9" y="7" width="30" height="34" rx="6" />
                  <path d="M17 17h14M17 24h14M17 31h8" strokeLinecap="round" />
                </svg>
              </div>
              <h3>Nenhum chamado encontrado</h3>
              <p>
                {filtrosAtivos
                  ? 'Ajuste os filtros para ver outros atendimentos.'
                  : 'Abra um novo chamado para começar o atendimento.'}
              </p>
              {filtrosAtivos && (
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => {
                    setFiltroStatus('todos');
                    setSomenteAtrasados(false);
                  }}
                >
                  Limpar filtros
                </button>
              )}
            </div>
          )}

          {!carregandoLista && !erroLista && chamados.length > 0 && (
            <div className="lista-cards">
              {chamados.map((chamado) => (
                <ChamadoCard
                  key={chamado.id}
                  chamado={chamado}
                  carregandoAcao={acaoEmAndamento === chamado.id}
                  onAvancar={(item, proximo) => void avancarStatus(item, proximo)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <NovoChamadoModal
        open={modalAberto}
        onClose={fecharModal}
        onCriado={aoCriar}
      />

      {toast && (
        <div className={`toast toast--${toast.tipo}`} role={toast.tipo === 'erro' ? 'alert' : 'status'}>
          <span className="toast__icone" aria-hidden="true">
            {toast.tipo === 'sucesso' ? (
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="m4 10.5 4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M10 5v7" strokeLinecap="round" />
                <circle cx="10" cy="15" r="1" fill="currentColor" stroke="none" />
              </svg>
            )}
          </span>
          <p>{toast.mensagem}</p>
          <button type="button" className="toast__fechar" onClick={() => setToast(null)} aria-label="Fechar aviso">
            ×
          </button>
        </div>
      )}
    </div>
  );
}
