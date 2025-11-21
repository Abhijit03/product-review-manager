/**
 * Simple dynamic seeder.
 *
 * Usage:
 *  node backend/scripts/seed.js path/to/seeds.json
 *
 * seeds.json format:
 * {
 *   "products": [
 *     { "name": "Acme Widget", "description": "Nice widget", "price": 19.99 },
 *     ...
 *   ],
 *   "reviews": [
 *     { "product_name": "Acme Widget", "user_name": "Alice", "rating": 5, "review_text": "Great!", "status": "approved" },
 *     ...
 *   ]
 * }
 *
 * The script will insert products first, then attach reviews to products by product_name.
 */

const fs = require('fs');
const path = require('path');
const db = require('../db/connection');

async function run() {
  const arg = process.argv[2];
  if (!arg) {
    console.error('Usage: node backend/scripts/seed.js path/to/seeds.json');
    process.exit(1);
  }

  const filePath = path.isAbsolute(arg) ? arg : path.join(process.cwd(), arg);
  if (!fs.existsSync(filePath)) {
    console.error('File not found:', filePath);
    process.exit(1);
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  let seed;
  try {
    seed = JSON.parse(raw);
  } catch (err) {
    console.error('Invalid JSON:', err.message);
    process.exit(1);
  }

  const products = Array.isArray(seed.products) ? seed.products : [];
  const reviews = Array.isArray(seed.reviews) ? seed.reviews : [];

  const insertedProducts = {};

  const conn = db; // mysql2/promise pool
  try {
    for (const p of products) {
      const name = (p.name || '').trim();
      const desc = p.description || null;
      const price = typeof p.price === 'number' ? p.price : parseFloat(p.price) || 0.0;
      if (!name) continue;
      const [result] = await conn.query(
        'INSERT INTO products (name, description, price) VALUES (?, ?, ?)',
        [name, desc, price]
      );
      insertedProducts[name] = result.insertId;
      console.log(`Inserted product: ${name} (id=${result.insertId})`);
    }

    for (const r of reviews) {
      const productName = (r.product_name || '').trim();
      const productId = insertedProducts[productName] || null;
      if (!productId) {
        // try to find existing product by name in DB
        const [rows] = await conn.query('SELECT id FROM products WHERE name = ? LIMIT 1', [productName]);
        if (rows && rows.length) {
          insertedProducts[productName] = rows[0].id;
        }
      }
      const finalProductId = insertedProducts[productName];
      if (!finalProductId) {
        console.warn(`Skipping review for unknown product_name="${productName}"`);
        continue;
      }
      const user_name = r.user_name || 'Anonymous';
      const rating = Number(r.rating) || 1;
      const review_text = r.review_text || '';
      const status = r.status || 'pending';
      const is_spam = r.is_spam ? 1 : 0;
      await conn.query(
        `INSERT INTO reviews (product_id, user_name, rating, review_text, status, is_spam, is_deleted)
         VALUES (?, ?, ?, ?, ?, ?, 0)`,
        [finalProductId, user_name, rating, review_text, status, is_spam]
      );
      console.log(`Inserted review for product "${productName}" by ${user_name}`);
    }

    console.log('Seeding completed.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

run();