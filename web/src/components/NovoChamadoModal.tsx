import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Badge from './Badge';
import { buscarClientes, criarChamado } from '../api';
import { TIPO_LABELS, formatarTipo } from '../utils/formatters';
import type { ApiError, Chamado, Cliente, TipoChamado } from '../types';

interface NovoChamadoModalProps {
  open: boolean;
  onClose: () => void;
  onCriado: (chamado: Chamado) => void;
}

export default function NovoChamadoModal({ open, onClose, onCriado }: NovoChamadoModalProps) {
  const [busca, setBusca] = useState('');
  const [resultados, setResultados] = useState<Cliente[]>([]);
  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(null);
  const [tipo, setTipo] = useState<TipoChamado | ''>('');
  const [descricao, setDescricao] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [erroBusca, setErroBusca] = useState<string | null>(null);
  const [erroFormulario, setErroFormulario] = useState<ApiError | null>(null);
  const [enviando, setEnviando] = useState(false);
  const campoBuscaRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setBusca('');
    setResultados([]);
    setClienteSelecionado(null);
    setTipo('');
    setDescricao('');
    setBuscando(false);
    setErroBusca(null);
    setErroFormulario(null);

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timerFoco = window.setTimeout(() => campoBuscaRef.current?.focus(), 80);

    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', aoTeclar);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.clearTimeout(timerFoco);
      document.removeEventListener('keydown', aoTeclar);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;

    const termo = busca.trim();
    if (!termo || clienteSelecionado) {
      setResultados([]);
      setBuscando(false);
      setErroBusca(null);
      return;
    }

    const controlador = new AbortController();
    const timer = window.setTimeout(async () => {
      setBuscando(true);
      setErroBusca(null);

      const resultado = await buscarClientes(termo, controlador.signal);
      if (controlador.signal.aborted) return;

      if (resultado.ok) {
        setResultados(resultado.data);
      } else {
        setResultados([]);
        setErroBusca(resultado.error.erro);
      }
      setBuscando(false);
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controlador.abort();
    };
  }, [busca, clienteSelecionado, open]);

  if (!open) return null;

  function selecionarCliente(cliente: Cliente) {
    setClienteSelecionado(cliente);
    setBusca(cliente.nome);
    setResultados([]);
    setErroFormulario(null);
  }

  async function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;

    if (!clienteSelecionado) {
      setErroFormulario({ erro: 'Selecione um cliente antes de continuar.' });
      return;
    }
    if (!tipo) {
      setErroFormulario({ erro: 'Selecione o tipo do chamado.' });
      return;
    }
    if (!descricao.trim()) {
      setErroFormulario({ erro: 'A descrição do chamado é obrigatória.' });
      return;
    }

    setEnviando(true);
    setErroFormulario(null);

    const resultado = await criarChamado({
      cliente_id: clienteSelecionado.id,
      tipo,
      descricao: descricao.trim(),
    });

    if (resultado.ok) {
      setEnviando(false);
      onCriado(resultado.data);
      onClose();
      return;
    }

    setErroFormulario(resultado.error);
    setEnviando(false);
  }

  return (
    <div
      className="modal-overlay"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo">
        <div className="modal__header">
          <div>
            <span className="eyebrow">Atendimento</span>
            <h2 id="modal-titulo">Abrir chamado</h2>
            <p>Busque o cliente, defina o tipo e descreva o problema.</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Fechar formulário">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="m5 5 10 10M15 5 5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <form className="modal__form" onSubmit={aoEnviar} noValidate>
          <div className="campo">
            <label htmlFor="busca-cliente">Cliente</label>
            <div className="campo__busca">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="9" cy="9" r="5.5" />
                <path d="m13.5 13.5 3 3" strokeLinecap="round" />
              </svg>
              <input
                id="busca-cliente"
                ref={campoBuscaRef}
                type="text"
                value={busca}
                onChange={(evento) => {
                  setBusca(evento.target.value);
                  setClienteSelecionado(null);
                }}
                placeholder="Digite o nome do cliente"
                autoComplete="off"
                aria-describedby="busca-cliente-ajuda"
              />
              {buscando && <span className="spinner spinner--input" aria-hidden="true" />}
            </div>
            <span className="campo__ajuda" id="busca-cliente-ajuda">
              {clienteSelecionado ? 'Cliente selecionado.' : 'Digite ao menos uma letra para buscar.'}
            </span>

            {!clienteSelecionado && (resultados.length > 0 || buscando || erroBusca || busca.trim()) && (
              <div className="client-results">
                {buscando && <div className="client-results__estado">Buscando clientes...</div>}
                {erroBusca && <div className="client-results__erro">{erroBusca}</div>}
                {!buscando && !erroBusca && resultados.length === 0 && (
                  <div className="client-results__estado">Nenhum cliente encontrado.</div>
                )}
                {resultados.map((cliente) => (
                  <button
                    key={cliente.id}
                    type="button"
                    className="client-result"
                    onClick={() => selecionarCliente(cliente)}
                  >
                    <span className="client-result__principal">
                      <strong>{cliente.nome}</strong>
                      <Badge variant={cliente.situacao}>
                        {cliente.situacao === 'ativo' ? 'Ativo' : 'Suspenso'}
                      </Badge>
                    </span>
                    <span className="client-result__detalhes">
                      {cliente.cidade} · {cliente.plano} · {cliente.cpf}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {clienteSelecionado && (
            <div className="selected-client">
              <div className="selected-client__top">
                <div>
                  <strong>{clienteSelecionado.nome}</strong>
                  <span>{clienteSelecionado.cpf}</span>
                </div>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    setClienteSelecionado(null);
                    setBusca('');
                    campoBuscaRef.current?.focus();
                  }}
                >
                  Trocar cliente
                </button>
              </div>
              <div className="selected-client__meta">
                <span>{clienteSelecionado.cidade}</span>
                <span>{clienteSelecionado.plano}</span>
                <Badge variant={clienteSelecionado.situacao}>
                  {clienteSelecionado.situacao === 'ativo' ? 'Ativo' : 'Suspenso'}
                </Badge>
              </div>
              {clienteSelecionado.situacao === 'suspenso' && (
                <p className="selected-client__aviso">
                  Cliente suspenso: somente chamados do tipo Financeiro são aceitos.
                </p>
              )}
            </div>
          )}

          <div className="campo">
            <label htmlFor="tipo-chamado">Tipo do chamado</label>
            <select
              id="tipo-chamado"
              value={tipo}
              onChange={(evento) => setTipo(evento.target.value as TipoChamado | '')}
            >
              <option value="" disabled>Selecione uma opção</option>
              {(Object.keys(TIPO_LABELS) as TipoChamado[]).map((valor) => (
                <option key={valor} value={valor}>{formatarTipo(valor)}</option>
              ))}
            </select>
          </div>

          <div className="campo">
            <label htmlFor="descricao-chamado">Descrição</label>
            <textarea
              id="descricao-chamado"
              value={descricao}
              onChange={(evento) => setDescricao(evento.target.value)}
              rows={4}
              placeholder="Descreva o que está acontecendo com o cliente"
            />
          </div>

          {erroFormulario && (
            <div className="form-alert" role="alert">
              <strong>{erroFormulario.erro}</strong>
              {erroFormulario.detalhes && erroFormulario.detalhes.length > 0 && (
                <ul>
                  {erroFormulario.detalhes.map((detalhe, indice) => (
                    <li key={`${detalhe}-${indice}`}>{detalhe}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="modal__actions">
            <button type="button" className="btn-secundario" onClick={onClose} disabled={enviando}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={enviando} aria-busy={enviando}>
              {enviando ? (
                <>
                  <span className="spinner spinner--claro" aria-hidden="true" />
                  Abrindo chamado...
                </>
              ) : (
                'Criar chamado'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
