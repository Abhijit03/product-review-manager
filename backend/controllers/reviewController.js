const db = require('../db/connection');

const createReview = async (req, res, next) => {
  try {
    const productId = req.params.productId;
    const { user_name, rating, review_text } = req.body;
    // spamFilter middleware may have attached spam info
    const is_spam = req.spamResult ? 1 : 0;
    const status = req.spamResult ? 'rejected' : 'pending';

    const [result] = await db.query(
      `INSERT INTO reviews
        (product_id, user_name, rating, review_text, status, is_spam, is_deleted)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [productId, user_name, rating, review_text, status, is_spam]
    );
    const [rows] = await db.query('SELECT * FROM reviews WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
};

const updateReview = async (req, res, next) => {
  try {
    const id = req.params.id;
    const { user_name, rating, review_text } = req.body;
    // spamFilter may set spamResult on req
    const is_spam = req.spamResult ? 1 : 0;
    const status = req.spamResult ? 'rejected' : 'pending';

    await db.query(
      `UPDATE reviews SET user_name = ?, rating = ?, review_text = ?, is_spam = ?, status = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [user_name, rating, review_text, is_spam, status, id]
    );
    const [rows] = await db.query('SELECT * FROM reviews WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) { next(err); }
};

const softDeleteReview = async (req, res, next) => {
  try {
    const id = req.params.id;
    await db.query('UPDATE reviews SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (err) { next(err); }
};

const listPendingReviews = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT r.*, p.name AS product_name FROM reviews r LEFT JOIN products p ON r.product_id = p.id WHERE r.status = 'pending' AND r.is_deleted = 0 ORDER BY r.created_at ASC"
    );
    res.json(rows);
  } catch (err) { next(err); }
};

const approveReview = async (req, res, next) => {
  try {
    const id = req.params.id;
    await db.query("UPDATE reviews SET status = 'approved', updated_at = CURRENT_TIMESTAMP WHERE id = ?", [id]);
    const [rows] = await db.query('SELECT * FROM reviews WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) { next(err); }
};

const rejectReview = async (req, res, next) => {
  try {
    const id = req.params.id;
    await db.query("UPDATE reviews SET status = 'rejected', updated_at = CURRENT_TIMESTAMP WHERE id = ?", [id]);
    const [rows] = await db.query('SELECT * FROM reviews WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) { next(err); }
};

const markSpam = async (req, res, next) => {
  try {
    const id = req.params.id;
    await db.query("UPDATE reviews SET is_spam = 1, status = 'rejected', updated_at = CURRENT_TIMESTAMP WHERE id = ?", [id]);
    const [rows] = await db.query('SELECT * FROM reviews WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) { next(err); }
};

module.exports = {
  createReview,
  updateReview,
  softDeleteReview,
  listPendingReviews,
  approveReview,
  rejectReview,
  markSpam
};