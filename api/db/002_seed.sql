-- 002_seed.sql
-- Dados iniciais (fictícios).
INSERT INTO planos (nome, velocidade_mbps, preco, tipo) VALUES
  ('Fibra 300',       300,  89.90, 'residencial'),
  ('Fibra 600',       600, 109.90, 'residencial'),
  ('Fibra 1 Giga',   1000, 149.90, 'residencial'),
  ('Empresarial 500', 500, 199.90, 'empresarial');

-- CPF guardado só com dígitos; a máscara é aplicada na API.
INSERT INTO clientes (nome, cpf, plano_id, situacao, cidade)
SELECT v.nome, v.cpf, p.id, v.situacao, v.cidade
FROM (VALUES
  ('Ana Souza',     '12345678901', 'Fibra 300',       'ativo',    'Vila Serrana'),
  ('Bruno Lima',    '23456789012', 'Fibra 600',       'ativo',    'Pedra Alta'),
  ('Carla Mendes',  '34567890123', 'Fibra 1 Giga',    'suspenso', 'Vila Serrana'),
  ('Daniel Rocha',  '45678901234', 'Empresarial 500', 'ativo',    'Rio Claro'),
  ('Elisa Martins', '56789012345', 'Fibra 300',       'ativo',    'Pedra Alta'),
  ('Felipe Costa',  '67890123456', 'Empresarial 500', 'suspenso', 'Rio Claro')
) AS v(nome, cpf, plano, situacao, cidade)
JOIN planos p ON p.nome = v.plano
ORDER BY v.cpf; -- garante ids na ordem da tabela (Ana = 1 ... Felipe = 6)

-- Chamados de exemplo com datas relativas a now(), para que sempre
-- existam chamados dentro e fora do prazo, não importa o dia em que rodar.
--   ha        = há quanto tempo o chamado foi aberto
--   sla       = horas do tipo (metade para plano empresarial)
--   resolveu  = quanto tempo depois da abertura foi resolvido (NULL = não resolvido)
-- Elisa fica sem chamados de propósito (Parte 3, questão 5).
-- Ana tem 3 chamados nos últimos 30 dias (Parte 3, questão 2).
INSERT INTO chamados (cliente_id, tipo, descricao, status, aberto_em, prazo_sla, resolvido_em)
SELECT c.id, v.tipo, v.descricao, v.status,
       now() - v.ha,
       now() - v.ha + v.sla,
       now() - v.ha + v.resolveu
FROM (VALUES
  -- Ana (residencial)
  ('12345678901', 'sem_conexao',      'Sem sinal desde a manhã',           'resolvido',      interval '10 days', interval '8 hours',  interval '5 hours'),   -- resolvido no prazo
  ('12345678901', 'lentidao',         'Internet lenta à noite',            'resolvido',      interval '6 days',  interval '24 hours', interval '30 hours'),  -- resolvido fora do prazo
  ('12345678901', 'financeiro',       'Boleto com valor errado',           'aberto',         interval '2 hours', interval '48 hours', NULL::interval),       -- aberto, no prazo
  -- Bruno (residencial)
  ('23456789012', 'sem_conexao',      'Roteador com luz vermelha',         'em_atendimento', interval '12 hours',interval '8 hours',  NULL),                 -- ATRASADO
  ('23456789012', 'mudanca_endereco', 'Mudança para a Rua das Flores, 10', 'resolvido',      interval '20 days', interval '72 hours', interval '50 hours'),  -- resolvido no prazo
  -- Carla (suspensa: só financeiro)
  ('34567890123', 'financeiro',       'Quer negociar fatura em atraso',    'aberto',         interval '1 hour',  interval '48 hours', NULL),                 -- aberto, no prazo
  -- Daniel (empresarial: metade do prazo)
  ('45678901234', 'sem_conexao',      'Link da empresa caiu',              'resolvido',      interval '3 days',  interval '4 hours',  interval '6 hours'),   -- resolvido fora do prazo
  ('45678901234', 'lentidao',         'Lentidão no horário comercial',     'aberto',         interval '20 hours',interval '12 hours', NULL),                 -- ATRASADO
  -- Felipe (empresarial, suspenso)
  ('67890123456', 'financeiro',       'Pedido de segunda via',             'resolvido',      interval '40 days', interval '24 hours', interval '10 hours')   -- resolvido no prazo (mais de 30 dias atrás)
) AS v(cpf, tipo, descricao, status, ha, sla, resolveu)
JOIN clientes c ON c.cpf = v.cpf;
