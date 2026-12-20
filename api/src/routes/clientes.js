const express = require('express');
const clientesController = require('../controllers/clientesController');

const router = express.Router();

// A rota só liga a URL à função do controller.
router.get('/', clientesController.listar);

module.exports = router;