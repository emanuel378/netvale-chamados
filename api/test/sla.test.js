// Testes da regra de prazo (SLA)
// Rodar com: npm test
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calcularPrazo } = require('../src/services/sla');

const abertura = new Date('2026-12-20T10:00:00Z');

test('residencial: sem conexão tem 8 horas', () => {
  const prazo = calcularPrazo('sem_conexao', 'residencial', abertura);
  assert.equal(prazo.toISOString(), '2026-12-20T18:00:00.000Z');
});

test('empresarial: sem conexão tem metade do prazo (4 horas)', () => {
  const prazo = calcularPrazo('sem_conexao', 'empresarial', abertura);
  assert.equal(prazo.toISOString(), '2026-12-20T14:00:00.000Z');
});

test('horas corridas: mudança de endereço passa de um dia para outro', () => {
  const prazo = calcularPrazo('mudanca_endereco', 'residencial', abertura);
  assert.equal(prazo.toISOString(), '2026-12-23T10:00:00.000Z');
});

test('empresarial com prazo quebrado: lentidão vira 12 horas', () => {
  const prazo = calcularPrazo('lentidao', 'empresarial', abertura);
  assert.equal(prazo.toISOString(), '2026-12-20T22:00:00.000Z');
});

test('não altera a data de abertura recebida', () => {
  const copia = new Date(abertura);
  calcularPrazo('financeiro', 'residencial', copia);
  assert.equal(copia.toISOString(), abertura.toISOString());
});

test('tipo inválido lança erro', () => {
  assert.throws(() => calcularPrazo('outro', 'residencial', abertura));
});