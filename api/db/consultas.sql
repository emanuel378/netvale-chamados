--1
SELECT tipo, COUNT(*) as total FROM  chamados WHERE aberto_em >= date_trunc('month', now()) 
  AND aberto_em < date_trunc('month', now()) + interval '1 month'
GROUP BY tipo ORDER BY total DESC;

--2
SELECT c.id, c.nome, p.nome AS plano, COUNT(ch.id) AS total_chamados
FROM clientes c JOIN planos p ON p.id = c.plano_id
JOIN chamados ch ON ch.cliente_id = c.id
WHERE ch.aberto_em >= now() - interval '30 days'
GROUP BY c.id, c.nome, p.nome HAVING COUNT(ch.id) > 2
ORDER BY total_chamados DESC, c.nome ASC;

--3
SELECT c.cidade,
  ROUND(
    (COUNT(*) FILTER (WHERE ch.resolvido_em <= ch.prazo_sla)::numeric
      / NULLIF(COUNT(*), 0)) * 100,
    2
  ) AS percentual_no_prazo
FROM chamados ch
JOIN clientes c ON c.id = ch.cliente_id
WHERE ch.resolvido_em IS NOT NULL
GROUP BY c.cidade
ORDER BY percentual_no_prazo DESC;

--4
SELECT tipo, ROUND(AVG(EXTRACT(EPOCH FROM (resolvido_em - aberto_em)) / 3600.0)::numeric,2) AS tempo_medio_horas
FROM chamados WHERE resolvido_em IS NOT NULL
GROUP BY tipo ORDER BY tempo_medio_horas DESC;

--5
SELECT c.id, c.nome, c.cidade, c.situacao
FROM clientes c LEFT JOIN chamados ch ON ch.cliente_id = c.id
WHERE c.situacao = 'ativo' AND ch.id IS NULL
ORDER BY c.nome ASC;

-- 6
-- CREATE INDEX idx_chamados_status_aberto_em ON chamados (status, aberto_em DESC);
-- Ele acelera a busca por status sem precisar varrer a tabela inteira e já entrega os registros ordenados da data mais recente para a mais antiga.