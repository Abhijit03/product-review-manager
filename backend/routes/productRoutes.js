const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

// CRUD
router.get('/', productController.listProducts);
router.post('/', productController.createProduct);
router.get('/:id', productController.getProduct);
router.put('/:id', productController.updateProduct);
router.delete('/:id', productController.deleteProduct);

module.exports = router;