const Product = require('../models/productModel');

exports.createProduct = async (req, res) => {
    try {
        const id = await Product.create(req.body);
        const created = await Product.findById(id);
        res.status(201).json({ message: 'Product created successfully', product: created });
    } catch (error) {
        res.status(400).json({ message: 'Error creating product', error: error.message || error });
    }
};

exports.getAllProducts = async (req, res) => {
    try {
        const products = await Product.findAll();
        res.status(200).json(products);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching products', error: error.message || error });
    }
};

exports.getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        res.status(200).json(product);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching product', error: error.message || error });
    }
};

exports.updateProduct = async (req, res) => {
    try {
        await Product.update(req.params.id, req.body);
        const updated = await Product.findById(req.params.id);
        if (!updated) return res.status(404).json({ message: 'Product not found' });
        res.status(200).json({ message: 'Product updated successfully', product: updated });
    } catch (error) {
        res.status(400).json({ message: 'Error updating product', error: error.message || error });
    }
};

exports.deleteProduct = async (req, res) => {
    try {
        await Product.delete(req.params.id);
        res.status(200).json({ message: 'Product deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting product', error: error.message || error });
    }
};
