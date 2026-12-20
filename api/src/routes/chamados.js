const express = require('express');
const chamadosController = require('../controllers/chamadosController');
const router = express.Router();

router.get('/', chamadosController.listar);
router.get('/:id', chamadosController.buscarPorId);
router.post('/', chamadosController.criar);
router.patch('/:id/status', chamadosController.atualizarStatus);
module.exports = router;