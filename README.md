# NetVale Fibra — Sistema de Chamados

Aplicação full-stack para gestão e acompanhamento de chamados de suporte técnico e financeiro da **NetVale Fibra**, desenvolvida como parte do teste técnico.

## 🛠️ Tecnologias

* **Banco de Dados:** PostgreSQL hospedado na **Neon** (com constraints de integridade, regex e índices parciais)
* **Backend:** Node.js, Express e `pg`
* **Testes:** `node:test` e `node:assert/strict` (nativos do Node.js)
* **Frontend:** React (Vite)

## 🚀 Como rodar o projeto

### 1. Pré-requisitos

* Node.js (v18+ recomendada)
* Banco PostgreSQL (configurado na **Neon** ou local)

### 2. Configurando o Banco de Dados

Execute os scripts na ordem abaixo no seu banco PostgreSQL:

1. `api/db/001_schema.sql` — cria as tabelas (`planos`, `clientes`, `chamados`), regras de integridade e índices.
2. `api/db/002_seed.sql` — popula os dados iniciais para teste.
3. `api/db/consultas.sql` — contém as consultas SQL (1 a 5) e a recomendação de índice (6).

### 3. Configurando e rodando o Backend (`api/`)

```powershell
cd api
npm install
copy .env.example .env
```

Preencha o arquivo `.env` com a sua string de conexão:

```env
DATABASE_URL=postgres://usuario:senha@host-neon.aws.neon.tech/nome_do_banco?sslmode=require
PORT=3000
```

Inicie o servidor:

```powershell
npm run dev
```

> A API ficará disponível em `http://localhost:3000`.

### 4. Executando os testes automatizados

```powershell
cd api
npm test
```

Executa os testes unitários nativos em `api/test/sla.test.js` validando a regra de cálculo de prazo (`calcularPrazo`) para cenários residenciais, empresariais, mudança de endereço e lentidão.

### 5. Configurando e rodando o Frontend (`web/`)

Em outro terminal:

```powershell
cd web
npm install
npm run dev
```

Se a API não estiver na porta padrão, copie `web/.env.example` para `web/.env` e ajuste `VITE_API_URL`.

## 🧠 Decisões Técnicas

* **Banco de dados (Neon):** Escolha do Neon como PostgreSQL gerenciado em nuvem pela agilidade de subir o ambiente sem depender de infraestrutura local pesada, mantendo compatibilidade total com `pg` e SQL padrão. Pesquisei sobre boas práticas de segurança no Postgres (incluindo checagens na linha do **pgsec**) para alinhar conexão via `DATABASE_URL` com SSL/TLS, mínimo privilégio e separação de credenciais.
* **Integridade no banco:** Uso de `CHECK` constraints para impedir valores inválidos (velocidade negativa, CPF fora do formato de 11 dígitos via regex, e coerência entre `status = 'resolvido'` e `resolvido_em IS NOT NULL`).
* **Prevenção de duplicidade:** Criação de índice único parcial (`chamados_um_aberto_por_tipo`) garantindo que um cliente não abra dois chamados do mesmo tipo simultaneamente enquanto estiverem ativos.
* **Performance nas listagens:** Sugestão de índice composto (`status, aberto_em DESC`) para acelerar filtros por fila e já entregar os chamados mais recentes primeiro.
* **Segurança e robustez:** Uso de variáveis de ambiente para credenciais, queries parametrizadas para evitar SQL Injection e tratamento de erros com `try/catch` na API.

## 📌 O que ficou de fora

* **Docker Compose (`docker-compose.yml`):** o arquivo na raiz está vazio e o banco foi provisionado diretamente no **Neon**, sem container PostgreSQL local.
* **Testes E2E e cobertura completa:** apenas a regra de prazo possui teste unitário em `api/test/sla.test.js`.
* **Paginação na listagem:** a consulta de chamados não possui paginação implementada nesta versão.
* **Logs estruturados:** apenas logs básicos no console para acompanhamento de erros.

## 🤖 Uso de IA

Utilizei IA como apoio durante o desenvolvimento e revisão do teste técnico, especificamente para:

* **Design e usabilidade do frontend:** apoio para tornar a interface mais simples, limpa e acessível.
* **Revisão técnica e checklist:** validar se minhas decisões de arquitetura e banco estavam corretas e verificar se não estava faltando nenhum requisito da entrega.
* **Consultas e documentação:** busca rápida de documentação oficial, comandos e revisão da lógica/sintaxe das queries SQL (como `FILTER`, `NULLIF` e índices no PostgreSQL).
* **Revisão de código e textos:** apoio na revisão de segurança (credenciais expostas, SQL Injection e tratamento de erros) e polimento gramatical do `RESPOSTAS.md` e deste `README.md`.

Todas as decisões finais, a implementação e a validação no banco e no repositório foram conduzidas e conferidas por mim.