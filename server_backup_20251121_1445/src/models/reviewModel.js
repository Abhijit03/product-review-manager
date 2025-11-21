const db = require('../db/index');

const Review = {
    create: async (reviewData) => {
        const productId = reviewData.product_id || reviewData.productId;
        const user_name = reviewData.user_name || reviewData.userName || 'Anonymous';
        const rating = Number(reviewData.rating) || 1;
        const review_text = reviewData.review_text || reviewData.reviewText || reviewData.comment || '';
        const status = reviewData.status || 'pending';
        const is_spam = reviewData.is_spam ? 1 : 0;
        const query = `INSERT INTO reviews (product_id, user_name, rating, review_text, status, is_spam, is_deleted) VALUES (?, ?, ?, ?, ?, ?, 0)`;
        const [result] = await db.execute(query, [productId, user_name, rating, review_text, status, is_spam]);
        return result.insertId;
    },

    findById: async (id) => {
        const query = 'SELECT * FROM reviews WHERE id = ?';
        const [rows] = await db.execute(query, [id]);
        return rows[0];
    },

    findByProductId: async (productId) => {
        const query = 'SELECT * FROM reviews WHERE product_id = ? AND is_deleted = 0 ORDER BY created_at DESC';
        const [rows] = await db.execute(query, [productId]);
        return rows;
    },

    findAll: async (opts = {}) => {
        // opts: { status, productId }
        const parts = ['is_deleted = 0'];
        const params = [];
        if (opts.productId) { parts.push('product_id = ?'); params.push(opts.productId); }
        if (opts.status) { parts.push('status = ?'); params.push(opts.status); }
        const where = parts.length ? `WHERE ${parts.join(' AND ')}` : '';
        const query = `SELECT * FROM reviews ${where} ORDER BY created_at DESC`;
        const [rows] = await db.execute(query, params);
        return rows;
    },

    update: async (id, reviewData) => {
        const user_name = reviewData.user_name || reviewData.userName;
        const rating = reviewData.rating !== undefined ? Number(reviewData.rating) : undefined;
        const review_text = reviewData.review_text || reviewData.reviewText || reviewData.comment;
        const status = reviewData.status;
        const is_spam = reviewData.is_spam !== undefined ? (reviewData.is_spam ? 1 : 0) : undefined;

        const parts = [];
        const params = [];
        if (user_name !== undefined) { parts.push('user_name = ?'); params.push(user_name); }
        if (rating !== undefined) { parts.push('rating = ?'); params.push(rating); }
        if (review_text !== undefined) { parts.push('review_text = ?'); params.push(review_text); }
        if (status !== undefined) { parts.push('status = ?'); params.push(status); }
        if (is_spam !== undefined) { parts.push('is_spam = ?'); params.push(is_spam); }
        if (parts.length === 0) return;
        parts.push('updated_at = CURRENT_TIMESTAMP');
        const query = `UPDATE reviews SET ${parts.join(', ')} WHERE id = ?`;
        params.push(id);
        await db.execute(query, params);
    },

    delete: async (id) => {
        // soft delete
        const query = 'UPDATE reviews SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
        await db.execute(query, [id]);
    }
};

module.exports = Review;
