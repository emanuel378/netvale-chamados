-- 001_schema.sql


DROP TABLE IF EXISTS chamados;
DROP TABLE IF EXISTS clientes;
DROP TABLE IF EXISTS planos;

CREATE TABLE planos (
  id              SERIAL PRIMARY KEY,
  nome            TEXT NOT NULL UNIQUE,
  velocidade_mbps INTEGER NOT NULL CHECK (velocidade_mbps > 0), --aqui ele não vai deixar uma velocidade menor q 0 ou igual
  preco           NUMERIC(10, 2) NOT NULL CHECK (preco >= 0),
  tipo            TEXT NOT NULL CHECK (tipo IN ('residencial', 'empresarial'))
);

CREATE TABLE clientes (
  id        SERIAL PRIMARY KEY,
  nome      TEXT NOT NULL,
  cpf       CHAR(11) NOT NULL UNIQUE CHECK (cpf ~ '^[0-9]{11}$'), -- aqui eu usei expressão regular REGEX
  plano_id  INTEGER NOT NULL REFERENCES planos(id),
  situacao  TEXT NOT NULL CHECK (situacao IN ('ativo', 'suspenso')),
  cidade    TEXT NOT NULL
);

CREATE TABLE chamados (
  id           SERIAL PRIMARY KEY,
  cliente_id   INTEGER NOT NULL REFERENCES clientes(id),
  tipo         TEXT NOT NULL CHECK (tipo IN ('sem_conexao', 'lentidao', 'financeiro', 'mudanca_endereco')),
  descricao    TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'aberto'
               CHECK (status IN ('aberto', 'em_atendimento', 'resolvido')),
  aberto_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
  prazo_sla    TIMESTAMPTZ NOT NULL,
  resolvido_em TIMESTAMPTZ,
  -- resolvido_em só existe quando o chamado está resolvido
  CHECK ((status = 'resolvido') = (resolvido_em IS NOT NULL))
);

--Aqui foi para garantir que um cliente não pode ter dois chamados do mesmo tipo em aberto ao mesmo tempo

CREATE UNIQUE INDEX chamados_um_aberto_por_tipo
  ON chamados (cliente_id, tipo)
  WHERE status IN ('aberto', 'em_atendimento');

CREATE INDEX chamados_cliente_id_idx ON chamados (cliente_id);
