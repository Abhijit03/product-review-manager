const pool = require('../db');

async function runCheck() {
  try {
    const [prodRows] = await pool.execute('SELECT COUNT(*) AS cnt FROM products');
    const prodCount = prodRows[0] ? prodRows[0].cnt : 0;
    console.log(`products.count=${prodCount}`);

    const [revRows] = await pool.execute('SELECT COUNT(*) AS cnt FROM reviews');
    const revCount = revRows[0] ? revRows[0].cnt : 0;
    console.log(`reviews.count=${revCount}`);

    const [prods] = await pool.execute('SELECT id, name, price, is_deleted, created_at FROM products ORDER BY created_at DESC LIMIT 5');
    console.log('sample products:');
    console.table(prods);

    const [revs] = await pool.execute('SELECT id, product_id, user_name, rating, status, is_spam, is_deleted, created_at FROM reviews ORDER BY created_at DESC LIMIT 10');
    console.log('sample reviews:');
    console.table(revs);

    process.exit(0);
  } catch (err) {
    console.error('DB check failed:', err.message || err);
    process.exit(2);
  }
}

if (require.main === module) runCheck();

module.exports = { runCheck };
