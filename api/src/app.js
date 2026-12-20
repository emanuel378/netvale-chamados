require('dotenv').config({ quiet: true }); 
const express = require('express');
const cors = require('cors');

const clientesRouter = require('./routes/clientes');
const chamadosRouter = require('./routes/chamados');

const app = express();

app.use(cors());          // deixa o front (outra porta) chamar a API
app.use(express.json());  // lê o corpo das requisições em JSON

app.use('/clientes', clientesRouter);
app.use('/chamados', chamadosRouter)

app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ erro: 'Erro interno no servidor' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
});
