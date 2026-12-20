const db = require('../db');
const { calcularPrazo, TIPOS_CHAMADO } = require('../services/sla');

const STATUS_CHAMADO = ['aberto', 'em_atendimento', 'resolvido'];

// - atrasado é calculado na hora (regra 5): muda com o tempo, por isso não é coluna.
// - do cliente vêm só os dados básicos
const SELECT_CHAMADO = `
  SELECT ch.id, ch.tipo, ch.descricao, ch.status,
         ch.aberto_em, ch.prazo_sla, ch.resolvido_em,
         (ch.status <> 'resolvido' AND ch.prazo_sla < now()) AS atrasado,
         c.id AS cliente_id, c.nome AS cliente_nome, c.situacao AS cliente_situacao
    FROM chamados ch
    JOIN clientes c ON c.id = ch.cliente_id`;

// Vai verificar se o :id da URL é um número inteiro positivo.
function lerId(texto) {
  const id = Number(texto);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// GET /chamados?status=aberto&atrasado=true
async function listar(req, res) {
  const { status, atrasado } = req.query;
  const condicoes = [];
  const valores = [];

  if (status !== undefined) {
    if (!STATUS_CHAMADO.includes(status)) {
      return res.status(400).json({ erro: `Status inválido. Use: ${STATUS_CHAMADO.join(', ')}` });
    }
    valores.push(status);
    condicoes.push(`ch.status = $${valores.length}`); // vira $1, $2... nunca o texto do usuário
  }

  if (atrasado === 'true') {
    condicoes.push(`ch.status <> 'resolvido' AND ch.prazo_sla < now()`);
  }

  const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';
  const { rows } = await db.query(`${SELECT_CHAMADO} ${where} ORDER BY ch.prazo_sla`, valores);
  res.json(rows);
}

// GET /chamados/:id
async function buscarPorId(req, res) {
  const id = lerId(req.params.id);
  if (!id) {
    return res.status(400).json({ erro: 'O id do chamado deve ser um número inteiro' });
  }

  const { rows } = await db.query(`${SELECT_CHAMADO} WHERE ch.id = $1`, [id]);
  if (rows.length === 0) {
    return res.status(404).json({ erro: 'Chamado não encontrado' });
  }
  res.json(rows[0]);
}

// POST /chamados
async function criar(req, res) {
  const { cliente_id, tipo, descricao } = req.body || {};

  // 1. Validação da entrada -> 400 (pedido mal formado)
  const erros = [];
  if (!Number.isInteger(cliente_id) || cliente_id <= 0) {
    erros.push('cliente_id é obrigatório e deve ser um número inteiro');
  }
  if (!TIPOS_CHAMADO.includes(tipo)) {
    erros.push(`tipo é obrigatório e deve ser um destes: ${TIPOS_CHAMADO.join(', ')}`);
  }
  if (typeof descricao !== 'string' || descricao.trim() === '') {
    erros.push('descricao é obrigatória');
  }
  if (erros.length) {
    return res.status(400).json({ erro: 'Dados inválidos', detalhes: erros });
  }

  // 2. Cliente existe? status 404
  const { rows: clientes } = await db.query(
    `SELECT c.id, c.situacao, p.tipo AS tipo_plano
       FROM clientes c
       JOIN planos p ON p.id = c.plano_id
      WHERE c.id = $1`,
    [cliente_id]
  );
  const cliente = clientes[0];
  if (!cliente) {
    return res.status(404).json({ erro: 'Cliente não encontrado' });
  }

  // 3. Regra 2: suspenso só abre financeiro 422 pedido válido, mas a regra não permite
  if (cliente.situacao === 'suspenso' && tipo !== 'financeiro') {
    return res.status(422).json({
      erro: 'Cliente suspenso só pode abrir chamado do tipo financeiro',
    });
  }

  // 4. Regra 3: sem dois chamados do mesmo tipo em aberto 409 conflito com o que já existe
  const { rows: abertos } = await db.query(
    `SELECT id FROM chamados
      WHERE cliente_id = $1 AND tipo = $2 AND status IN ('aberto', 'em_atendimento')`,
    [cliente_id, tipo]
  );
  if (abertos.length) {
    return res.status(409).json({
      erro: `Este cliente já tem um chamado de ${tipo} em aberto (chamado ${abertos[0].id})`,
    });
  }

  // 5. Regra 1: calcula o prazo e grava
  const abertoEm = new Date();
  const prazoSla = calcularPrazo(tipo, cliente.tipo_plano, abertoEm);

  let novoId;
  try {
    const { rows } = await db.query(
      `INSERT INTO chamados (cliente_id, tipo, descricao, aberto_em, prazo_sla)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [cliente_id, tipo, descricao.trim(), abertoEm, prazoSla]
    );
    novoId = rows[0].id;
  } catch (err) {
    // 23505 = violação de unicidade. Acontece se duas requisições iguais chegarem juntas
    // e as duas passarem pelo passo 4: o índice parcial do banco barra a segunda.
    if (err.code === '23505') {
      return res.status(409).json({ erro: `Este cliente já tem um chamado de ${tipo} em aberto` });
    }
    throw err; // qualquer outro erro vai para o tratador de erros (500)
  }

  // aqui devolve o chamado criado no mesmo formato do GET, já com o atrasado.
  const { rows } = await db.query(`${SELECT_CHAMADO} WHERE ch.id = $1`, [novoId]);
  res.status(201).json(rows[0]);
}

const TRANSICOES_PERMITIDAS = {
  aberto: ['em_atendimento', 'resolvido'],
  em_atendimento: ['aberto', 'resolvido'],
  resolvido: ['em_atendimento'],
};

// PATCH /chamados/:id/status
async function atualizarStatus(req, res) {
  const id = lerId(req.params.id);
  if (!id) {
    return res.status(400).json({ erro: 'O id do chamado deve ser um número inteiro' });
  }

  const { status: novoStatus } = req.body || {};
  if (!STATUS_CHAMADO.includes(novoStatus)) {
    return res.status(400).json({
      erro: `Status inválido. Use: ${STATUS_CHAMADO.join(', ')}`,
    });
  }

  const { rows: atuais } = await db.query(
    'SELECT id, status FROM chamados WHERE id = $1',
    [id]
  );
  if (atuais.length === 0) {
    return res.status(404).json({ erro: 'Chamado não encontrado' });
  }

  const statusAtual = atuais[0].status;
  if (statusAtual === novoStatus) {
    return res.status(422).json({
      erro: `O chamado já está com status '${statusAtual}'`,
    });
  }

  const permitidos = TRANSICOES_PERMITIDAS[statusAtual] || [];
  if (!permitidos.includes(novoStatus)) {
    return res.status(422).json({
      erro: `Transição de '${statusAtual}' para '${novoStatus}' não é permitida`,
    });
  }

  const resolvidoEmExpr = novoStatus === 'resolvido' ? 'now()' : 'NULL';

  await db.query(
    `UPDATE chamados
        SET status = $1,
            resolvido_em = ${resolvidoEmExpr}
      WHERE id = $2`,
    [novoStatus, id]
  );

  const { rows } = await db.query(`${SELECT_CHAMADO} WHERE ch.id = $1`, [id]);
  res.json(rows[0]);
}

module.exports = { listar, buscarPorId, criar, atualizarStatus };