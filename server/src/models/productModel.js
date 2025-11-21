const db = require('../db/index');

const Product = {
    create: async (productData) => {
        const query = 'INSERT INTO products (name, description, price) VALUES (?, ?, ?)';
        const [result] = await db.execute(query, [productData.name, productData.description, productData.price]);
        return result.insertId;
    },

    findAll: async () => {
        const query = `
            SELECT p.*, IFNULL(AVG(r.rating), 0) AS avg_rating, COUNT(r.id) AS review_count
            FROM products p
            LEFT JOIN reviews r ON p.id = r.product_id AND r.is_deleted = 0 AND r.status = 'approved'
            GROUP BY p.id
            ORDER BY p.created_at DESC
        `;
        const [rows] = await db.execute(query);
        return rows;
    },

    findById: async (id) => {
        const query = `
            SELECT p.*, IFNULL(AVG(r.rating), 0) AS avg_rating, COUNT(r.id) AS review_count
            FROM products p
            LEFT JOIN reviews r ON p.id = r.product_id AND r.is_deleted = 0 AND r.status = 'approved'
            WHERE p.id = ?
            GROUP BY p.id
        `;
        const [rows] = await db.execute(query, [id]);
        if (!rows || rows.length === 0) return null;
        // fetch reviews (including pending and approved, but excluding soft-deleted)
        const [reviews] = await db.execute('SELECT * FROM reviews WHERE product_id = ? AND is_deleted = 0 ORDER BY created_at DESC', [id]);
        const product = rows[0];
        product.reviews = reviews;
        return product;
    },

    update: async (id, productData) => {
        // allow updating name, description, price and is_deleted
        const parts = [];
        const params = [];
        if (productData.name !== undefined) { parts.push('name = ?'); params.push(productData.name); }
        if (productData.description !== undefined) { parts.push('description = ?'); params.push(productData.description); }
        if (productData.price !== undefined) { parts.push('price = ?'); params.push(productData.price); }
        if (productData.is_deleted !== undefined) { parts.push('is_deleted = ?'); params.push(productData.is_deleted ? 1 : 0); }
        if (parts.length === 0) return;
        parts.push('updated_at = CURRENT_TIMESTAMP');
        const query = `UPDATE products SET ${parts.join(', ')} WHERE id = ?`;
        params.push(id);
        await db.execute(query, params);
    },

    delete: async (id) => {
        const query = 'DELETE FROM products WHERE id = ?';
        await db.execute(query, [id]);
    }
};

module.exports = Product;