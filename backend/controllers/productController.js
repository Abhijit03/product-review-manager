const db = require('../db/connection');

const listProducts = async (req, res, next) => {
  try {
    const [rows] = await db.query(`
      SELECT p.*,
             IFNULL(AVG(r.rating), 0) AS avg_rating,
             COUNT(r.id) AS review_count
      FROM products p
      LEFT JOIN reviews r
        ON p.id = r.product_id AND r.is_deleted = 0 AND r.status = 'approved'
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `);
    res.json(rows);
  } catch (err) { next(err); }
};

const createProduct = async (req, res, next) => {
  try {
    const { name, description, price } = req.body;
    const [result] = await db.query(
      'INSERT INTO products (name, description, price) VALUES (?, ?, ?)',
      [name, description, price]
    );
    const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
};

const getProduct = async (req, res, next) => {
  try {
    const id = req.params.id;
    const [products] = await db.query(`
      SELECT p.*, IFNULL(AVG(r.rating), 0) AS avg_rating, COUNT(r.id) AS review_count
      FROM products p
      LEFT JOIN reviews r
        ON p.id = r.product_id AND r.is_deleted = 0 AND r.status = 'approved'
      WHERE p.id = ?
      GROUP BY p.id
    `, [id]);

    if (!products.length) return res.status(404).json({ error: 'Product not found' });

    const product = products[0];
    const [reviews] = await db.query(
      'SELECT * FROM reviews WHERE product_id = ? AND is_deleted = 0 ORDER BY created_at DESC',
      [id]
    );

    product.reviews = reviews;
    res.json(product);
  } catch (err) { next(err); }
};

const updateProduct = async (req, res, next) => {
  try {
    const id = req.params.id;
    const { name, description, price } = req.body;
    await db.query(
      'UPDATE products SET name = ?, description = ?, price = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, description, price, id]
    );
    const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) { next(err); }
};

const deleteProduct = async (req, res, next) => {
  try {
    const id = req.params.id;
    await db.query('DELETE FROM products WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (err) { next(err); }
};

module.exports = {
  listProducts,
  createProduct,
  getProduct,
  updateProduct,
  deleteProduct
};