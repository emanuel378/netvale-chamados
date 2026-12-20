const express = require('express')
const db = require('../db')
const mascararCpf = require('../utils/mascararCpf')

const router = express.Router();


router.get('/', async (req, res) => {
  const busca = (req.query.busca || '').trim();

  // O texto do usuário vai no $1, nunca concatenado no SQL.
  // Assim o vai  banco trata o valor como dado, e não como comando tirando o risco de SQL INJECTION
  const { rows } = await db.query(
    `SELECT c.id, c.nome, c.cpf, p.nome AS plano, c.situacao, c.cidade
       FROM clientes c
       JOIN planos p ON p.id = c.plano_id
      WHERE c.nome ILIKE '%' || $1 || '%'
      ORDER BY c.nome`,
    [busca]
  );

  // Monta a resposta campo a campo, para o CPF completo nunca sair da API.
  const clientes = rows.map((c) => ({
    id: c.id,
    nome: c.nome,
    cpf: mascararCpf(c.cpf),
    plano: c.plano,
    situacao: c.situacao,
    cidade: c.cidade,
  }));

  res.json(clientes);
});

module.exports = router;
